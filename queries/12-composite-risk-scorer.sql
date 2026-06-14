-- Query: composite_oauth_risk_scores
-- Purpose: v2 algorithm — permission × vendor reputation + exposure + context
-- Requires: gw_oauth_risk_scores OR inline GW scoring; vendor_reputation_lookup published
-- Publish as: composite_oauth_risk_scores
-- See: docs/scoring-algorithm.md

WITH org_size AS (
  SELECT GREATEST(COUNT(DISTINCT user_email), 1) AS total_users
  FROM googleworkspace_oauth_tokens
),
gw_permission AS (
  SELECT
    app_name,
    client_id,
    authorized_users,
    raw_score AS permission_raw,
    risk_tier AS permission_only_tier,
    recommended_action,
    all_scopes,
    'Google Workspace' AS platform
  FROM gw_oauth_risk_scores
),
gh_permission AS (
  SELECT
    app_name,
    installation_id::text AS client_id,
    0 AS authorized_users,
    raw_score AS permission_raw,
    risk_tier AS permission_only_tier,
    recommended_action,
    ARRAY[permissions::text] AS all_scopes,
    'GitHub' AS platform,
    repository_selection
  FROM github_app_risk_scores
),
all_apps AS (
  SELECT app_name, client_id, authorized_users, permission_raw, permission_only_tier,
         recommended_action, all_scopes, platform, NULL AS repository_selection
  FROM gw_permission
  UNION ALL
  SELECT app_name, client_id, authorized_users, permission_raw, permission_only_tier,
         recommended_action, all_scopes, platform, repository_selection
  FROM gh_permission
),
lookup_trust AS (
  SELECT
    a.app_name,
    a.client_id,
    MAX(v.vendor_trust) AS lookup_trust,
    MAX(v.vendor_tier) AS lookup_tier,
    BOOL_OR(v.marketplace_listed) AS marketplace_listed
  FROM all_apps a
  LEFT JOIN vendor_reputation_lookup v
    ON LOWER(a.app_name) LIKE '%' || v.vendor_key || '%'
  GROUP BY a.app_name, a.client_id
),
research_trust AS (
  SELECT
    a.app_name,
    a.client_id,
    MAX(r.researched_trust) AS researched_trust,
    MAX(r.researched_tier) AS researched_tier,
    MAX(r.research_reasoning) AS research_reasoning,
    MAX(r.sources_cited) AS sources_cited
  FROM all_apps a
  LEFT JOIN vendor_reputation_research r
    ON LOWER(a.app_name) LIKE '%' || r.vendor_key || '%'
  GROUP BY a.app_name, a.client_id
),
allowlist AS (
  SELECT
    a.app_name,
    a.client_id,
    BOOL_OR(al.suppress_alerts) AS alert_suppressed,
    MAX(al.trust_override) AS allowlist_trust
  FROM all_apps a
  LEFT JOIN approved_allowlist al
    ON LOWER(a.app_name) LIKE '%' || al.app_pattern || '%'
    AND (al.platform = a.platform OR al.platform IS NULL)
  GROUP BY a.app_name, a.client_id
),
vendor_match AS (
  SELECT
    a.*,
    COALESCE(rt.researched_trust, lt.lookup_trust, al.allowlist_trust, 30) AS vendor_trust,
    COALESCE(rt.researched_tier, lt.lookup_tier, 'T4') AS vendor_tier,
    COALESCE(lt.marketplace_listed, false) AS marketplace_listed,
    rt.research_reasoning,
    rt.sources_cited,
    COALESCE(al.alert_suppressed, false) AS alert_suppressed,
    CASE
      WHEN rt.researched_trust IS NOT NULL THEN 'RESEARCHED'
      WHEN COALESCE(rt.researched_trust, lt.lookup_trust, 30) <= 39 THEN 'REPUTATION_REVIEW_REQUIRED'
      ELSE 'OK'
    END AS reputation_status
  FROM all_apps a
  LEFT JOIN lookup_trust lt ON a.app_name = lt.app_name AND a.client_id = lt.client_id
  LEFT JOIN research_trust rt ON a.app_name = rt.app_name AND a.client_id = rt.client_id
  LEFT JOIN allowlist al ON a.app_name = al.app_name AND a.client_id = al.client_id
),
scored AS (
  SELECT
    vm.*,
    os.total_users,
    ROUND(
      vm.permission_raw * (2.0 - vm.vendor_trust / 100.0)
    , 1) AS effective_permission,
    LEAST(8, ROUND((vm.authorized_users::float / os.total_users) * 8, 1)) AS exposure_points,
    CASE WHEN vm.vendor_trust <= 39 THEN 3 ELSE 0 END
    + CASE WHEN NOT vm.marketplace_listed AND vm.vendor_trust < 70 THEN 2 ELSE 0 END
    + CASE WHEN vm.repository_selection = 'all' THEN 2 ELSE 0 END
    AS context_modifiers
  FROM vendor_match vm
  CROSS JOIN org_size os
),
final AS (
  SELECT
    *,
    ROUND(effective_permission + exposure_points + context_modifiers, 1) AS composite_score
  FROM scored
)
SELECT
  app_name,
  client_id,
  platform,
  authorized_users,
  permission_raw,
  permission_only_tier,
  vendor_trust,
  vendor_tier,
  marketplace_listed,
  effective_permission,
  exposure_points,
  context_modifiers,
  composite_score,
  CASE
    WHEN composite_score >= 20 THEN 'Critical'
    WHEN composite_score >= 14 THEN 'High'
    WHEN composite_score >= 8  THEN 'Medium'
    ELSE 'Low'
  END AS risk_tier,
  CASE
    WHEN composite_score >= 20 THEN 'P0: Revoke immediately — Slack + Jira ticket required'
    WHEN composite_score >= 14 THEN 'P1: Review within 24h — Jira ticket + Slack notification'
    WHEN composite_score >= 8  THEN 'P2: Quarterly review — add to third-party risk register'
    ELSE 'P3: Monitor — no immediate action'
  END AS recommended_action,
  reputation_status,
  research_reasoning,
  sources_cited,
  alert_suppressed,
  CASE
    WHEN alert_suppressed THEN 'SUPPRESSED'
    WHEN composite_score >= 20 THEN 'P0'
    WHEN composite_score >= 14 THEN 'P1'
    ELSE 'OK'
  END AS alert_status,
  all_scopes
FROM final
ORDER BY composite_score DESC, authorized_users DESC;
