# Sola SQL Queries

Copy each query into your Sola app (Queries > New Query). Ask Sola AI to fix column names against your live schema before publishing.

## Import order

Run and publish in this order — later queries depend on earlier published tables:

| # | File | Publish as | Depends on |
|---|------|------------|------------|
| 01 | `01-gw-oauth-inventory.sql` | `gw_oauth_inventory` | `googleworkspace_oauth_tokens` |
| 02 | `02-github-app-inventory.sql` | `github_app_inventory` | `github_organization_app_installation` |
| 03 | `03-gw-risk-scorer.sql` | `gw_oauth_risk_scores` | `googleworkspace_oauth_tokens` |
| 04 | `04-github-risk-scorer.sql` | `github_app_risk_scores` | `github_organization_app_installation` |
| 05 | `05-cross-platform-correlation.sql` | `cross_platform_apps` | `gw_oauth_risk_scores`, GitHub table |
| 06 | `06-recently-added-apps.sql` | `recently_added_apps` | Both source tables |
| 07 | `07-oauth-search-by-user.sql` | `oauth_by_user` | Both source tables |
| 08 | `08-oauth-search-by-scope.sql` | `oauth_by_scope` | `googleworkspace_oauth_tokens` |
| 09 | `09-unified-oauth-audit.sql` | `unified_oauth_audit` | `gw_oauth_risk_scores`, `github_app_risk_scores` |
| 10 | `10-critical-apps-user-exposure.sql` | `critical_apps_user_exposure` | `gw_oauth_risk_scores`, tokens table |

## Sola AI helper prompts

After pasting a query:

```
Refine this SQL for the exact columns in googleworkspace_oauth_tokens and github_organization_app_installation
```

```
If ARRAY_AGG is not supported, rewrite using STRING_AGG
```

```
Add a user_coverage_pct column: authorized_users / total distinct users in googleworkspace_oauth_tokens
```
