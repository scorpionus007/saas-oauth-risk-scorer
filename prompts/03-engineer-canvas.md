# Sola AI Prompt — Engineer Drilldown

```
Create a detailed security engineer view from unified_oauth_audit, gw_oauth_risk_scores, github_app_risk_scores, and critical_apps_user_exposure.

Include these sections:
1. Full app inventory table: sortable by risk_tier, risk_score, platform, exposure_count
2. Scope breakdown for Critical/High GW apps: every scope with its risk classification
3. GitHub permission matrix: app name, permission, level (read/write), risk tier
4. User exposure table: which users authorized which Critical/High apps (from critical_apps_user_exposure)
5. Remediation column: recommended_action per app
6. OAuth search panel: filter by user_email, scope category, platform, risk tier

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
