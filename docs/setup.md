# Setup Guide

> **Account reset / AI credits exhausted?** Use **[manual-setup.md](./manual-setup.md)** — no Sola AI required.

## Quick start (no AI, ~45 min)

1. Connect GW + GitHub in Sola (see Phase 1 in `manual-setup.md`)
2. Generate Personal Token (MCP Client ID + Secret)
3. Run dashboard: `cd dashboard && npm run dev` → http://localhost:6472
4. Paste credentials → live composite scoring works immediately
5. Optional: `SLACK_WEBHOOK_URL` in `.env.local` → Alerts page → Send to Slack ([slack-alerts.md](./slack-alerts.md))

## Full setup (Sola app + canvases)

Follow `docs/manual-setup.md` Path B + `docs/manual-canvas-build.md`

Tick progress: `docs/rebuild-checklist.md`

## Prerequisites

- Sola Security account — [sola.security](https://sola.security)
- Google Workspace with Super Admin access
- GCP project for domain-wide delegation
- GitHub organization with admin access

## Google Workspace (critical scope)

Domain-wide delegation **must** include:
- `admin.directory.user.security` — required for `googleworkspace_oauth_token` (singular — see [sola-schema.md](./sola-schema.md))

## GitHub

Install Sola GitHub App on your organization.

## Do NOT use Sola AI for

- Creating the app (use Apps → Create App manually)
- Fixing SQL (use Integrations → table preview)
- Building canvases (use Add Widget + published queries)

AI prompts in `prompts/` are **reference only** — pasting them into Sola home burns credits.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `googleworkspace_oauth_token` empty | Add `admin.directory.user.security` |
| Column name errors | Integrations → table → Preview columns |
| ARRAY_AGG fails | Use STRING_AGG in query |
| Dashboard demo mode only | Re-paste MCP Client ID |
| AI agent blocked | Use `manual-setup.md` exclusively |

## Related docs

- [manual-setup.md](./manual-setup.md) — full rebuild guide
- [manual-canvas-build.md](./manual-canvas-build.md) — canvas widgets
- [rebuild-checklist.md](./rebuild-checklist.md) — tick list
- [hybrid-setup.md](./hybrid-setup.md) — architecture + video script
