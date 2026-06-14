# Sola Live Schema Reference

Verified against your workspace on 2026-06-14. Use these exact names when writing SQL manually.

## Google Workspace

| Our alias | Actual Sola column/table |
|-----------|--------------------------|
| Table | `googleworkspace_oauth_token` (**singular**, not `oauth_tokens`) |
| `app_name` | `display_text` |
| `user_email` | Join `googleworkspace_user` ON `u.id = t.user_key` → `primary_email` |
| `scope` / `scopes` | `scopes` (JSON array — use `CAST(scopes AS VARCHAR)` for LIKE) |
| `authorized_at` | `sola_snapshot` |

### Example — active token inventory

```sql
SELECT
  t.display_text AS app_name,
  t.client_id,
  u.primary_email AS user_email,
  t.scopes,
  t.sola_snapshot AS authorized_at
FROM googleworkspace_oauth_token t
LEFT JOIN googleworkspace_user u ON u.id = t.user_key
ORDER BY t.display_text
```

### Example — audit log (sign-in-only + persistent)

```sql
SELECT
  actor_email,
  time,
  CAST(events AS VARCHAR) AS ev
FROM googleworkspace_oauth_audit
WHERE actor_email IS NOT NULL
ORDER BY time DESC
LIMIT 100
```

The audit log contains **all** OAuth events including sign-in-only flows (identity scopes only — xAI, OpenAI, Claude, etc.) that never produce a persistent token in `googleworkspace_oauth_token`.

### App name extraction from audit log

The `events` column is a JSON string. App name sits at a fixed position inside it:

```sql
-- Offset +22 skips past: "app_name", "value": "
SUBSTRING(CAST(events AS VARCHAR),
  POSITION('"app_name", "value": "' IN CAST(events AS VARCHAR)) + 22,
  POSITION('"', CAST(events AS VARCHAR),
    POSITION('"app_name", "value": "' IN CAST(events AS VARCHAR)) + 22) -
  POSITION('"app_name", "value": "' IN CAST(events AS VARCHAR)) - 22
) AS app_name
```

## Org user count

```sql
SELECT COUNT(DISTINCT id) AS org_user_count
FROM googleworkspace_user
WHERE primary_email IS NOT NULL
```

Used as the denominator for exposure points: `min(8, (authorized_users / org_user_count) × 8)`.

## MCP response shape

Sola MCP returns rows as **arrays**, not objects. The dashboard normalizes via `audit-api.ts`:

```json
{ "columns": [{"name": "app_name"}, ...], "rows": [["Calendly", ...], ...] }
```

## Live apps (as of 2026-06-14)

| App | Platform | Users |
|-----|----------|-------|
| Calendly | Google Workspace | 1 |
| Notion | Google Workspace | 2 |
| Google Chrome | Google Workspace | 3 |
