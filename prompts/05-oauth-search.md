# Sola AI Prompts — OAuth Search Layer

Use these natural-language queries in Sola AI chat or the app copilot for interactive search.

## Where did OAuth happen?

```
Show me every place OAuth authorization exists across Google Workspace and GitHub — all apps, all users, all scopes, grouped by platform
```

## By user

```
Which users have authorized more than 3 third-party apps?
```

```
Show me all apps authorized by user@company.com with their scopes and risk tier
```

```
List users who authorized Critical-tier OAuth apps
```

## By scope

```
Which apps have access to Gmail (mail.google.com scope)?
```

```
Show all apps with Admin SDK or directory write scopes
```

```
Find every app with Google Drive full access (not read-only)
```

## By platform

```
List all GitHub Apps with write permissions on secrets or workflows
```

```
Show GitHub Apps installed org-wide (repository_selection = all)
```

## Cross-platform

```
Which vendors are connected to both Google Workspace and GitHub?
```

```
Show cross-platform apps with Critical risk on Google Workspace
```

## Timeline

```
What OAuth apps were authorized in the last 7 days?
```

```
Show new GitHub App installations from the last 30 days
```

## Remediation

```
For every Critical-tier app, list the users who need to have access revoked
```

```
Generate a remediation report: app name, risk tier, users exposed, recommended action
```
