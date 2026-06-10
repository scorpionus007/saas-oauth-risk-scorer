# Setup Guide

## Prerequisites

- Sola Security account — [sola.security](https://sola.security) (free tier)
- Google Workspace with Super Admin access
- GCP project for domain-wide delegation
- GitHub organization with admin access

## Step 1: Create Sola account

1. Sign up at https://sola.security
2. Complete workspace setup
3. Note your workspace name

## Step 2: Connect Google Workspace

1. Sola → Integrations → Data Sources → New → Google Workspace
2. Run the Sola setup script in GCP Cloud Shell
3. In Google Admin: Security → API Controls → Domain-wide Delegation
4. Add the Sola client ID with scopes:
   - `admin`, `drive`, `gmail`, `people`, `drivelabels`, `cloudidentity`
   - **Critical:** `admin.directory.user.security` (required for OAuth tokens table)
5. Complete the Sola wizard and wait 10–15 min for sync
6. Verify: Integrations → Google Workspace → Tables → `googleworkspace_oauth_tokens` has rows

## Step 3: Connect GitHub

1. Sola → Integrations → Data Sources → New → GitHub Cloud
2. Install Sola GitHub App on your organization
3. Wait 5–10 min for sync
4. Verify: `github_organization_app_installation` has rows

## Step 4: Create the app

1. Open Sola workspace home
2. Paste the prompt from `prompts/01-create-app.md`
3. Import SQL queries from `queries/` in order (see `queries/README.md`)
4. Publish each query with the specified name

## Step 5: Build canvases

1. Use `prompts/02-ciso-canvas.md` for the executive dashboard
2. Use `prompts/03-engineer-canvas.md` for the engineer drilldown

## Step 6: Configure alerts and Slack

1. Follow `prompts/04-alerts-and-workflow.md`
2. Connect Slack: Integrations → Connectors → Slack

## Step 7: (Optional) Sola MCP in Cursor

1. Sola → Settings → Privacy and Security → Personal Tokens → Generate
2. Copy Client ID (shown once)
3. Add to Cursor MCP config — see `mcp/cursor-mcp-config.example.json`

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `googleworkspace_oauth_tokens` empty | Add `admin.directory.user.security` to domain-wide delegation |
| Column name errors in SQL | Ask Sola AI: "Show schema for googleworkspace_oauth_tokens" |
| ARRAY_AGG not supported | Ask Sola AI to rewrite with STRING_AGG |
| Cross-platform join returns nothing | Tune LIKE conditions in query 05 |
