# Setup Guide: Dashboard + Sola MCP + Canvases

Your submission uses **three surfaces** powered by the same Sola data:

```
Google Workspace
       ↓
  Sola workspace (data source)
       ↓
  ┌────────────┬──────────────────┬─────────────────────┐
  │ Sola App   │ 2 Sola Canvases  │ Next.js Dashboard   │
  │ queries    │ CISO + Engineer  │ MCP + Slack webhook │
  │ alerts     │                  │ localhost:6472      │
  └────────────┴──────────────────┴─────────────────────┘
```

---

## Part 1 — Connect Google Workspace in Sola

1. [sola.security](https://sola.security) → Integrations → Data Sources → Google Workspace
2. Run GCP setup script in Cloud Shell
3. Google Admin → Security → API Controls → Domain-wide delegation → add Sola client ID
4. **Required scope:** `admin.directory.user.security` (enables `googleworkspace_oauth_token`)
5. Wait 10–15 min, then verify: `googleworkspace_oauth_token` has rows

---

## Part 2 — Build Sola app + 2 canvases (manual — no AI)

> **Do not paste AI prompts into Sola.** Follow `docs/manual-setup.md` and `docs/manual-canvas-build.md`.

### Create the app
Sola → **Apps → Create App** → name: `SaaS OAuth Risk Scorer`

### Import queries (in order)
Copy each file from `queries/` into Sola → Queries → New Query → Run → Publish.

See `queries/README.md`. Minimum set: queries 03, 04, 11, 12, 14, 15, 16.

### Canvas 1: CISO Risk Overview
Manual widgets from `docs/manual-canvas-build.md` — table/chart from `composite_oauth_risk_scores`.

### Canvas 2: App Permission Drilldown
Manual table + filters from `composite_oauth_risk_scores` + scope breakdown.

### Alerts + Slack

**Dashboard (fastest for demo):**
1. Set `SLACK_WEBHOOK_URL` in `dashboard/.env.local` — see [docs/slack-alerts.md](slack-alerts.md)
2. Run audit → **Alerts** page → **Send to Slack**

**Sola (automatic):** Manual alert rules — see `docs/manual-setup.md` Phase 3.5. Template in `prompts/04-alerts-and-workflow.md`.

---

## Part 3 — Wire dashboard via Sola MCP

### Generate token
1. Sola → Settings → Privacy and Security → Personal Tokens
2. Generate Token → copy **Client ID** and **Secret Key** (shown once — save both)

### Run dashboard
```powershell
cd dashboard
npm install
npm run dev
# Open http://localhost:6472
```

### Connect
1. Paste Client ID + Secret Key on landing page → **Run OAuth Audit**
2. Dashboard calls Sola MCP via `/api/sola/query` and `/api/sola/explore`
3. Live data loads from `googleworkspace_oauth_token` and `googleworkspace_oauth_audit`

### Optional: Cursor MCP
Add to Cursor MCP settings (`mcp/cursor-mcp-config.example.json`):
```json
{
  "mcpServers": {
    "sola-security": {
      "url": "https://api.sola.security/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_CLIENT_ID"
      }
    }
  }
}
```

Tools available: `execute_sql`, `explore_data`

---

## Part 4 — 1-minute video guide

| Time | Show |
|------|------|
| 0–10s | Problem: hidden OAuth tokens across your workspace |
| 10–20s | Sola: Google Workspace connected, data flowing |
| 20–35s | **App Inventory** — composite scoring, typosquat detection |
| 35–45s | **OAuth History** — sign-in-only events, pending sync |
| 45–55s | **Alerts page** → Send to Slack → show message in channel |
| 55–60s | "Built for boring.security with Sola MCP" |

---

## Submission checklist

- [ ] Google Workspace connected in Sola
- [ ] `googleworkspace_oauth_token` has rows
- [ ] Minimum queries imported (03, 04, 11, 12, 14, 15)
- [ ] Canvas 1: CISO Risk Overview
- [ ] Canvas 2: App Permission Drilldown
- [ ] Dashboard running: `npm run dev` in `dashboard/`
- [ ] Slack alert sent from Alerts page
- [ ] `SOLA_CLIENT_SECRET` and `SLACK_WEBHOOK_URL` NOT committed to repo
- [ ] 1-minute video recorded (sensitive data blurred)
- [ ] Featured image ready (16:9 PNG/JPEG ≤1 MB)
- [ ] Submitted at [boring.security](https://boring.security) before June 22
