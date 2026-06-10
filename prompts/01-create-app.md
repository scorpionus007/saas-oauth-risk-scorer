# Sola AI Prompt — Create the App

Paste this into your Sola workspace home to generate the base app:

```
Build a third-party OAuth risk scoring and audit app for Google Workspace and GitHub.

The app should:
1. Inventory every OAuth app connected to Google Workspace (googleworkspace_oauth_tokens)
2. Inventory every GitHub App installation (github_organization_app_installation)
3. Score each app by permission risk using Google's scope classification (non-sensitive / sensitive / restricted)
4. Flag Critical, High, Medium, and Low risk tiers
5. Show cross-platform apps that exist on BOTH Google Workspace and GitHub
6. Include a search layer: find OAuth by user, by scope, and by platform
7. Provide remediation recommendations per app (revoke, restrict, downgrade)
8. Include a CISO executive dashboard and an engineer drilldown view
9. Alert when a Critical-tier app is detected or a new app is authorized

Name the app: SaaS OAuth Risk Scorer
```

After the app is created, import the SQL queries from the `queries/` folder in this repo, publishing each with the names listed in `queries/README.md`.
