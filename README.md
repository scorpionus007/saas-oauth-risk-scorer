# SaaS OAuth Risk Scorer

Third-party OAuth risk intelligence app for the [boring.security](https://boring.security) hackathon, built on [Sola Security](https://sola.security).

Sign in to your Sola workspace, connect Google Workspace and GitHub, and get a full OAuth audit — every app scored by real permission risk, with search, remediation, and real-time alerts.

## What it does

- **Risk scoring** — quantifies how dangerous each OAuth app is (not just inventory)
- **Cross-platform correlation** — flags vendors on both GW and GitHub
- **User exposure multiplier** — weights score by org coverage %
- **Remediation-first** — revoke / restrict / downgrade per app
- **CISO + engineer views** — executive dashboard + scope-by-scope drilldown
- **OAuth search** — find where OAuth happened: by user, scope, platform, timeline
- **Slack alerts** — instant notification on Critical-tier apps

## Project structure

```
saas-oauth-risk-scorer/
├── config/
│   ├── risk-matrix.json          # Scope/permission scoring rules
│   └── remediation-actions.json  # Per-tier remediation playbook
├── queries/                      # 10 Sola SQL queries (import in order)
├── prompts/                      # Sola AI prompts for app, canvases, alerts
├── docs/
│   ├── setup.md                  # Data source connection guide
│   ├── user-flow.md              # End-to-end product flow
│   └── submission.md             # Hackathon submission + video script
└── mcp/
    └── cursor-mcp-config.example.json
```

## Quick start

1. **Sign up** at [sola.security](https://sola.security)
2. **Connect** Google Workspace + GitHub (see [docs/setup.md](docs/setup.md))
3. **Create app** — paste prompt from [prompts/01-create-app.md](prompts/01-create-app.md)
4. **Import queries** — copy SQL from `queries/` in order ([queries/README.md](queries/README.md))
5. **Build canvases** — [prompts/02-ciso-canvas.md](prompts/02-ciso-canvas.md) + [prompts/03-engineer-canvas.md](prompts/03-engineer-canvas.md)
6. **Set alerts** — [prompts/04-alerts-and-workflow.md](prompts/04-alerts-and-workflow.md)
7. **Submit** — [docs/submission.md](docs/submission.md)

## Sola tables used

| Table | Platform | Data |
|-------|----------|------|
| `googleworkspace_oauth_tokens` | Google Workspace | OAuth apps, scopes, users, dates |
| `github_organization_app_installation` | GitHub | App installs, permissions, repo scope |

## Risk tiers

| Tier | Score | Example |
|------|-------|---------|
| Critical | ≥8 | Gmail full access, Admin SDK, secrets:write |
| High | 5–7 | Gmail modify, repo code write |
| Medium | 3–4 | Gmail read-only, repo code read |
| Low | 1–2 | Basic identity (openid/profile) |

Full matrix: [config/risk-matrix.json](config/risk-matrix.json)

## Hackathon

- **Submit:** [boring.security](https://boring.security)
- **Deadline:** June 22, 2026
- **Prize:** $20,000 top prize
