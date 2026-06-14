# Sola AI Prompt — Wire Vendor Research Into Live App

**Paste this into your live SaaS OAuth Risk Scorer app** to add the agentic vendor research layer on top of composite scoring.

```
Add agentic vendor reputation research to the SaaS OAuth Risk Scorer app.

This is a REQUIRED part of composite scoring — not optional. Unknown vendors must be researched before alerts are trusted.

## 1. Create table: vendor_reputation_research
Columns: vendor_key, researched_trust (0-100), researched_tier (T1-T5), research_reasoning (text), sources_cited (text), researched_at (timestamp)

Precedence: researched_trust OVERRIDES vendor_reputation_lookup when app_name matches vendor_key.

## 2. Create table: approved_allowlist
Columns: app_pattern, platform, suppress_alerts (boolean), trust_override, approval_reason
Seed: sola-security-app on GitHub, suppress_alerts=true, trust_override=95

## 3. Update composite_oauth_risk_scores to:
- COALESCE(researched_trust, lookup_trust, 30) as vendor_trust
- reputation_status = REPUTATION_REVIEW_REQUIRED when vendor_trust <= 39 AND no research row exists
- reputation_status = RESEARCHED when research row exists
- alert_suppressed = true when app matches approved_allowlist
- alert_status = 'SUPPRESSED' if allowlisted, 'P0' if composite>=20, 'P1' if composite>=14, else 'OK'

## 4. Create query: vendor_research_queue
Apps where research_status = PENDING_RESEARCH (unknown vendor, no research row yet).
Show on Engineer canvas as "Vendor Research Queue" panel.

## 5. Add automated research workflow
When a new app appears OR vendor_research_queue has PENDING_RESEARCH rows:

For each app, research using this protocol:
1. Google Workspace Marketplace — listed? verified publisher?
2. GitHub Marketplace — listed? verified publisher?
3. Company identity — domain, founding, funding, public company?
4. G2 / TrustRadius / Product Hunt — review count and rating?
5. Security forums — Hacker News, Reddit r/netsec, CISA advisories — any incidents?
6. Typosquat check — name mimics Notion/Slack/Google?

Assign vendor_trust 0-100:
- T1 (90-100): Fortune 500 / major public SaaS
- T2 (70-89): Established SaaS, marketplace listed
- T3 (50-69): Legitimate niche product
- T4 (25-39): Unverified, limited presence
- T5 (0-24): Typosquat or incident history

INSERT result into vendor_reputation_research with reasoning and sources_cited.
Recalculate composite_oauth_risk_scores.

## 6. Update CISO canvas
Add KPI: "Pending Vendor Research" count from vendor_research_queue.
Add section: "Recently Researched Vendors" showing research_reasoning + sources.

## 7. Update Engineer canvas
Add "Vendor Research Queue" tab with PENDING_RESEARCH apps.
Add "Run Research" button per app that triggers the 6-step protocol.
Show research_reasoning and sources_cited in expandable row when RESEARCHED.

## 8. Update alert rules
- composite >= 14 AND alert_suppressed = false → Slack + Jira
- composite >= 14 AND alert_suppressed = true → log only, no Slack/Jira
- REPUTATION_REVIEW_REQUIRED AND no research row → create Jira task "Research vendor reputation" (lower priority than access risk)

Do not rebuild canvases from scratch — extend existing CISO and Engineer canvases.
```

## Research a single unknown app (manual)

```
Research vendor reputation for OAuth app "{{app_name}}" on {{platform}}.

Run the 6-step protocol (GW marketplace, GH marketplace, company identity, G2/TrustRadius, security forums, typosquat).

Insert result into vendor_reputation_research:
- vendor_key: normalized app name pattern
- researched_trust, researched_tier
- research_reasoning: 2-3 sentences with evidence
- sources_cited: list URLs/sources checked

Then show updated composite_oauth_risk_scores for this app — compare before/after research.
```

## Batch research all pending

```
Query vendor_research_queue WHERE research_status = 'PENDING_RESEARCH'.
Research each vendor using the 6-step protocol.
Update vendor_reputation_research for all.
Show before/after composite scores table.
```
