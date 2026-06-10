# Hackathon Submission

**Event:** [boring.security](https://boring.security) by Sola Security
**Deadline:** June 22, 2026
**Voting closes:** June 30, 2026
**Prize pool:** $35,000 (top prize $20,000)

## Submission details

**Title:** SaaS OAuth Risk Scorer — Score every connected app by real permission risk

**Tagline:** Find the apps that can delete your Drive, read your Gmail, and push to your repos — before attackers find them first.

**Description:**

Every organization has 50+ OAuth apps silently authorized by employees. Most security teams have no idea which ones are dangerous. SSPM tools that solve this cost $80k+/year.

This app queries `googleworkspace_oauth_tokens` and `github_organization_app_installation` in Sola, scores each app using Google's own scope risk classification (non-sensitive / sensitive / restricted), and surfaces a ranked risk dashboard in minutes.

Critical apps get immediate Slack alerts. The CISO gets a one-page risk overview. The security engineer gets per-scope evidence, per-user exposure, and remediation actions. A search layer answers "where did OAuth happen?" across the entire org.

**Tags:** Google Workspace, GitHub, Third-Party Risk, OAuth, SSPM

## 60-second video script

| Time | Content |
|------|---------|
| 0–5s | Hook: "Your org has dozens of apps silently connected to Gmail and GitHub. Do you know which ones can delete your files?" |
| 5–15s | Show unified_oauth_audit sorted by Critical |
| 15–25s | Click a Critical app — show Gmail scope + user count |
| 25–35s | CISO canvas — risk distribution + top 5 |
| 35–45s | OAuth search: "show me all Gmail access" |
| 45–55s | Slack alert fires live |
| 55–60s | "Built in one afternoon with Sola. boring.security." |

## Vote campaign

1. LinkedIn — tag @SolaSecurity, "free SSPM in 5 hours"
2. Twitter/X — CISO canvas screenshot
3. Reddit r/netsec — share SQL queries
4. Hacker News Show HN
5. Dev.to walkthrough post
6. Security Slack communities
