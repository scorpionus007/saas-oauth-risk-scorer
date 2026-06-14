# Sola AI Prompt — Vendor Reputation Research (Unknown Apps)

Run this when `reputation_status = 'REPUTATION_REVIEW_REQUIRED'` or when onboarding new OAuth apps.

## Single vendor research

```
Research the OAuth application "{{app_name}}" (client_id: {{client_id}}, platform: {{platform}}):

1. Google Workspace Marketplace — is it listed? Verified publisher?
2. GitHub Marketplace — listed? Verified publisher badge?
3. Company behind the app — primary domain, founding year, funding, public company?
4. G2 / TrustRadius / Product Hunt — review count and rating?
5. Security posture — any incidents on Hacker News, Reddit r/netsec, CISA advisories?
6. Typosquat check — does the name mimic a known vendor (Notion, Slack, Google)?

Assign vendor_trust 0-100 using these tiers:
- T1 Enterprise (90-100): Fortune 500 / major public SaaS
- T2 Established (70-89): Well-known SaaS with marketplace listing
- T3 Known niche (50-69): Smaller but legitimate product
- T4 Unverified (25-39): No marketplace, limited web presence
- T5 Suspicious (0-24): Typosquat, excessive scopes, no company info

Add the result as a new row in vendor_reputation_lookup with vendor_key matching the app name pattern.
Document your reasoning in a note on the app record.
```

## Batch research (all unknown vendors)

```
Query composite_oauth_risk_scores WHERE vendor_trust <= 39 OR reputation_status = 'REPUTATION_REVIEW_REQUIRED'.

For each app, research vendor reputation using marketplace listings, G2, and security forums.
Update vendor_reputation_lookup with new trust scores.
Re-run composite_oauth_risk_scores to refresh tiers.
```

## Example: Notion vs unknown app

```
Compare risk for:
- Notion with drive + gmail.readonly scopes
- "MyProductivity Tool" (unknown) with same scopes

Show that Notion gets vendor_trust ~88 (effective_permission lower) while unknown gets trust 30 (+3 unknown modifier).
Explain why Notion composite < unknown composite despite same scopes.
```
