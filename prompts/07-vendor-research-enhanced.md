# Enhanced Vendor Research — MCP Playbook

Use in **Cursor + Sola MCP** (not Sola workspace AI). Run when onboarding business-required apps or when `REPUTATION_REVIEW_REQUIRED`.

---

## Full research prompt (paste into Cursor)

```
Research OAuth vendor "{{app_name}}" (client_id: {{client_id}}, platform: {{platform}}) for business use approval.

Run the THREE-PILLAR framework and assign vendor_trust 0-100.

## Pillar 1 — Google Verification Status
1. Google Workspace Marketplace — listed? verified publisher badge?
2. Google OAuth App Verification — does consent screen show "unverified app" warning?
3. For sensitive scopes (Gmail, Drive, Admin): CASA Tier 2+ documented?

Pass signals: verified +12 trust | unverified -15 trust +4 composite modifier

## Pillar 2 — Vendor Legitimacy
1. Redirect/reply URL domain — does it match official vendor brand? (not typosquat, not random hosting)
2. Typosquat check — name mimic Notion/Slack/Google/Microsoft?
3. Privacy Policy — public URL, loads?
4. Terms of Service — public URL?
5. Company identity — legal entity, primary domain, WHOIS/Crunchbase

Fail signals: domain mismatch -25 trust +6 modifier | typosquat trust cap 18 | no privacy -8

## Pillar 3 — Security & Compliance
1. SOC 2 Type II on trust center?
2. ISO 27001 certified?
3. Spin.AI Risk Assessment or Whistic/SecurityScorecard entry?
4. Security incidents (HN, r/netsec, CISA) in last 24 months?

Pass signals: SOC2 +10 trust -3 modifier | ISO27001 +8 -2 modifier

## Output required
- researched_trust (0-100) and tier (T1-T5)
- google_verified: true/false
- domain_brand_match: true/false
- privacy_policy_url
- soc2_attested, iso27001_certified
- reputation_status: RESEARCHED_APPROVED | RESEARCHED_CONDITIONAL | RESEARCHED_REJECTED | REPUTATION_REVIEW_REQUIRED
- research_reasoning (2-4 sentences with evidence)
- sources_cited (URLs checked)
- modifier_breakdown for composite score

Compare before/after composite score. If business-critical AND approved, note allowlist eligibility.

Use Sola MCP execute_sql on googleworkspace_oauth_token for this app's scopes and users.
```

---

## Quick checks by vendor type

### Business-required safe apps (Notion, Calendly, Salesforce)
Expect: Google verified, notion.so domain, SOC2, trust 85-95

### Typosquat demo (Notionn)
Expect: unverified, localhost/wrong domain, no SOC2, trust ~18, RESEARCHED_REJECTED

### Unknown shadow IT
Run full pillar 1-3 before allowing composite score to drive alerts

---

## Reference

- Checklist: `config/vendor-research-checklist.json`
- Protocol: `config/vendor-research-protocol.json`
- Scoring: `docs/scoring-algorithm.md`
