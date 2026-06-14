# Sola AI Prompt — Engineer Drilldown

```
Create a detailed security engineer view from composite_oauth_risk_scores, gw_oauth_risk_scores, github_app_risk_scores, and critical_apps_user_exposure.

Include these sections:
1. Full app inventory: composite_score, permission_raw, vendor_trust, effective_permission, exposure_points, context_modifiers, risk_tier
2. Vendor reputation column: vendor_tier, marketplace_listed, reputation_status — highlight unknown vendors
3. Scope breakdown for Critical/High GW apps: every scope with its risk classification
4. GitHub permission matrix: app name, permission, level (read/write), risk tier
5. User exposure table: which users authorized which Critical/High apps (from critical_apps_user_exposure)
6. Remediation column: recommended_action per app (P0/P1 includes Slack + Jira)
7. OAuth search panel: filter by user_email, scope category, platform, risk tier, vendor_tier

Name the canvas: App Permission Drilldown
```

Follow-up prompts:

```
Add a scope heatmap from oauth_by_scope showing scope_category vs users_with_scope
```

```
Add a per-user OAuth exposure view from oauth_by_user
```

```
Add a filter for platform = 'Google Workspace' OR 'GitHub'
```
