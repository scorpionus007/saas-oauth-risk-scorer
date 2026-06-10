-- Query: unified_oauth_audit
-- Purpose: Master audit view — every OAuth integration across GW + GitHub with risk tier
-- This is the primary "Run Audit" output table
-- Publish as: unified_oauth_audit

SELECT
  'Google Workspace'              AS platform,
  gw.app_name,
  gw.client_id                    AS identifier,
  gw.authorized_users             AS exposure_count,
  gw.raw_score                    AS risk_score,
  gw.risk_tier,
  gw.recommended_action,
  gw.all_scopes                   AS permissions_detail,
  NULL                            AS repository_selection
FROM gw_oauth_risk_scores gw

UNION ALL

SELECT
  'GitHub'                        AS platform,
  gh.app_name,
  gh.installation_id::text        AS identifier,
  NULL                            AS exposure_count,
  gh.adjusted_score               AS risk_score,
  gh.risk_tier,
  gh.recommended_action,
  ARRAY[gh.permissions::text]     AS permissions_detail,
  gh.repository_selection
FROM github_app_risk_scores gh

ORDER BY risk_score DESC NULLS LAST;
