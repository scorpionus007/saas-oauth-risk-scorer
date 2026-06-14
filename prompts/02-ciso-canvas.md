# Sola AI Prompt — CISO Executive Dashboard

```
Create a CISO executive dashboard from composite_oauth_risk_scores (v2 composite algorithm).

Include these sections:
1. Summary stats: total apps, count by composite risk tier, users exposed to Critical/High, count of unknown vendors (reputation_status = REPUTATION_REVIEW_REQUIRED)
2. Risk distribution chart: app count per composite risk tier
3. Top 5 riskiest apps: app name, platform, composite_score, vendor_trust, vendor_tier, users exposed
4. Cross-platform exposure table from cross_platform_apps
5. New apps this month from recently_added_apps
6. Platform split: how many apps on Google Workspace vs GitHub

No SQL visible. Executive-friendly language only.
Name the canvas: CISO Risk Overview
```

Follow-up prompts if sections are missing:

```
Add a summary stat card showing total users exposed to Critical-tier apps
```

```
Add a table of cross-platform apps from cross_platform_apps with combined_risk_flag
```

```
Add a timeline of recently added apps from recently_added_apps
```
