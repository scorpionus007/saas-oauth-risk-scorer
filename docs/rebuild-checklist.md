# Rebuild Checklist — New Sola Account

Print this or tick in your editor. **No Sola AI chat.**

## Integrations
- [ ] New Sola account created
- [ ] Google Workspace connected
- [ ] Domain-wide delegation includes `admin.directory.user.security`
- [ ] `googleworkspace_oauth_token` has rows
- [ ] GitHub Cloud connected
- [ ] `github_organization_app_installation` has rows
- [ ] Personal Token (Client ID + Secret) saved

## Path A — Dashboard (do first)
- [ ] `cd dashboard && npm run dev`
- [ ] http://localhost:6472 loads
- [ ] Client ID + Secret pasted → live audit (not demo mode)
- [ ] Apps show composite scores + vendor trust + ScoreBreakdown
- [ ] Users page shows GW emails + GitHub org exposure
- [ ] `SLACK_WEBHOOK_URL` in `.env.local` or Alerts page webhook
- [ ] Alerts page → Test → Send to Slack works

## Path B — Sola app (manual)
- [ ] Blank app created: `SaaS OAuth Risk Scorer`
- [ ] Query 11 `vendor_reputation_lookup` published
- [ ] Query 14 `vendor_reputation_research` published (empty OK)
- [ ] Query 15 `approved_allowlist` published
- [ ] Query 03 `gw_oauth_risk_scores` published
- [ ] Query 04 `github_app_risk_scores` published
- [ ] Query 12 `composite_oauth_risk_scores` published
- [ ] Query 16 `ciso_summary_stats` published (optional KPI helper)
- [ ] Queries 01–02 inventory published
- [ ] Composite scores match dashboard roughly

## Canvases (manual widgets)
- [ ] Canvas 1: CISO Risk Overview
- [ ] Canvas 2: App Permission Drilldown
- [ ] Screenshot both canvases

## Alerts
- [ ] Dashboard Slack: Test + Send N to Slack from Alerts page
- [ ] Optional: Sola Slack connector + alert composite_score >= 14
- [ ] Allowlist suppresses sola-security-app

## Submission
- [ ] 1-minute video recorded (include Slack send beat)
- [ ] Submitted to boring.security
- [ ] Shared for community vote
