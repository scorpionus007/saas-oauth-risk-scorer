-- Query: cross_platform_apps
-- Purpose: Find vendors present in BOTH Google Workspace and GitHub
-- Requires: gw_oauth_risk_scores and github_organization_app_installation
-- Publish as: cross_platform_apps

SELECT
  gw.app_name                       AS app_name,
  gw.authorized_users               AS gw_users_exposed,
  gh.repository_selection           AS github_scope,
  'Google Workspace + GitHub'       AS platforms,
  gw.risk_tier                      AS gw_risk_tier,
  gh.permissions                    AS github_permissions,
  CASE
    WHEN gw.risk_tier = 'Critical'  THEN 'CRITICAL CROSS-PLATFORM'
    WHEN gw.risk_tier = 'High'        THEN 'HIGH CROSS-PLATFORM'
    ELSE                                   'CROSS-PLATFORM'
  END AS combined_risk_flag,
  'Escalate — vendor has access on both platforms. Review and revoke together.' AS recommended_action
FROM gw_oauth_risk_scores gw
JOIN github_organization_app_installation gh
  ON LOWER(gw.app_name) LIKE CONCAT('%', LOWER(gh.app_name), '%')
  OR LOWER(gh.app_name) LIKE CONCAT('%', LOWER(gw.app_name), '%')
ORDER BY gw.risk_tier DESC, gw.authorized_users DESC;
