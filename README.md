# SaaS OAuth Risk Scorer

Third-party OAuth risk intelligence for the [boring.security](https://boring.security) hackathon, built on [Sola Security](https://sola.security).

Connect your Google Workspace tenant, run an audit, and get every OAuth grant scored by **composite risk** — permissions × vendor trust + user exposure + context signals — with typosquat detection, full OAuth history, AI-powered search, and Slack alerts.

---

## What it does

| Feature | Detail |
|---------|--------|
| **Composite scoring** | `effective_permission × vendor_trust + exposure + context` — not just raw scope count |
| **Typosquat detection** | Flags apps like "Notionn" or "Free PDF Converter Pro" that pattern-match against known shadow IT signals |
| **App Inventory** | Every OAuth app ranked by composite score with one-click score breakdown |
| **OAuth History** | 4-state classification: active token · pending sync · sign-in-only (xAI, OpenAI, Claude) · DWD |
| **User Exposure** | Which users authorized which apps — with risk tier pulled through |
| **Ask AI / Search** | Natural language → live Sola SQL. "Who granted access to Calendly?" returns exact emails |
| **Slack Alerts** | Critical and High apps fire webhook notifications with full score breakdown |
| **Vendor research** | Three-pillar due-diligence layer (marketplace · legitimacy · security/compliance) adjusts scores |

---

## Architecture

```
Google Workspace
      │
   Sola MCP ──────────────────────────────────────────┐
      │                                                │
      ▼                                                ▼
 execute_sql                                     explore_data
 (structured queries)                       (natural language AI)
      │                                                │
      └────────────────┬───────────────────────────────┘
                       │
              Next.js Dashboard
              (localhost:6472)
                       │
              ┌────────┴────────┐
              │                 │
         Slack Webhook    Browser UI
         (alerts)         (scoring + search)
```

---

## Project structure

```
saas-oauth-risk-scorer/
├── README.md
├── dashboard/                          # Next.js 15 app — Sola MCP + Slack
│   └── src/
│       ├── app/dashboard/
│       │   ├── page.tsx                # Overview — stats + top risk apps
│       │   ├── apps/page.tsx           # App Inventory — composite scores, CSV export
│       │   ├── users/page.tsx          # User Exposure — per-user grant list
│       │   ├── history/page.tsx        # OAuth History — 4-state classification
│       │   ├── search/page.tsx         # Ask AI — live SQL + explore_data
│       │   ├── recent/page.tsx         # Recent Activity — shadow IT radar
│       │   └── alerts/page.tsx         # Alerts — Slack send + suppression
│       └── lib/
│           ├── queries.ts              # All Sola SQL queries
│           ├── reputation-engine.ts    # Composite score engine
│           ├── scope-scoring.ts        # OAuth scope → risk points
│           ├── search-engine.ts        # NL query → SQL / explore_data routing
│           ├── transformers.ts         # Row → typed data
│           ├── slack-alerts.ts         # Slack Block Kit formatting
│           └── config/
│               ├── scoring-algorithm.json
│               ├── vendor-reputation.json
│               └── approved-allowlist.json
├── config/                             # Scoring + vendor research config
│   ├── scoring-algorithm.json
│   ├── vendor-reputation.json
│   ├── risk-matrix.json
│   ├── approved-allowlist.json
│   ├── remediation-actions.json
│   ├── vendor-research-checklist.json
│   └── vendor-research-protocol.json
├── queries/                            # Sola SQL queries (import in order)
│   ├── README.md
│   └── 01-gw-oauth-inventory.sql … 16-ciso-summary-stats.sql
├── prompts/                            # Sola AI canvas + research prompts
│   ├── 01-create-app.md
│   ├── 02-ciso-canvas.md
│   ├── 03-engineer-canvas.md
│   ├── 04-alerts-and-workflow.md
│   ├── 05-oauth-search.md
│   ├── 05-vendor-reputation-research.md
│   ├── 06-sola-vendor-research-agent.md
│   └── 07-vendor-research-enhanced.md
├── docs/
│   ├── setup.md                        # Quick start entry point
│   ├── manual-setup.md                 # Full no-AI setup guide
│   ├── hybrid-setup.md                 # Sola app + dashboard wiring
│   ├── scoring-algorithm.md            # Composite formula deep-dive
│   ├── sola-schema.md                  # Live table names and joins
│   ├── slack-alerts.md                 # Slack webhook setup
│   ├── user-flow.md                    # End-to-end user journey
│   ├── seed-oauth-vendors.md           # Demo data seeding
│   ├── submission.md                   # Hackathon submission copy
│   └── rebuild-checklist.md            # Quick tick-list for fresh setup
└── mcp/
    └── cursor-mcp-config.example.json  # Sola MCP config template
```

---

## Quick start

### 1. Sola platform

1. Sign up at [sola.security](https://sola.security)
2. Connect **Google Workspace** (Admin SDK + OAuth audit scopes required)
3. Import SQL queries from `queries/` in order — see [`queries/README.md`](queries/README.md)
4. Minimum set for the dashboard: queries 03, 04, 11, 12, 14, 15 (see setup guide)

> Do **not** paste `prompts/01-create-app.md` into Sola AI — it burns credits. Use manual setup instead.

Full guide: [`docs/manual-setup.md`](docs/manual-setup.md)

### 2. Dashboard

```bash
cd dashboard
npm install
cp .env.example .env.local
# Fill in: SOLA_CLIENT_ID, SOLA_CLIENT_SECRET, SLACK_WEBHOOK_URL (optional)
npm run dev
# → http://localhost:6472
```

Open the dashboard, paste your Sola credentials, and click **Run OAuth Audit**.

Slack setup: [`docs/slack-alerts.md`](docs/slack-alerts.md)

---

## Composite scoring formula

```
composite = effective_permission + exposure_points + context_modifiers

where:
  effective_permission = permission_raw × (2.0 − vendor_trust / 100)
  exposure_points      = min(8, (authorized_users / org_users) × 8)
  context_modifiers    = sum of: unknown vendor, not in marketplace,
                         shadow IT, typosquat, marketplace verified, etc.
```

| Tier | Composite | Action |
|------|-----------|--------|
| Critical | ≥ 20 | P0 — revoke immediately, Slack + Jira |
| High | 14–19 | P1 — review within 24 h |
| Medium | 8–13 | P2 — quarterly review |
| Low | < 8 | Monitor |

Full formula docs: [`docs/scoring-algorithm.md`](docs/scoring-algorithm.md)

---

## Sola tables used

| Table | Data |
|-------|------|
| `googleworkspace_oauth_token` | Active OAuth apps, scopes, authorized users |
| `googleworkspace_user` | Org user count, primary emails |
| `googleworkspace_oauth_audit` | Audit log — all grant events including sign-in-only |

Full schema: [`docs/sola-schema.md`](docs/sola-schema.md)

---

## Hackathon

- **Competition:** [boring.security](https://boring.security)
- **Deadline:** June 22, 2026
- Built with [Sola Security MCP](https://sola.security)
