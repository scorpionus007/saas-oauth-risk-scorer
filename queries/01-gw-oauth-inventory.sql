-- Query: gw_oauth_inventory
-- Purpose: Full inventory of Google Workspace OAuth authorizations
-- Source table: googleworkspace_oauth_tokens
-- Publish as: gw_oauth_inventory

SELECT
  t.app_name,
  t.client_id,
  COUNT(DISTINCT t.user_email)      AS authorized_users,
  ARRAY_AGG(DISTINCT t.scope
    ORDER BY t.scope)               AS scopes,
  MAX(t.authorized_at)              AS last_authorized_at,
  MIN(t.authorized_at)              AS first_authorized_at
FROM googleworkspace_oauth_tokens t
GROUP BY
  t.app_name,
  t.client_id
ORDER BY authorized_users DESC;
