# Composite OAuth Risk Scoring Algorithm (v2)

## Problem with permission-only scoring

Scoring only by OAuth scope type treats **Notion with Drive access** the same as **an unknown app with Drive access**. In practice, vendor trust dramatically changes real risk.

## Design principles

1. **Permission blast radius** — what the token *can* do (Google scope classification + GitHub permission levels)
2. **Vendor reputation** — who the token was granted *to* (enterprise SaaS vs unknown shadow IT)
3. **Organizational exposure** — how many of *your* users authorized it
4. **Context signals** — marketplace verification, cross-platform presence, recency

Reputation is encoded from:
- Google Workspace Marketplace / GitHub Marketplace presence
- Established vendor lists (Fortune 500 SaaS, G2/TrustRadius category leaders)
- Security community guidance (CISA SaaS guidance, known SSPM vendor catalogs)
- Default penalty for **unmatched / unknown** vendors

---

## Formula

```
composite_score = round(
    effective_permission
  + exposure_points
  + context_modifiers
)

effective_permission = permission_raw × vendor_risk_multiplier

vendor_risk_multiplier = 2.0 - (vendor_trust / 100)

permission_raw     = sum(per-scope points)        # 1–10 per scope, see risk-matrix.json
vendor_trust       = 0–100                        # higher = MORE trusted = LOWER risk
exposure_points    = min(8, (authorized_users / org_users) × 8)
context_modifiers  = sum of situational points    # see below
```

### Why this works

| App | permission_raw | vendor_trust | multiplier | effective_permission |
|-----|----------------|--------------|------------|-------------------|
| Notion | 12 | 88 | 1.12 | **13.4** |
| Unknown app | 8 | 25 | 1.75 | **14.0** |
| Unknown app | 12 | 25 | 1.75 | **21.0** |
| Zapier | 14 | 72 | 1.28 | **17.9** |

Same scopes → unknown vendor scores **higher** than Notion.  
Broad scopes on a trusted vendor can still land in **High/Critical**.

### Context modifiers

| Signal | Points | Rationale |
|--------|--------|-----------|
| Vendor unmatched (unknown) | +3 | Shadow IT default |
| Not in official marketplace | +2 | Unverified publisher |
| Cross-platform (GW + GitHub) | +2 | Double blast radius |
| GitHub org-wide install | +2 | All repos exposed |
| Authorized in last 7 days + trust < 50 | +3 | New shadow IT |
| Marketplace verified + trust ≥ 80 | −2 | Verified publisher |

### Risk tiers (composite)

| Tier | Score | Action |
|------|-------|--------|
| **Critical** | ≥ 20 | Revoke + Slack + Jira immediately |
| **High** | ≥ 14 | Review within 24h + Jira ticket |
| **Medium** | ≥ 8 | Quarterly review |
| **Low** | < 8 | Monitor |

### Alert thresholds

- **Slack + Jira fire when:** `composite_score >= 14` OR `risk_tier IN ('Critical', 'High')`
- **Immediate P0:** `composite_score >= 20`

---

## Vendor trust tiers

| Tier | Trust score | Examples |
|------|-------------|----------|
| **T1 Enterprise** | 90–100 | Microsoft, Google, Salesforce, Okta, Atlassian, Adobe, ServiceNow |
| **T2 Established** | 70–89 | Notion, Slack, Zoom, HubSpot, Zendesk, DocuSign, Calendly, Grammarly, Figma, Zapier |
| **T3 Known niche** | 50–69 | Loom, Canva, Typeform, Linear, Airtable, Miro |
| **T4 Unverified** | 25–39 | No match in reputation DB |
| **T5 Suspicious** | 0–24 | Typosquat patterns, `.xyz` dev domains, "OAuth test", excessive scopes |

Full vendor list: `config/vendor-reputation.json`

---

## Vendor research pipeline (agentic — core differentiator)

Scoring uses **three layers** for vendor trust (highest precedence wins):

| Layer | Source | When used |
|-------|--------|-----------|
| 1 | `vendor_reputation_research` | Agent researched unknown app (marketplaces, G2, forums) |
| 2 | `vendor_reputation_lookup` | Curated safe list (~50 known SaaS vendors) |
| 3 | Default | `vendor_trust = 30` + `REPUTATION_REVIEW_REQUIRED` |

### Three-pillar research framework (v2)

Before finalizing `vendor_trust` and composite alerts for **business-required apps**, run the enhanced protocol:

| Pillar | What to check | Trust impact |
|--------|---------------|--------------|
| **1 — Google Verification** | Marketplace listing, Google App Verification (unverified consent warning), CASA Tier 2+ for sensitive scopes | +12 verified / -15 unverified (+4 modifier) |
| **2 — Vendor Legitimacy** | Redirect/reply URL domain vs brand, Privacy Policy, Terms of Service, typosquat detection | +10 domain match / -25 mismatch (+6 modifier); typosquat caps trust at 18 |
| **3 — Security & Compliance** | SOC 2 Type II, ISO 27001, Spin.AI / Whistic risk assessment, recent incidents | SOC2 +10 (-3 modifier), ISO27001 +8 (-2 modifier) |

Full checklist: `config/vendor-research-checklist.json`  
MCP playbook (Cursor): `prompts/07-vendor-research-enhanced.md`  
Protocol: `config/vendor-research-protocol.json`

### Research trigger

- `vendor_trust <= 39` OR no match in lookup AND no research row
- New app in `recently_added_apps` within 24h
- `research_status = PENDING_RESEARCH` in dashboard / `vendor_research_queue`

### Post-research

Results → `vendor_reputation_research` with `research_reasoning` + `sources_cited` + pillar findings → composite recalculates with research modifiers from `scoring-algorithm.json`.

### Approved allowlist

Org-vetted apps (`approved_allowlist`) e.g. `sola-security-app`:
- Score still calculated and visible
- `alert_suppressed = true` — no Slack/Jira for expected high-permission security tools

Wire into live Sola app: **`prompts/06-sola-vendor-research-agent.md`**

---

## Data flow

```
googleworkspace_oauth_tokens ──┐
                               ├──► permission_raw
github_organization_app_installation ──┘
                                        │
config/vendor-reputation.json ──────────├──► vendor_trust
                                        │
org user count ─────────────────────────├──► exposure_points
                                        │
context signals ────────────────────────├──► modifiers
                                        ▼
                              composite_oauth_risk_scores
                                        │
                    ┌───────────────────┼───────────────────┐
                    ▼                   ▼                   ▼
              Sola canvases      Dashboard MCP      Slack + Jira
```
