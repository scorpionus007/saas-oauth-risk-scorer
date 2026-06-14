# Sola AI Prompt — Create the App (v2 Composite Scoring)

> **⚠️ DO NOT USE if AI credits are limited or account was reset.**  
> Use **`docs/manual-setup.md`** instead — create app via UI, paste SQL manually.

Paste this into your Sola workspace home **only if you have AI credits to spare**:
```
Build a third-party OAuth risk scoring and audit app for Google Workspace and GitHub.

Use the v2 COMPOSITE scoring algorithm (not permission-only):
- composite_score = effective_permission + exposure_points + context_modifiers
- effective_permission = permission_raw × (2.0 - vendor_trust/100)
- vendor_trust comes from vendor_reputation_lookup (enterprise SaaS = high trust, unknown = low)
- exposure_points = min(8, authorized_users / org_users × 8)
- context modifiers: unknown vendor +3, not in marketplace +2, cross-platform +2, GitHub org-wide +2

The app should:
1. Inventory every OAuth app (googleworkspace_oauth_tokens) and GitHub App (github_organization_app_installation)
2. Score each app with composite_oauth_risk_scores — vendor reputation is a major factor
3. Flag Critical (≥20), High (≥14), Medium (≥8), Low (<8)
4. Show vendor_trust, vendor_tier, and reputation_status per app
5. Flag REPUTATION_REVIEW_REQUIRED for unknown vendors (trust < 50)
6. Cross-platform correlation (apps on BOTH GW and GitHub)
7. Search: by user, by scope, by platform
8. Remediation recommendations per tier (revoke, restrict, quarterly review)
9. CISO executive dashboard + engineer drilldown canvas
10. Alert when composite_score >= 14 → Slack + Jira ticket
11. Alert when new app authorized in last 24h (shadow IT)

Name the app: SaaS OAuth Risk Scorer
```

## After app creation — import queries in order

See `queries/README.md`. **Critical new queries:**

| # | Publish as | Purpose |
|---|------------|---------|
| 11 | `vendor_reputation_lookup` | Vendor trust database |
| 12 | `composite_oauth_risk_scores` | v2 composite algorithm |

Then paste prompts from:
- `prompts/02-ciso-canvas.md` — executive dashboard
- `prompts/03-engineer-canvas.md` — permission drilldown
- `prompts/04-alerts-and-workflow.md` — Slack + Jira
- `prompts/06-sola-vendor-research-agent.md` — **wire agentic vendor research into live app**
- `prompts/05-vendor-reputation-research.md` — manual research for single apps

**App already live?** Skip create prompt. Paste `prompts/06-sola-vendor-research-agent.md` to add the research layer. See `docs/sola-live-deployment.md`.
