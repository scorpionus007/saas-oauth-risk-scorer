# Sola AI Prompts — Alerts, Slack & Jira Workflow (v2 Composite Scoring)

Prerequisites:
1. Publish `vendor_reputation_lookup` (query 11) and `composite_oauth_risk_scores` (query 12)
2. **Dashboard Slack (recommended for demo):** set `SLACK_WEBHOOK_URL` — see `docs/slack-alerts.md`
3. Connect **Slack** at Integrations → Connectors → Slack (for automatic Sola alerts)
4. Connect **Jira** at Integrations → Connectors → Jira (or use Sola workflow HTTP action if native connector unavailable)

---

## Dashboard Slack (no Sola connector required)

The Next.js dashboard sends alerts via Incoming Webhook:

1. `dashboard/.env.local` → `SLACK_WEBHOOK_URL=https://hooks.slack.com/...`
2. Run audit → **Alerts** page → **Send N to Slack**
3. API: `POST /api/slack/alert` with composite score, vendor trust, exposure breakdown

Use this for hackathon demos and local dev. Sola alerts below are for production auto-fire.

---

## Alert 1: High/Critical Composite OAuth Risk (PRIMARY)

```
Create an alert on composite_oauth_risk_scores that fires immediately when:
- composite_score >= 14
OR risk_tier IN ('Critical', 'High')

Alert name: High-Risk OAuth App — Composite Score
Message:
:rotating_light: *{{risk_tier}} OAuth Risk Detected*

*App:* {{app_name}} ({{platform}})
*Composite Score:* {{composite_score}} (permission-only was {{permission_raw}})
*Vendor Trust:* {{vendor_trust}}/100 ({{vendor_tier}}) — {{reputation_status}}
*Users Exposed:* {{authorized_users}}
*Effective Permission:* {{effective_permission}} | Exposure: +{{exposure_points}} | Context: +{{context_modifiers}}
*Action:* {{recommended_action}}
```

---

## Alert 2: Unknown Vendor — Reputation Review Required

```
Create an alert on composite_oauth_risk_scores when reputation_status = 'REPUTATION_REVIEW_REQUIRED' AND composite_score >= 8.

Alert name: Unknown OAuth Vendor Detected
Message: App {{app_name}} has vendor_trust {{vendor_trust}}. Research vendor reputation and update vendor_reputation_lookup. Composite: {{composite_score}}.
```

---

## Alert 3: Critical GitHub App (permission fallback)

```
Create an alert on github_app_risk_scores when risk_tier = 'Critical' OR permissions contain secrets:write or workflows:write.

Alert name: Critical GitHub App Detected
Message: GitHub App {{app_name}} — {{repository_selection}} repos. Action: {{recommended_action}}
```

---

## Alert 4: New Shadow IT (last 24h)

```
Create an alert on recently_added_apps when first_seen is within the last 24 hours.

Alert name: New SaaS App Authorized
Message: New {{platform}} app: {{app_name}}. Users: {{users_authorized}}. Run composite_oauth_risk_scores to assess vendor reputation.
```

---

## Slack Workflow (triggered by Alert 1)

```
Create a workflow triggered by "High-Risk OAuth App — Composite Score".

Step 1 — Send Slack message to #security-alerts:

:rotating_light: *{{risk_tier}} OAuth Risk — Action Required*

*App:* {{app_name}} | *Platform:* {{platform}}
*Composite Score:* {{composite_score}} / 20+ = Critical
*Vendor Trust:* {{vendor_trust}}/100 ({{vendor_tier}})
*Users:* {{authorized_users}} | *Reputation:* {{reputation_status}}
*Scopes:* {{all_scopes}}
*Recommended:* {{recommended_action}}

View in Sola → SaaS OAuth Risk Scorer canvas

Step 2 — If composite_score >= 20, also @channel in #security-incidents
```

---

## Jira Workflow (triggered by Alert 1 when composite_score >= 14)

```
Create a workflow triggered by "High-Risk OAuth App — Composite Score" when composite_score >= 14.

Action: Create Jira issue in project SEC (or your security project):
- Issue type: Task (or Security Incident for score >= 20)
- Summary: [OAuth Risk {{risk_tier}}] {{app_name}} on {{platform}} — score {{composite_score}}
- Description:

h2. OAuth Composite Risk Assessment

|| Field || Value ||
| App | {{app_name}} |
| Platform | {{platform}} |
| Composite Score | {{composite_score}} |
| Permission-only Score | {{permission_raw}} |
| Vendor Trust | {{vendor_trust}}/100 ({{vendor_tier}}) |
| Users Exposed | {{authorized_users}} |
| Reputation Status | {{reputation_status}} |
| Effective Permission | {{effective_permission}} |
| Exposure Points | {{exposure_points}} |
| Context Modifiers | {{context_modifiers}} |
| Scopes | {{all_scopes}} |

h3. Required Actions
{{recommended_action}}

- [ ] Verify vendor legitimacy (marketplace, G2, security forums)
- [ ] Confirm business justification with app owner
- [ ] Revoke or downgrade scopes if unjustified
- [ ] Document in third-party risk register

- Priority: Highest if composite >= 20, else High
- Labels: oauth-risk, saas-audit, {{platform}}
```

### Jira fallback (if native connector not available)

```
Create a workflow that POSTs to Jira REST API when composite_score >= 14:
POST /rest/api/3/issue
Use stored Jira API token from Sola secrets.
```

---

## Combined P0 workflow (Critical only, score >= 20)

```
When composite_oauth_risk_scores has composite_score >= 20:
1. Send Slack to #security-incidents with @channel
2. Create Jira issue type "Security Incident" priority Highest
3. Add row to remediation tracker canvas
```
