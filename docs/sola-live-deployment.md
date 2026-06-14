# Sola Live Deployment — Current State

Your **SaaS OAuth Risk Scorer** app is live in Sola with v2 composite scoring.

## What's running

| Component | Status |
|-----------|--------|
| Data layer | 24 queries |
| CISO Executive Dashboard | Live |
| Engineer Drilldown | Live |
| Composite scoring engine | Live |
| Alert trigger logic (≥14, ≥20, shadow IT) | Active |
| **Dashboard Slack webhooks** | **Live** — `POST /api/slack/alert`, Alerts page |
| Sola Slack connector (auto-fire) | Optional — connect in Integrations |
| Jira ticket creation | Optional — connect integration |
| **Vendor research agent** | **Add via `prompts/06-sola-vendor-research-agent.md`** |

## Live apps scored

| App | Platform | Vendor Trust | Composite | Tier |
|-----|----------|--------------|-----------|------|
| Calendly | GWS | 80 (T2) | ~26 | Critical |
| Notion | GWS | 80 (T2) | ~34 | Critical |
| Chrome | GWS | 98 (T1) | ~9 | Medium |
| sola-security-app | GitHub | 95 (T1 override) | ~36 | Critical* |

\* sola-security-app scores Critical due to org-wide GitHub permissions — expected for a security platform. Add to `approved_allowlist` to suppress alerts while keeping the score visible.

## Scoring pipeline (full)

```
OAuth tokens / GitHub installs
        ↓
permission_raw (sensitivity matrix: 10/7/4/1 per scope)
        ↓
vendor_trust ← vendor_reputation_lookup (curated)
            ← vendor_reputation_research (agentic, overrides lookup)
            ← dashboard vendor-research.ts (known profiles)
            ← default 30 if unknown
        ↓
effective_permission = permission_raw × (2.0 - vendor_trust/100)
        ↓
+ exposure_points (users / org_users × 8, cap 8)
+ context_modifiers (unknown +3, no marketplace +2, org-wide +2, cross-platform +2)
        ↓
composite_score → tier → alerts (unless approved_allowlist)
        ↓
Dashboard Alerts page → Slack Incoming Webhook
```

## Vendor research (the differentiator)

Unknown apps get `REPUTATION_REVIEW_REQUIRED` until researched:

1. **Curated safe list** covers ~50 known SaaS vendors (Notion, Calendly, Zapier, etc.)
2. **Agentic research** runs 6-step protocol for unknowns: marketplaces → G2 → security forums → typosquat
3. **Research overrides** stored in `vendor_reputation_research` — takes precedence over curated list
4. **Allowlist** for org-approved tools (sola-security-app) — score visible, alerts suppressed

## Next steps (in order)

1. **Configure Slack** — [docs/slack-alerts.md](slack-alerts.md) → test from Alerts page
2. **Paste `prompts/06-sola-vendor-research-agent.md`** — wires research into live Sola app
3. **Optional: Sola Slack + Jira connectors** — Integrations → Connectors
4. **Paste `prompts/04-alerts-and-workflow.md`** — Sola-side automatic delivery
5. **Allowlist sola-security-app** — already in `15-approved-allowlist.sql`
6. **Optional: tune Calendly/Notion trust to 88-90** if team has vetted them

## Hackathon narrative

> "We don't just score OAuth permissions — we research who you're granting access to. An unknown app with read-only scopes scores higher than Notion with Drive access. When we find a high composite score, the dashboard sends a formatted Slack alert with vendor trust, exposure, and remediation — or Sola workflows fire automatically in production."
