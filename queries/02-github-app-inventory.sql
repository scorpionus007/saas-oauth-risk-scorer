-- Query: github_app_inventory
-- Purpose: Full inventory of GitHub App installations
-- Source table: github_organization_app_installation
-- Publish as: github_app_inventory

SELECT
  a.app_name,
  a.app_id,
  a.installation_id,
  a.target_type,
  a.repository_selection,
  a.permissions,
  a.installed_at,
  a.updated_at
FROM github_organization_app_installation a
ORDER BY a.installed_at DESC;
