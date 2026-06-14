# Slack Alerts — Dashboard Integration

The Next.js dashboard can send **composite OAuth risk alerts** directly to Slack via Incoming Webhooks — no Sola workflow required for demos.

## Quick setup (5 minutes)

### 1. Create Incoming Webhook in Slack

1. Go to https://api.slack.com/apps → **Create New App** → From scratch
2. Name: `OAuth Risk Scorer` · Workspace: your team
3. **Incoming Webhooks** → toggle **On** → **Add New Webhook to Workspace**
4. Pick channel (e.g. `#security-alerts`) → **Allow**
5. Copy the webhook URL (`https://hooks.slack.com/services/...`)

### 2. Configure the dashboard

**Option A — Environment variable (recommended for local dev)**

```env
# dashboard/.env.local
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/T.../B.../xxx
```

**Option B — Alerts page UI**

1. Open http://localhost:6472/dashboard/alerts
2. Click **Configure webhook** → paste URL → **Save webhook**
3. Stored in `sessionStorage` for this browser session only

### 3. Send alerts

| Action | What it does |
|--------|----------------|
| **Test** | Sends a one-line test message |
| **Send N to Slack** | Batch all apps with composite ≥ 14 (not allowlisted) |
| **Slack** (per card) | Send a single app alert |

---

## What gets sent

Each message uses Slack Block Kit and includes:

- Risk tier (Critical / High) and app name + platform
- **Composite score** and permission-only raw score
- **Vendor trust** (0–100), tier, reputation status
- User exposure count (or org-wide for GitHub)
- Score breakdown: effective permission + exposure + context modifiers
- Recommended remediation action
- Scope preview (first 3 scopes)

**Thresholds** (from `dashboard/src/lib/slack-alerts.ts`):

| Level | Composite | Slack behavior |
|-------|-----------|----------------|
| P1 High | ≥ 14 | Standard alert |
| P0 Critical | ≥ 20 | Header uses `:rotating_light:` P0 wording |

Apps on `approved_allowlist` with `alert_suppressed` are excluded.

---

## API route

```
POST /api/slack/alert
Content-Type: application/json

{
  "alerts": [{ "app_name": "...", "composite_score": 26, ... }],
  "webhookUrl": "https://hooks.slack.com/..."  // optional if SLACK_WEBHOOK_URL set
}
```

Server validates webhook host is `hooks.slack.com` only.

---

## Sola alerts vs dashboard webhooks

| Approach | When to use |
|----------|-------------|
| **Dashboard webhook** | Hackathon demo, local dev, instant "Send to Slack" button |
| **Sola alert + Slack connector** | Production — fires automatically on new high-risk rows |

Both can coexist. See `prompts/04-alerts-and-workflow.md` for Sola-side alert definitions.

---

## Video demo tip

For your 60-second submission video:

1. Run audit so Calendly/Notion show Critical
2. Alerts page → **Send to Slack**
3. Cut to Slack channel showing the formatted message

This satisfies the "Slack alert fires live" beat in `docs/submission.md`.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "Slack webhook not configured" | Set `SLACK_WEBHOOK_URL` or paste on Alerts page |
| "Invalid Slack webhook URL" | Must start with `https://hooks.slack.com/` |
| Slack returns 404 | Webhook was revoked — create a new one |
| No alerts to send | Only apps with composite ≥ 14 and not allowlisted |
| Message missing fields | Run **Run OAuth Audit** first so composite data loads |
