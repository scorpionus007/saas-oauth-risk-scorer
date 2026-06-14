/** SQL queries for live Sola schema (googleworkspace_oauth_token — singular) */

const GW_TOKENS_CTE = `
tokens AS (
  SELECT
    t.display_text AS app_name,
    t.client_id,
    u.primary_email AS user_email,
    CAST(t.scopes AS VARCHAR) AS scopes_text,
    t.scopes,
    t.sola_snapshot AS authorized_at
  FROM googleworkspace_oauth_token t
  LEFT JOIN googleworkspace_user u ON u.id = t.user_key
)`;

export const GW_RISK_SCORER_SQL = `
WITH ${GW_TOKENS_CTE},
scored AS (
  SELECT
    app_name,
    client_id,
    user_email,
    authorized_at,
    CASE
      WHEN scopes_text LIKE '%mail.google.com%' THEN 10
      WHEN scopes_text LIKE '%admin.directory.user%' AND scopes_text NOT LIKE '%readonly%' THEN 10
      WHEN scopes_text LIKE '%admin.directory.group%' AND scopes_text NOT LIKE '%readonly%' THEN 10
      WHEN scopes_text LIKE '%admin%' THEN 10
      WHEN scopes_text LIKE '%auth/drive%' AND scopes_text NOT LIKE '%readonly%'
        AND scopes_text NOT LIKE '%file%' AND scopes_text NOT LIKE '%appdata%' THEN 10
      WHEN scopes_text LIKE '%gmail.modify%' THEN 7
      WHEN scopes_text LIKE '%gmail.compose%' THEN 7
      WHEN scopes_text LIKE '%calendar%' AND scopes_text NOT LIKE '%readonly%' THEN 7
      WHEN scopes_text LIKE '%contacts%' AND scopes_text NOT LIKE '%readonly%' THEN 7
      WHEN scopes_text LIKE '%drive.file%' THEN 7
      WHEN scopes_text LIKE '%gmail.readonly%' THEN 4
      WHEN scopes_text LIKE '%mail.readonly%' THEN 4
      WHEN scopes_text LIKE '%drive.readonly%' THEN 4
      WHEN scopes_text LIKE '%calendar.readonly%' THEN 4
      WHEN scopes_text LIKE '%spreadsheets%' THEN 4
      WHEN scopes_text LIKE '%contacts.readonly%' THEN 4
      ELSE 1
    END AS scope_score
  FROM tokens
),
app_scores AS (
  SELECT
    app_name,
    client_id,
    COUNT(DISTINCT user_email) AS authorized_users,
    SUM(scope_score) AS raw_score,
    MAX(authorized_at) AS last_authorized_at,
    MIN(authorized_at) AS first_authorized_at
  FROM scored
  GROUP BY app_name, client_id
)
SELECT
  app_name,
  client_id,
  authorized_users,
  raw_score,
  last_authorized_at,
  first_authorized_at,
  CASE
    WHEN raw_score >= 8 THEN 'Critical'
    WHEN raw_score >= 5 THEN 'High'
    WHEN raw_score >= 3 THEN 'Medium'
    ELSE 'Low'
  END AS risk_tier,
  CASE
    WHEN raw_score >= 8 THEN 'Revoke immediately — audit users and check for exfiltration'
    WHEN raw_score >= 5 THEN 'Review within 7 days — confirm scope need, request downgrade'
    WHEN raw_score >= 3 THEN 'Add to quarterly third-party risk review'
    ELSE 'Monitor — no immediate action'
  END AS recommended_action
FROM app_scores
ORDER BY raw_score DESC, authorized_users DESC
`;


export const GW_SCOPES_BY_APP_SQL = `
WITH ${GW_TOKENS_CTE}
SELECT app_name, client_id, scopes
FROM tokens
GROUP BY app_name, client_id, scopes
`;

export const USERS_BY_APP_SQL = `
WITH ${GW_TOKENS_CTE}
SELECT
  user_email,
  app_name,
  client_id,
  scopes AS scopes_granted,
  authorized_at AS last_authorized,
  1 AS scope_count
FROM tokens
WHERE user_email IS NOT NULL
ORDER BY user_email, app_name
`;

export const SCOPES_SEARCH_SQL = `
WITH ${GW_TOKENS_CTE}
SELECT
  scopes_text AS scope,
  app_name,
  COUNT(DISTINCT user_email) AS users_with_scope
FROM tokens
GROUP BY scopes_text, app_name
ORDER BY users_with_scope DESC
LIMIT 100
`;

export const RECENT_APPS_SQL = `
SELECT
  'Google Workspace' AS platform,
  display_text AS app_name,
  MIN(sola_snapshot) AS first_seen,
  MAX(sola_snapshot) AS last_seen,
  COUNT(DISTINCT user_key) AS users_authorized,
  MAX(CAST(scopes AS VARCHAR)) AS scopes_sample
FROM googleworkspace_oauth_token
GROUP BY display_text
ORDER BY last_seen DESC, first_seen DESC
LIMIT 50
`;

/** Unified OAuth history: active tokens + ALL audit events.
 *  App names extracted dynamically — no hardcoded list.
 *  "app_name", "value": " = 22 chars → offset +22 to skip past the marker.
 *  Position extracted into its own CTE column first to avoid fragile nesting.
 */
export const GW_OAUTH_HISTORY_SQL = `
WITH active_tokens AS (
  SELECT
    t.display_text AS app_name,
    u.primary_email AS user_email,
    t.sola_snapshot AS first_authorized,
    t.sola_snapshot AS last_authorized,
    1 AS auth_count,
    'Web' AS client_type,
    CAST(t.scopes AS VARCHAR) AS scopes_raw,
    'active_token' AS source
  FROM googleworkspace_oauth_token t
  LEFT JOIN googleworkspace_user u ON u.id = t.user_key
  WHERE u.primary_email IS NOT NULL
),
audit_raw AS (
  SELECT
    actor_email,
    time,
    CAST(events AS VARCHAR) AS ev
  FROM googleworkspace_oauth_audit
  WHERE actor_email IS NOT NULL
    AND CAST(events AS VARCHAR) LIKE '%authorize%'
),
audit_positioned AS (
  /* "app_name", "value": " = 22 chars  |  "client_id", "value": " = 23 chars */
  SELECT
    actor_email,
    time,
    ev,
    POSITION('"app_name", "value": "' IN ev)  AS p_name,
    POSITION('"client_id", "value": "' IN ev) AS p_cid
  FROM audit_raw
  WHERE POSITION('"app_name", "value": "' IN ev) > 0
     OR POSITION('"client_id", "value": "' IN ev) > 0
),
audit_named AS (
  SELECT
    actor_email,
    time,
    ev,
    CASE
      WHEN p_name > 0
        THEN SUBSTR(ev, p_name + 22, POSITION('"' IN SUBSTR(ev, p_name + 22)) - 1)
      WHEN p_cid > 0
        THEN SUBSTR(ev, p_cid + 23, POSITION('"' IN SUBSTR(ev, p_cid + 23)) - 1)
      ELSE NULL
    END AS app_name
  FROM audit_positioned
),
audit_events AS (
  SELECT
    app_name,
    actor_email AS user_email,
    MIN(time) AS first_authorized,
    MAX(time) AS last_authorized,
    COUNT(*) AS auth_count,
    MAX(CASE WHEN ev LIKE '%NATIVE_DESKTOP%' THEN 'Desktop' ELSE 'Web' END) AS client_type,
    MAX(CASE
      /* Most sensitive scopes first so they are not shadowed by identity scopes.
         An app requesting calendar + openid + email should show as 'calendar', not 'identity'. */
      WHEN ev LIKE '%admin.directory%' THEN 'admin.directory'
      WHEN ev LIKE '%admin.reports%' THEN 'admin.reports'
      WHEN ev LIKE '%mail.google.com%' OR ev LIKE '%gmail.readonly%' OR ev LIKE '%gmail.send%' OR ev LIKE '%gmail.modify%' THEN 'gmail'
      WHEN ev LIKE '%/drive%' OR ev LIKE '%drive.readonly%' OR ev LIKE '%drive.file%' OR ev LIKE '%drive.metadata%' THEN 'drive'
      WHEN ev LIKE '%/calendar%' OR ev LIKE '%calendar.readonly%' OR ev LIKE '%calendar.events%' OR ev LIKE '%calendar%' THEN 'calendar'
      WHEN ev LIKE '%spreadsheets%' THEN 'sheets'
      WHEN ev LIKE '%documents%' THEN 'docs'
      WHEN ev LIKE '%contacts%' THEN 'contacts'
      WHEN ev LIKE '%OAuthLogin%' THEN 'OAuthLogin'
      /* Identity last — only reaches here if no sensitive scope was found */
      WHEN ev LIKE '%userinfo.email%' OR ev LIKE '%openid%' THEN 'identity (openid + email + profile)'
      ELSE 'other'
    END) AS scopes_raw
  FROM audit_named
  WHERE app_name IS NOT NULL AND app_name <> ''
  GROUP BY app_name, actor_email
),
/* Classify each audit event based on scope + whether a token exists.
   Only emit audit-only rows (t.app_name IS NULL) to avoid duplicates
   with the active_tokens UNION below.
   DWD: numeric-only client IDs that cycle ephemeral tokens → source = 'dwd'
   pending_sync: persistent scopes, no token yet (Sola snapshot lag)
   sign_in_only: identity scopes only, no persistent token ever issued */
audit_classified AS (
  SELECT
    a.app_name,
    a.user_email,
    a.first_authorized,
    a.last_authorized,
    a.auth_count,
    a.client_type,
    a.scopes_raw AS scope_group,
    CASE
      WHEN REGEXP_LIKE(a.app_name, '^[0-9]{8,}$') THEN 'dwd'
      WHEN a.scopes_raw = 'identity (openid + email + profile)' THEN 'sign_in_only'
      ELSE 'pending_sync'
    END AS source,
    CASE
      WHEN a.scopes_raw = 'identity (openid + email + profile)' THEN true
      ELSE false
    END AS one_time_only
  FROM audit_events a
  LEFT JOIN active_tokens t
    ON LOWER(a.app_name) = LOWER(t.app_name)
    AND a.user_email = t.user_email
  WHERE t.app_name IS NULL
)
SELECT app_name, user_email, first_authorized, last_authorized,
       auth_count, client_type, scope_group, source, one_time_only
FROM audit_classified

UNION ALL

SELECT
  app_name,
  user_email,
  first_authorized,
  last_authorized,
  auth_count,
  client_type,
  scopes_raw AS scope_group,
  'active_token' AS source,
  false AS one_time_only
FROM active_tokens

ORDER BY last_authorized DESC
`;

export const VALIDATE_SOLA_SQL = `
SELECT display_text AS app_name
FROM googleworkspace_oauth_token
LIMIT 1
`;

/** Suspicious repeated grant patterns — same offset fix (+22) applied.
 *  Also tries "client_id" field as fallback for numeric-only actors.
 *  "client_id", "value": " = 22 chars too → same +22 offset.
 */
export const SUSPICIOUS_GRANTS_SQL = `
WITH audit_raw AS (
  SELECT
    actor_email,
    time,
    CAST(events AS VARCHAR) AS ev
  FROM googleworkspace_oauth_audit
  WHERE actor_email IS NOT NULL
    AND CAST(events AS VARCHAR) LIKE '%authorize%'
),
audit_positioned AS (
  SELECT
    actor_email,
    time,
    ev,
    POSITION('"app_name", "value": "' IN ev) AS p_name,
    POSITION('"client_id", "value": "' IN ev) AS p_cid
  FROM audit_raw
  WHERE POSITION('"app_name", "value": "' IN ev) > 0
     OR POSITION('"client_id", "value": "' IN ev) > 0
),
audit_named AS (
  SELECT
    actor_email,
    time,
    ev,
    CASE
      WHEN p_name > 0
        THEN SUBSTR(ev, p_name + 22, POSITION('"' IN SUBSTR(ev, p_name + 22)) - 1)
      WHEN p_cid > 0
        THEN SUBSTR(ev, p_cid + 23, POSITION('"' IN SUBSTR(ev, p_cid + 23)) - 1)
      ELSE NULL
    END AS app_name,
    CASE
      WHEN ev LIKE '%admin.directory%' THEN 'admin.directory'
      WHEN ev LIKE '%admin.reports%' THEN 'admin.reports'
      WHEN ev LIKE '%mail.google.com%' OR ev LIKE '%gmail.readonly%' OR ev LIKE '%gmail.send%' THEN 'gmail'
      WHEN ev LIKE '%/drive%' OR ev LIKE '%drive.readonly%' OR ev LIKE '%drive.metadata%' THEN 'drive'
      WHEN ev LIKE '%/calendar%' OR ev LIKE '%calendar.readonly%' OR ev LIKE '%calendar%' THEN 'calendar'
      WHEN ev LIKE '%userinfo.email%' OR ev LIKE '%openid%' THEN 'identity (openid + email + profile)'
      ELSE 'other'
    END AS scope_group
  FROM audit_positioned
),
grouped AS (
  SELECT
    app_name,
    actor_email AS user_email,
    COUNT(*) AS grant_count,
    MIN(time) AS first_seen,
    MAX(time) AS last_seen,
    MAX(scope_group) AS scope_group
  FROM audit_named
  WHERE app_name IS NOT NULL AND app_name <> ''
  GROUP BY app_name, actor_email
)
SELECT *
FROM grouped
WHERE grant_count > 1
ORDER BY grant_count DESC, last_seen DESC
LIMIT 50
`;

/** Total Google Workspace users in the org — denominator for exposure_points */
export const GW_ORG_USER_COUNT_SQL = `
SELECT COUNT(DISTINCT primary_email) AS org_user_count
FROM googleworkspace_user
WHERE primary_email IS NOT NULL
`;
