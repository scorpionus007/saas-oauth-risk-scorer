-- Query: oauth_by_user
-- Purpose: Search — which users authorized which apps, on which platforms
-- Use for: "Who authorized risky apps?" / per-user OAuth exposure audit
-- Publish as: oauth_by_user

SELECT
  'Google Workspace'              AS platform,
  t.user_email,
  t.app_name,
  t.client_id,
  ARRAY_AGG(DISTINCT t.scope)   AS scopes_granted,
  MAX(t.authorized_at)            AS last_authorized,
  COUNT(DISTINCT t.scope)         AS scope_count
FROM googleworkspace_oauth_tokens t
GROUP BY t.user_email, t.app_name, t.client_id

UNION ALL

SELECT
  'GitHub'                        AS platform,
  NULL                            AS user_email,
  a.app_name,
  a.app_id::text                  AS client_id,
  ARRAY[a.permissions::text]      AS scopes_granted,
  a.installed_at                  AS last_authorized,
  1                               AS scope_count
FROM github_organization_app_installation a

ORDER BY user_email NULLS LAST, last_authorized DESC;
