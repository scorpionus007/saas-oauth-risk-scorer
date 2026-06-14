# Manual Canvas Build — No Sola AI

Build both canvases using **Add Widget** in the Sola canvas editor. Data source = your **published queries** (not raw integration tables).

---

## Canvas 1: CISO Risk Overview

### Create
1. Open app **SaaS OAuth Risk Scorer**
2. **Canvases → New Canvas**
3. Name: `CISO Risk Overview`

### Row 1 — KPI cards (4 widgets)

Add **Stat / Number** widgets. Each uses `composite_oauth_risk_scores`:

| Widget label | Metric | Filter |
|--------------|--------|--------|
| Total Apps | Count rows | none |
| Critical | Count | `risk_tier = 'Critical'` |
| High | Count | `risk_tier = 'High'` |
| Pending Research | Count | `reputation_status = 'REPUTATION_REVIEW_REQUIRED'` |

If Sola only supports one query per stat: create a small helper query:

```sql
-- Publish as: ciso_summary_stats
SELECT
  COUNT(*) AS total_apps,
  COUNT(*) FILTER (WHERE risk_tier = 'Critical') AS critical_count,
  COUNT(*) FILTER (WHERE risk_tier = 'High') AS high_count,
  COUNT(*) FILTER (WHERE reputation_status = 'REPUTATION_REVIEW_REQUIRED') AS pending_research
FROM composite_oauth_risk_scores;
```

### Row 2 — Risk distribution chart

Add **Bar chart** or **Pie chart**:
- Source: `composite_oauth_risk_scores`
- X / Group by: `risk_tier`
- Y: count of apps
- Colors: Critical=red, High=orange, Medium=yellow, Low=gray

### Row 3 — Top riskiest apps table

Add **Table** widget:
- Source: `composite_oauth_risk_scores`
- Sort: `composite_score` DESC
- Columns to show:
  - `app_name`
  - `platform`
  - `composite_score`
  - `vendor_trust`
  - `vendor_tier`
  - `authorized_users`
  - `risk_tier`
  - `recommended_action`
- Limit: 10 rows

### Row 4 — Vendor trust heatmap (optional)

Add **Table** with conditional formatting if available:
- Same source, columns: `app_name`, `composite_score`, `vendor_trust`, `reputation_status`
- Color `composite_score` red if ≥20, orange if ≥14

### Filters (canvas level)

Add filters:
- `risk_tier` (multi-select)
- `platform` (Google Workspace / GitHub)

---

## Canvas 2: App Permission Drilldown

### Create
1. **Canvases → New Canvas**
2. Name: `App Permission Drilldown`

### Row 1 — Alert rules panel (text / markdown widget)

Add **Text** widget (static content):

```
Alert Rules (active)
• composite_score ≥ 14 → High/Critical (Slack + Jira when connected)
• composite_score ≥ 20 → P0 Critical
• alert_suppressed = true → no alert (approved allowlist)
• REPUTATION_REVIEW_REQUIRED → manual vendor research needed
```

### Row 2 — Full risk table

Add **Table** widget:
- Source: `composite_oauth_risk_scores`
- Sortable columns:
  - `app_name`
  - `platform`
  - `composite_score`
  - `permission_raw`
  - `vendor_trust`
  - `vendor_tier`
  - `effective_permission`
  - `exposure_points`
  - `context_modifiers`
  - `authorized_users`
  - `reputation_status`
  - `alert_status`
  - `recommended_action`

### Row 3 — User exposure (GW only)

Add **Table**:
- Source: `critical_apps_user_exposure` (publish query 10 first)
- Or: `oauth_by_user` (query 07)
- Columns: `user_email`, `app_name`, `scopes_granted`, `last_authorized`

### Row 4 — Vendor research queue

Add **Table**:
- Source: `vendor_research_queue` (query 13)
- Shows apps needing manual reputation research

### Filters

- `user_email` (text search if available)
- `risk_tier`
- `platform`
- `reputation_status`

---

## Helper query for CISO stats (optional)

Save as `queries/16-ciso-summary-stats.sql`:

```sql
-- Publish as: ciso_summary_stats
SELECT
  COUNT(*)::int AS total_apps,
  COUNT(*) FILTER (WHERE risk_tier = 'Critical')::int AS critical_count,
  COUNT(*) FILTER (WHERE risk_tier = 'High')::int AS high_count,
  COUNT(*) FILTER (WHERE risk_tier = 'Medium')::int AS medium_count,
  COUNT(*) FILTER (WHERE risk_tier = 'Low')::int AS low_count,
  COUNT(*) FILTER (WHERE reputation_status = 'REPUTATION_REVIEW_REQUIRED')::int AS pending_research,
  COUNT(*) FILTER (WHERE alert_status IN ('P0', 'P1'))::int AS active_alerts
FROM composite_oauth_risk_scores;
```

Use one **Table** widget with a single row for all KPIs if stat widgets are limited.

---

## Screenshot checklist for submission

1. CISO canvas — KPIs + risk chart visible
2. Engineer canvas — full table with composite columns
3. Sola Queries list — showing published query names
4. Dashboard localhost:6472 — overview with live data
5. Dashboard apps page — expanded row showing vendor trust breakdown
6. Slack connector connected (even if test alert not fired)
