# Sola AI Prompt — CISO Executive Dashboard

```
Create a CISO executive dashboard from unified_oauth_audit and gw_oauth_risk_scores.

Include these sections:
1. Summary stats: total connected apps, count by risk tier (Critical / High / Medium / Low), total users exposed to Critical apps
2. Risk distribution chart: pie or bar showing app count per risk tier
3. Top 5 riskiest apps table: app name, platform, risk tier, exposure count, worst permission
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
