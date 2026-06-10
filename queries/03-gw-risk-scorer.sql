-- Query: gw_oauth_risk_scores
-- Purpose: Score each GW OAuth app by dangerous scope patterns
-- Aligned to Google non-sensitive / sensitive / restricted classification
-- Publish as: gw_oauth_risk_scores

WITH scope_scores AS (
  SELECT
    app_name,
    client_id,
    user_email,
    scope,
    CASE
      WHEN scope LIKE '%mail.google.com%'                 THEN 10
      WHEN scope LIKE '%admin.directory.user%'
        AND scope NOT LIKE '%readonly%'                   THEN 10
      WHEN scope LIKE '%admin.directory.group%'
        AND scope NOT LIKE '%readonly%'                   THEN 10
      WHEN scope LIKE '%admin%'                           THEN 10
      WHEN scope LIKE '%auth/drive%'
        AND scope NOT LIKE '%readonly%'
        AND scope NOT LIKE '%file%'
        AND scope NOT LIKE '%appdata%'                    THEN 10
      WHEN scope LIKE '%gmail.modify%'                    THEN 7
      WHEN scope LIKE '%gmail.compose%'                   THEN 7
      WHEN scope LIKE '%calendar%'
        AND scope NOT LIKE '%readonly%'                   THEN 7
      WHEN scope LIKE '%contacts%'
        AND scope NOT LIKE '%readonly%'                   THEN 7
      WHEN scope LIKE '%drive.file%'                      THEN 7
      WHEN scope LIKE '%gmail.readonly%'                  THEN 4
      WHEN scope LIKE '%mail.readonly%'                   THEN 4
      WHEN scope LIKE '%drive.readonly%'                  THEN 4
      WHEN scope LIKE '%calendar.readonly%'               THEN 4
      WHEN scope LIKE '%spreadsheets%'                    THEN 4
      WHEN scope LIKE '%contacts.readonly%'               THEN 4
      ELSE 1
    END AS scope_score
  FROM googleworkspace_oauth_tokens
),
app_scores AS (
  SELECT
    app_name,
    client_id,
    COUNT(DISTINCT user_email)  AS authorized_users,
    SUM(scope_score)            AS raw_score,
    ARRAY_AGG(DISTINCT scope)   AS all_scopes
  FROM scope_scores
  GROUP BY app_name, client_id
)
SELECT
  app_name,
  client_id,
  authorized_users,
  raw_score,
  all_scopes,
  CASE
    WHEN raw_score >= 8  THEN 'Critical'
    WHEN raw_score >= 5  THEN 'High'
    WHEN raw_score >= 3  THEN 'Medium'
    ELSE                      'Low'
  END AS risk_tier,
  CASE
    WHEN raw_score >= 8  THEN 'Revoke immediately — audit users and check for exfiltration'
    WHEN raw_score >= 5  THEN 'Review within 7 days — confirm scope need, request downgrade'
    WHEN raw_score >= 3  THEN 'Add to quarterly third-party risk review'
    ELSE                      'Monitor — no immediate action'
  END AS recommended_action
FROM app_scores
ORDER BY raw_score DESC, authorized_users DESC;
