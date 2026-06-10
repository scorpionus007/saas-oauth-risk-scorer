-- Query: recently_added_apps
-- Purpose: Shadow IT radar — new OAuth apps in last 30 days
-- Publish as: recently_added_apps

SELECT
  'Google Workspace'            AS platform,
  app_name,
  MIN(authorized_at)            AS first_seen,
  COUNT(DISTINCT user_email)    AS users_authorized,
  ARRAY_AGG(DISTINCT scope)     AS scopes
FROM googleworkspace_oauth_tokens
WHERE authorized_at >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY app_name

UNION ALL

SELECT
  'GitHub'                      AS platform,
  app_name,
  installed_at                  AS first_seen,
  NULL                          AS users_authorized,
  ARRAY[permissions::text]      AS scopes
FROM github_organization_app_installation
WHERE installed_at >= CURRENT_DATE - INTERVAL '30 days'

ORDER BY first_seen DESC;
