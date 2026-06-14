# Hackathon Submission — SaaS OAuth Risk Scorer

## Project title
`SaaS OAuth Risk Scorer`

## Short description (≤160 chars)
`Scores every Google Workspace OAuth grant by risk — permissions × vendor trust + exposure — with typosquat detection, OAuth history, AI search, and Slack alerts.`

## Full description

Most security teams have no visibility into what third-party apps are doing inside their Google Workspace. Every "Sign in with Google" creates an OAuth token with access to email, Drive, Calendar, or admin APIs — and those tokens accumulate silently.

SaaS OAuth Risk Scorer connects to your Google Workspace tenant via Sola MCP and scores every OAuth grant in real time using a four-part composite formula:

```
composite = permission_raw × (2 − vendor_trust/100) + exposure_points + context_modifiers
```

**App Inventory** — every OAuth app ranked by composite risk. One-click breakdown shows the exact math: which scopes drive the permission score, vendor tier (T1–T5), how many of your org users are exposed, and what's pushing the context score up. Unknown vendors and shadow IT apps automatically score higher — a typosquat app like "Notionn" with Gmail write access scores Critical even if it has few users.

**Typosquat detection** — the scoring engine flags apps that match known suspicious naming patterns (e.g. "Notionn", "Free PDF Converter Pro", "Email Tracker Free"). These score disproportionately high because an unknown vendor with sensitive scopes is a much bigger risk than a verified publisher with the same permissions.

**OAuth History** — unified view of all four grant states:
- `active_token` — persistent token currently in Google's token store
- `pending_sync` — token exists in Google but Sola hasn't snapshotted it yet
- `sign_in_only` — identity scopes only (xAI, OpenAI, Claude) — fully audited even without a persistent token
- `dwd` — Domain-Wide Delegation service accounts

**User Exposure** — per-user breakdown of every app authorization, with risk tier pulled from the composite score. Shows exactly which accounts authorized which apps and when.

**Ask AI / Search** — natural language queries backed by live Sola SQL. "Which accounts granted access to Calendly?" hits `googleworkspace_oauth_token` directly and returns exact emails. Multi-app queries ("Calendly and Notion") are supported. Falls back to Sola's `explore_data` for unstructured questions.

**Alerts** — apps scoring Critical (≥20) or High (≥14) trigger Slack webhook notifications with the full score breakdown: vendor tier, scope list, effective permission, exposure points, and recommended action (P0/P1). App-level suppression lets security teams silence known-good apps without losing the score.

**Vendor research layer** — beyond the automated score, a three-pillar research protocol (Google verification · vendor legitimacy · security/compliance) allows the security team to log due-diligence findings that directly adjust the composite score and reputation status.

Built on Next.js 15 with Sola MCP as the sole data backend. All data flows through Sola's `execute_sql` and `explore_data` tools — no direct API calls to Google.

## Data sources
- **Required:** Google Workspace
- **Additional connector:** Slack

## 60-second video script

"Your team connects to dozens of SaaS tools with Google sign-in. Every one of those is an OAuth token with access to email, Drive, Calendar — and nobody's watching them.

This dashboard scores every OAuth grant in your workspace using a four-part formula: permission scope risk, vendor trust, how many users are exposed, and context signals like typosquatting — where a bad actor registers an app called 'Notionn' with two N's to phish credentials.

The App Inventory ranks every app by composite risk with one-click score breakdowns. OAuth History captures everything — active tokens, sign-in-only events, pending syncs. User Exposure shows exactly which accounts authorized which apps. The AI search bar queries your live data — ask 'who granted access to Calendly' and get exact emails. Alerts fire to Slack automatically for critical and high-risk apps.

All powered by Sola MCP. No manual exports, no stale spreadsheets."

## Pre-submit checklist

- [ ] Dashboard builds cleanly (`npm run build` in `dashboard/`)
- [ ] Live demo recorded (≤1 min, ≤100 MB, sensitive data blurred)
- [ ] Featured image prepared (16:9, PNG/JPEG, ≤1 MB)
- [ ] Sola credentials NOT committed (check `.gitignore`)
- [ ] `SLACK_WEBHOOK_URL` NOT in repo
- [ ] Google Workspace selected as required data source
- [ ] Slack selected as additional connector
- [ ] Repo link added to submission form

## Deadline
June 22, 2026 — [boring.security](https://boring.security)
