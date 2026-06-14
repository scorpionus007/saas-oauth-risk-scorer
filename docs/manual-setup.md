# Manual Setup — No Sola AI Required

Use this guide after account reset. **Do not paste prompts into Sola workspace home** — that burns AI credits. Everything below is copy-paste SQL + UI clicks only.

**Hackathon deadline:** June 22, 2026

---

## Strategy: Two paths

| Path | Time | What you get | AI credits |
|------|------|--------------|------------|
| **A — Fast (recommended first)** | ~45 min | Live dashboard with composite scoring via MCP | 0 |
| **B — Full Sola app** | ~2–3 hrs | Sola app + 2 canvases + alerts + dashboard | 0 |

Do **Path A today** so you have a working demo even if Sola UI takes longer. Add Path B for submission screenshots.

---

## Phase 1 — New Sola account + integrations (~30 min)

### 1.1 Create account
1. Sign up at https://sola.security (new account)
2. Complete workspace setup
3. **Do not** use the workspace AI chat to "build an app"

### 1.2 Google Workspace
1. **Integrations → Data Sources → New → Google Workspace**
2. Run the GCP setup script in Cloud Shell (use `admin@yourdomain.com`)
3. **Google Admin → Security → API Controls → Domain-wide delegation**
4. Add Sola client ID with scopes:
   - `admin`, `drive`, `gmail`, `people`, `drivelabels`, `cloudidentity`
   - **Required for OAuth audit:** `admin.directory.user.security`
5. Finish wizard → wait **10–15 min** for sync
6. **Verify:** Integrations → Google Workspace → Tables → `googleworkspace_oauth_token` has rows

> **Table name is singular:** `googleworkspace_oauth_token` (not `oauth_tokens`). See `docs/sola-schema.md`.

### 1.3 Get MCP credentials (do this before building app)
1. **Settings → Privacy and Security → Personal Tokens → Generate**
2. Copy **Client ID** and **Secret Key** (both shown once — save them)
3. Dashboard needs **both** — Client ID alone will not authenticate

Optional: save in `dashboard/.env.local`:
```
SOLA_CLIENT_ID=your-id
SOLA_CLIENT_SECRET=your-secret
```

---

## Phase 2 — Path A: Dashboard only (~15 min, zero AI)

This path queries raw Sola tables via MCP and runs **composite scoring in the dashboard** (vendor reputation + permissions + Slack alerts).

```powershell
cd C:\Users\Skyworth\Projects\saas-oauth-risk-scorer\dashboard
npm install
npm run dev
```

1. Open http://localhost:6472
2. Paste **Client ID** and **Secret Key** → **Run OAuth Audit**
3. You should see live apps with composite scores once GW is connected

### Slack (optional, ~5 min)

1. Create Slack Incoming Webhook — [docs/slack-alerts.md](slack-alerts.md)
2. Add to `dashboard/.env.local`: `SLACK_WEBHOOK_URL=https://hooks.slack.com/...`
3. **Alerts** page → **Test** → **Send N to Slack**

**You can submit with this** + screenshots if canvases are not ready. The dashboard is a valid Sola MCP build per hackathon rules.

---

## Phase 3 — Path B: Manual Sola app (~2 hrs)

### 3.1 Create blank app (UI only)
1. Sola → **Apps → Create App** (or **+ New App**)
2. Name: `SaaS OAuth Risk Scorer`
3. Description: `Composite OAuth risk scoring for Google Workspace`
4. **Do not** use "generate with AI"

### 3.2 Discover column names (no AI)

Before pasting SQL, confirm columns:

1. **Integrations → Google Workspace → `googleworkspace_oauth_token` → Preview**
   - Expected: `display_text`, `client_id`, `user_key`, `scopes`, `sola_snapshot`

If a column differs, edit the SQL file locally before pasting (find/replace). See `docs/sola-schema.md` for verified column names.

**Or** use MCP from Cursor:
```json
// mcp/cursor-mcp-config.example.json — add your token, then ask Cursor:
// "Run execute_sql: SELECT * FROM googleworkspace_oauth_token LIMIT 5"
```

### 3.3 Import queries manually

For each file in `queries/`:

1. App → **Queries → New Query**
2. Copy entire `.sql` file contents → paste
3. **Run** → fix any column errors against preview schema
4. **Publish** with exact name from `queries/README.md`

**Minimum for hackathon (publish these first):**

| Order | File | Publish as |
|-------|------|------------|
| 1 | `11-vendor-reputation-lookup.sql` | `vendor_reputation_lookup` |
| 2 | `14-vendor-reputation-research.sql` | `vendor_reputation_research` |
| 3 | `15-approved-allowlist.sql` | `approved_allowlist` |
| 4 | `03-gw-risk-scorer.sql` | `gw_oauth_risk_scores` |
| 5 | `12-composite-risk-scorer.sql` | `composite_oauth_risk_scores` |
| 6 | `01-gw-oauth-inventory.sql` | `gw_oauth_inventory` |

**Add when time permits:** 05–10, 13

**Common SQL fixes (no AI):**

| Error | Fix |
|-------|-----|
| `ARRAY_AGG` not supported | Replace with `STRING_AGG(DISTINCT scope, ', ')` and split in canvas |
| `authorized_at` missing | Try `created_at`, `last_updated`, or check preview |
| `permissions::text` fails | Try `CAST(permissions AS VARCHAR)` |
| Query 12 fails on missing table | Publish 11, 14, 15 first |
| Empty research table | Query 14 is intentionally empty — that's OK |

### 3.4 Build canvases manually (no AI)

See **`docs/manual-canvas-build.md`** for widget-by-widget instructions.

Summary:
- **Canvas 1:** CISO Risk Overview — KPIs + table from `composite_oauth_risk_scores`
- **Canvas 2:** Engineer Drilldown — full table + filters from same query

### 3.5 Alerts — dashboard Slack (recommended) + optional Sola

**Dashboard webhook (no Sola connector required):**

1. Follow [docs/slack-alerts.md](slack-alerts.md) — create Incoming Webhook
2. Set `SLACK_WEBHOOK_URL` in `dashboard/.env.local`
3. Run audit → **Alerts** → **Send to Slack**

**Sola automatic alerts (optional):**

1. **Integrations → Connectors → Slack** (connect workspace)
2. **Integrations → Connectors → Jira** (if available)
3. App → **Alerts → New Alert**
   - Source: `composite_oauth_risk_scores`
   - Condition: `composite_score >= 14` AND `alert_suppressed = false`
   - Action: Send Slack to `#security-alerts`
4. Second alert: `composite_score >= 20` → `#security-incidents`

Message template (copy into alert body):
```
:rotating_light: {{risk_tier}} OAuth Risk — {{app_name}} ({{platform}})
Composite: {{composite_score}} | Vendor trust: {{vendor_trust}}/100
Users: {{authorized_users}} | Action: {{recommended_action}}
```

---

## Phase 4 — Vendor research (manual, no agent)

When a new unknown app appears:

1. Check Google Workspace Marketplace + GitHub Marketplace
2. Check G2 / company website
3. Quick search: `"app name" security OR oauth site:reddit.com`
4. Add row to `vendor_reputation_research` query in Sola (edit query, add VALUES row)
5. Re-run `composite_oauth_risk_scores`

Example row to add in query 14:
```sql
('my_unknown_app', 35, 'T4', 'No marketplace listing. Small web presence.', 'web search', '2026-06-13')
```

Document reasoning in your hackathon video — "we research vendors before alerting."

---

## Phase 5 — Submission checklist

- [ ] Google Workspace connected, `googleworkspace_oauth_token` has rows
- [ ] MCP token works in dashboard (live data, not demo mode)
- [ ] At least 6 queries published in Sola app
- [ ] Canvas 1: CISO overview (table or chart from composite scores)
- [ ] Canvas 2: Engineer drilldown
- [ ] Slack test from dashboard Alerts page — see docs/slack-alerts.md
- [ ] Screenshots: Sola canvas + dashboard + alerts page
- [ ] 1-minute video (see `docs/hybrid-setup.md` script)
- [ ] Submit at boring.security before June 22

---

## What NOT to do

| Avoid | Why |
|-------|-----|
| Paste `prompts/01-create-app.md` into Sola home | Burns AI credits, may get blocked again |
| "Build me an app" in Sola chat | Same |
| Ask Sola AI to fix every SQL error | Use schema preview + manual edit |
| Rebuild all 24 queries Sola AI made before | Our 15 repo queries are enough |

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `googleworkspace_oauth_token` empty | Add `admin.directory.user.security` to domain-wide delegation |
| Dashboard shows demo data | Token not saved — reconnect at localhost:6472 |
| MCP validate fails | Regenerate Personal Token in new account |
| Composite query fails | Publish 03, 04, 11, 14, 15 before 12 |
| sola-security-app alerts noise | Already in `15-approved-allowlist.sql` — `suppress_alerts=true` |

---

## Time budget (2-day rebuild)

| Day | Tasks |
|-----|-------|
| **Day 1 AM** | GW connect, MCP token, dashboard live |
| **Day 1 PM** | Publish queries 11, 14, 15, 03, 12; verify composite scores in Sola |
| **Day 2 AM** | Build 2 canvases manually |
| **Day 2 PM** | Slack alert, screenshots, 1-min video, submit |
