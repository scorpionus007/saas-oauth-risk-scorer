-- Query: oauth_by_scope
-- Purpose: Search — find every app holding a specific dangerous scope
-- Use for: "Where does Gmail access exist?" / scope heatmap
-- Publish as: oauth_by_scope

WITH scope_classified AS (
  SELECT
    app_name,
    client_id,
    user_email,
    scope,
    CASE
      WHEN scope LIKE '%mail.google.com%'                 THEN 'Gmail Full Access'
      WHEN scope LIKE '%admin.directory%'                   THEN 'Admin SDK'
      WHEN scope LIKE '%auth/drive%'
        AND scope NOT LIKE '%readonly%'                     THEN 'Drive Full Access'
      WHEN scope LIKE '%gmail.modify%'                      THEN 'Gmail Modify'
      WHEN scope LIKE '%gmail.readonly%'                    THEN 'Gmail Read-Only'
      WHEN scope LIKE '%drive.readonly%'                      THEN 'Drive Read-Only'
      WHEN scope LIKE '%calendar%'                            THEN 'Calendar Access'
      WHEN scope LIKE '%spreadsheets%'                        THEN 'Sheets Access'
      WHEN scope LIKE '%openid%' OR scope LIKE '%profile%'    THEN 'Basic Identity'
      ELSE 'Other'
    END AS scope_category,
    CASE
      WHEN scope LIKE '%mail.google.com%'
        OR scope LIKE '%admin.directory%'
        OR (scope LIKE '%auth/drive%' AND scope NOT LIKE '%readonly%') THEN 'Critical'
      WHEN scope LIKE '%gmail.modify%'
        OR scope LIKE '%gmail.compose%'
        OR (scope LIKE '%calendar%' AND scope NOT LIKE '%readonly%')    THEN 'High'
      WHEN scope LIKE '%gmail.readonly%'
        OR scope LIKE '%drive.readonly%'
        OR scope LIKE '%spreadsheets%'                                   THEN 'Medium'
      ELSE 'Low'
    END AS scope_risk
  FROM googleworkspace_oauth_tokens
)
SELECT
  scope_category,
  scope_risk,
  scope,
  app_name,
  COUNT(DISTINCT user_email)    AS users_with_scope,
  ARRAY_AGG(DISTINCT user_email) AS affected_users
FROM scope_classified
GROUP BY scope_category, scope_risk, scope, app_name
ORDER BY
  CASE scope_risk
    WHEN 'Critical' THEN 1
    WHEN 'High'     THEN 2
    WHEN 'Medium'   THEN 3
    ELSE 4
  END,
  users_with_scope DESC;
