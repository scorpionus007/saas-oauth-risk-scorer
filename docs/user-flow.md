# User Flow

## End-to-end journey

```
Sign in to Sola
    ↓
Connect Google Workspace + GitHub
    ↓
OAuth data syncs automatically
    ↓
"Run Audit" — queries score every app
    ↓
Dashboard: risk tiers, search, remediation
    ↓
Alerts fire on Critical / new apps
    ↓
Slack notification to security team
```

## Step-by-step

### 1. Sign in
User logs into their Sola workspace. One account, one security graph.

### 2. Connect data sources
- **Google Workspace:** full OAuth token inventory via `googleworkspace_oauth_tokens`
- **GitHub:** all org app installations via `github_organization_app_installation`

Read-only. Sola never modifies your stack.

### 3. Audit runs
Once data is connected, the app queries run automatically:
- Inventory every 3rd-party app on both platforms
- Score each app by scope/permission risk
- Apply multipliers (user coverage, org-wide install, cross-platform)
- Attach remediation recommendation per app

Primary output: `unified_oauth_audit` table.

### 4. Dashboard views

**CISO Risk Overview**
- Risk distribution (Critical / High / Medium / Low)
- Top 5 riskiest apps
- Users exposed to Critical apps
- Cross-platform exposure
- New apps this month

**App Permission Drilldown**
- Every scope, every user, every permission
- Scope heatmap
- Per-user OAuth exposure
- Remediation actions

### 5. OAuth search

Answer questions like:
- Where is OAuth used in our org?
- Which users authorized risky apps?
- Where does Gmail access exist?
- Same vendor on GW and GitHub?
- What got added in the last 7 days?

See `prompts/05-oauth-search.md` for all search prompts.

### 6. Alerts and response

| Alert | Trigger | Action |
|-------|---------|--------|
| High-Risk OAuth App | GW app scores Critical | Slack to #security-alerts |
| Critical GitHub App | secrets:write or workflows:write | Slack to #security-alerts |
| New SaaS App | App authorized in last 24h | Shadow IT notification |

## What makes this different from inventory

| Feature | Inventory only | This app |
|---------|---------------|----------|
| App list | ✓ | ✓ |
| Risk score per app | ✗ | ✓ |
| Scope risk classification | ✗ | ✓ |
| User exposure weighting | ✗ | ✓ |
| Cross-platform correlation | ✗ | ✓ |
| Remediation recommendations | ✗ | ✓ |
| OAuth search by user/scope | ✗ | ✓ |
| Real-time Slack alerts | ✗ | ✓ |
