-- Query: critical_apps_user_exposure
-- Purpose: For Critical/High apps — list every user who authorized them
-- Use for: remediation targeting ("revoke for these 47 users")
-- Publish as: critical_apps_user_exposure

SELECT
  r.app_name,
  r.risk_tier,
  r.raw_score,
  t.user_email,
  t.scope,
  t.authorized_at,
  CASE
    WHEN r.risk_tier = 'Critical' THEN 'Revoke for this user immediately'
    WHEN r.risk_tier = 'High'     THEN 'Review user authorization within 7 days'
    ELSE 'Monitor'
  END AS user_remediation
FROM gw_oauth_risk_scores r
JOIN googleworkspace_oauth_tokens t
  ON r.app_name = t.app_name
  AND r.client_id = t.client_id
WHERE r.risk_tier IN ('Critical', 'High')
ORDER BY r.raw_score DESC, t.user_email;
