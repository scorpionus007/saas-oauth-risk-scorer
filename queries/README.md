# Sola SQL Queries — Manual Import (No AI)

Copy each query into your Sola app (**Queries → New Query**). Check column names in **Integrations → table Preview** before publishing. Do **not** ask Sola AI to fix SQL.

> **Table name:** Live Sola uses `googleworkspace_oauth_token` (singular). SQL files may say `googleworkspace_oauth_tokens` — replace with the singular name and `display_text` for app name when importing. See `docs/sola-schema.md`.

## Minimum hackathon set (publish these 8 first)

| Order | File | Publish as |
|-------|------|------------|
| 1 | `11-vendor-reputation-lookup.sql` | `vendor_reputation_lookup` |
| 2 | `14-vendor-reputation-research.sql` | `vendor_reputation_research` |
| 3 | `15-approved-allowlist.sql` | `approved_allowlist` |
| 4 | `03-gw-risk-scorer.sql` | `gw_oauth_risk_scores` |
| 5 | `04-github-risk-scorer.sql` | `github_app_risk_scores` |
| 6 | `12-composite-risk-scorer.sql` | `composite_oauth_risk_scores` |
| 7 | `16-ciso-summary-stats.sql` | `ciso_summary_stats` |
| 8 | `01-gw-oauth-inventory.sql` | `gw_oauth_inventory` |

## Full import order

Run and publish in this order — later queries depend on earlier published tables:

| # | File | Publish as | Depends on |
|---|------|------------|------------|
| 01 | `01-gw-oauth-inventory.sql` | `gw_oauth_inventory` | `googleworkspace_oauth_token` |
| 02 | `02-github-app-inventory.sql` | `github_app_inventory` | `github_organization_app_installation` |
| 03 | `03-gw-risk-scorer.sql` | `gw_oauth_risk_scores` | `googleworkspace_oauth_token` |
| 04 | `04-github-risk-scorer.sql` | `github_app_risk_scores` | `github_organization_app_installation` |
| 05 | `05-cross-platform-correlation.sql` | `cross_platform_apps` | `gw_oauth_risk_scores`, GitHub table |
| 06 | `06-recently-added-apps.sql` | `recently_added_apps` | Both source tables |
| 07 | `07-oauth-search-by-user.sql` | `oauth_by_user` | Both source tables |
| 08 | `08-oauth-search-by-scope.sql` | `oauth_by_scope` | `googleworkspace_oauth_token` |
| 09 | `09-unified-oauth-audit.sql` | `unified_oauth_audit` | `gw_oauth_risk_scores`, `github_app_risk_scores` |
| 10 | `10-critical-apps-user-exposure.sql` | `critical_apps_user_exposure` | `gw_oauth_risk_scores`, tokens table |
| 11 | `11-vendor-reputation-lookup.sql` | `vendor_reputation_lookup` | None (static VALUES table) |
| 12 | `12-composite-risk-scorer.sql` | `composite_oauth_risk_scores` | `gw_oauth_risk_scores`, `github_app_risk_scores`, `vendor_reputation_lookup` |
| 13 | `13-vendor-research-queue.sql` | `vendor_research_queue` | `composite_oauth_risk_scores`, `vendor_reputation_research` |
| 14 | `14-vendor-reputation-research.sql` | `vendor_reputation_research` | None (agent-populated after research) |
| 15 | `15-approved-allowlist.sql` | `approved_allowlist` | None (static org-approved apps) |
| 16 | `16-ciso-summary-stats.sql` | `ciso_summary_stats` | `composite_oauth_risk_scores` |

**Primary table:** `composite_oauth_risk_scores`. Canvases and alerts use this.

Setup guide: `docs/manual-setup.md` | Canvas build: `docs/manual-canvas-build.md`

## Manual SQL fixes (no AI)

After pasting a query, if it fails:

1. Open Integrations → source table → Preview → note exact column names
2. Edit SQL locally, find/replace column names, re-paste
3. If `ARRAY_AGG` fails: use `STRING_AGG(DISTINCT scope, ', ') AS scopes`
4. If query 12 fails: ensure 11, 14, 15, 03, 04 are published first
