# User Flow

## End-to-end journey

```
Sign in to Sola
    ↓
Connect Google Workspace + GitHub
    ↓
OAuth data syncs automatically
    ↓
Dashboard: "Run OAuth Audit" — MCP queries + composite scoring
    ↓
Risk tiers, search, remediation, score breakdown
    ↓
Alerts page: review High/Critical apps
    ↓
Send to Slack → #security-alerts
```

## Step-by-step

### 1. Sign in
User logs into their Sola workspace. One account, one security graph.

### 2. Connect data sources
- **Google Workspace:** OAuth token inventory via `googleworkspace_oauth_token` (join `googleworkspace_user` for emails and org size)
- **GitHub:** org app installations via `github_organization_app_installation`; member exposure via `github_organization_member`

Read-only. Sola never modifies your stack.

### 3. Audit runs
Dashboard calls Sola MCP and scores each app in-process:
- Inventory every 3rd-party app on both platforms
- Compute **permission_raw** from scope sensitivity matrix
- Apply **vendor trust** (curated + research profiles)
- Add **exposure** (authorized users / org user count) and **context** modifiers
- Attach remediation recommendation per app

Primary output: ranked app list with composite scores in the dashboard (Sola query `composite_oauth_risk_scores` mirrors this for canvases).

### 4. Dashboard views

**CISO Risk Overview**
- Risk distribution (Critical / High / Medium / Low)
- Top 5 riskiest apps by composite score
- Users exposed to Critical apps
- Cross-platform exposure
- New apps this month

**App Permission Drilldown**
- Composite + permission raw columns
- ScoreBreakdown: effective permission, vendor trust, exposure, context
- Per-user OAuth exposure (GW) and org-wide GitHub exposure
- Remediation actions

### 5. OAuth Search & Score AI

Answer questions like:
- Where is OAuth used in our org?
- Which users authorized risky apps?
- Why is this app Critical? (full score parameters)
- Same vendor on GW and GitHub?
- What got added in the last 7 days?

### 6. Alerts and response

| Alert | Trigger | Action |
|-------|---------|--------|
| P0 Critical | composite ≥ 20 | Slack (dashboard or Sola workflow) |
| P1 High | composite ≥ 14 | Slack to #security-alerts |
| Unknown vendor | reputation review + score ≥ 8 | Research queue |
| New SaaS App | authorized in last 24h | Shadow IT notification |

**Dashboard path:** Alerts page → configure webhook → **Send N to Slack** or per-app **Slack** button.

See [docs/slack-alerts.md](slack-alerts.md) for webhook setup.

## What makes this different from inventory

| Feature | Inventory only | This app |
|---------|---------------|----------|
| App list | ✓ | ✓ |
| Composite risk score | ✗ | ✓ |
| Vendor trust multiplier | ✗ | ✓ |
| Scope risk classification | ✗ | ✓ |
| User exposure weighting | ✗ | ✓ |
| Cross-platform correlation | ✗ | ✓ |
| Remediation recommendations | ✗ | ✓ |
| OAuth search with score explain | ✗ | ✓ |
| Slack alerts (webhook + Sola) | ✗ | ✓ |
