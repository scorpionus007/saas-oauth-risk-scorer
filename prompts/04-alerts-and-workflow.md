# Sola AI Prompts — Alerts & Slack Workflow

## Alert 1: Critical OAuth App Detected

```
Create an alert on gw_oauth_risk_scores that fires immediately when risk_tier = 'Critical' or raw_score >= 8.

Alert name: High-Risk OAuth App Detected
Message: App {{app_name}} scored {{raw_score}} ({{risk_tier}}) — {{authorized_users}} users exposed. Action: {{recommended_action}}
```

## Alert 2: Critical GitHub App Detected

```
Create an alert on github_app_risk_scores that fires when risk_tier = 'Critical' or permissions contain secrets:write or workflows:write.

Alert name: Critical GitHub App Detected
Message: GitHub App {{app_name}} has Critical permissions. Scope: {{repository_selection}}. Action: {{recommended_action}}
```

## Alert 3: New SaaS App Authorized (Shadow IT)

```
Create an alert on recently_added_apps that fires when first_seen is within the last 24 hours.

Alert name: New SaaS App Authorized
Message: New {{platform}} app detected: {{app_name}}. Users: {{users_authorized}}. Scopes: {{scopes}}
```

## Slack Workflow

Prerequisite: Connect Slack at Integrations > Connectors > Slack.

```
Create a workflow triggered by the High-Risk OAuth App Detected alert.
Action: Send Slack message to #security-alerts with:
- App name and platform
- Risk score and tier
- Users exposed
- Top dangerous scopes
- Recommended action
- Link to the App Permission Drilldown canvas
```

Slack message template:

```
:rotating_light: *Critical OAuth App Detected*

*App:* {{app_name}}
*Platform:* Google Workspace
*Risk Score:* {{raw_score}} ({{risk_tier}})
*Users Exposed:* {{authorized_users}}
*Dangerous Scopes:* {{all_scopes}}
*Action Required:* {{recommended_action}}

View full audit in Sola → App Permission Drilldown
```
