-- Query: github_app_risk_scores
-- Purpose: Score GitHub App installations by permission risk
-- Note: permissions column is JSON — adjust parsing if Sola stores it differently
-- Publish as: github_app_risk_scores

SELECT
  app_name,
  app_id,
  installation_id,
  target_type,
  repository_selection,
  permissions,
  installed_at,
  CASE
    WHEN permissions::text LIKE '%"secrets"%write%'
      OR permissions::text LIKE '%"workflows"%write%'
      OR permissions::text LIKE '%"administration"%write%'  THEN 10
    WHEN permissions::text LIKE '%"contents"%write%'
      OR permissions::text LIKE '%"deployments"%write%'    THEN 7
    WHEN permissions::text LIKE '%"pull_requests"%write%'     THEN 4
    WHEN permissions::text LIKE '%"contents"%read%'          THEN 4
    ELSE 1
  END AS raw_score,
  CASE
    WHEN permissions::text LIKE '%"secrets"%write%'
      OR permissions::text LIKE '%"workflows"%write%'
      OR permissions::text LIKE '%"administration"%write%'  THEN 'Critical'
    WHEN permissions::text LIKE '%"contents"%write%'
      OR permissions::text LIKE '%"deployments"%write%'      THEN 'High'
    WHEN permissions::text LIKE '%"pull_requests"%write%'
      OR permissions::text LIKE '%"contents"%read%'          THEN 'Medium'
    ELSE 'Low'
  END AS risk_tier,
  CASE
    WHEN repository_selection = 'all' THEN raw_score + 1
    ELSE raw_score
  END AS adjusted_score,
  CASE
    WHEN permissions::text LIKE '%"secrets"%write%'
      OR permissions::text LIKE '%"workflows"%write%'         THEN 'Revoke immediately — CI/CD supply chain risk'
    WHEN permissions::text LIKE '%"contents"%write%'           THEN 'Review write access — restrict to selected repos'
    ELSE 'Monitor — read-only or low-permission install'
  END AS recommended_action
FROM github_organization_app_installation
ORDER BY adjusted_score DESC, installed_at DESC;
