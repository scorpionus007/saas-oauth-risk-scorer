import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const dir = dirname(fileURLToPath(import.meta.url));
const env = readFileSync(join(dir, "../.env.local"), "utf8");
const id = env.match(/SOLA_CLIENT_ID=(.+)/)?.[1]?.trim();
const sec = env.match(/SOLA_CLIENT_SECRET=(.+)/)?.[1]?.trim();
const authRes = await fetch("https://auth.sola.security/oauth/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: sec }),
});
const { access_token: token } = await authRes.json();

async function q(label, sql) {
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "execute_sql", arguments: { sql } } });
  const res = await fetch("https://api.sola.security/mcp", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body,
  });
  const raw = await res.text();
  const dataLine = raw.split("\n").find((l) => l.startsWith("data: "));
  const text = dataLine ? JSON.parse(dataLine.slice(6))?.result?.content?.[0]?.text ?? "" : raw;
  const ok = !text.startsWith("Error");
  if (ok) {
    try {
      const j = JSON.parse(text);
      console.log(`OK   ${label}: ${j.row_count} rows, cols: ${j.columns?.map(c=>c.name).join(", ")}`);
      for (const row of (j.rows ?? []).slice(0, 10)) console.log("  ", JSON.stringify(row));
    } catch { console.log(`OK   ${label}:`, text.slice(0, 80)); }
  } else {
    console.log(`FAIL ${label}: ${text.slice(0, 200)}`);
  }
}

// Final unified query: extract app_name from events JSON using LIKE, deduplicate, classify
const UNIFIED_SQL = `
WITH audit_parsed AS (
  SELECT
    actor_email AS user_email,
    time AS event_time,
    CASE
      WHEN CAST(events AS VARCHAR) LIKE '%"app_name", "value": "Google Chrome%' THEN 'Google Chrome'
      WHEN CAST(events AS VARCHAR) LIKE '%"app_name", "value": "Calendly%' THEN 'Calendly'
      WHEN CAST(events AS VARCHAR) LIKE '%"app_name", "value": "Notion%' THEN 'Notion'
      WHEN CAST(events AS VARCHAR) LIKE '%"app_name", "value": "xAI%' THEN 'xAI'
      WHEN CAST(events AS VARCHAR) LIKE '%"app_name", "value": "OpenAI%' THEN 'OpenAI'
      WHEN CAST(events AS VARCHAR) LIKE '%"app_name", "value": "Claude%' THEN 'Claude'
      WHEN CAST(events AS VARCHAR) LIKE '%"app_name", "value": "Google Cloud Shell%' THEN 'Google Cloud Shell'
      WHEN CAST(events AS VARCHAR) LIKE '%117307783761781461422%' THEN 'Sola Security (DWD)'
      ELSE 'Unknown'
    END AS app_name,
    CASE
      WHEN CAST(events AS VARCHAR) LIKE '%"scope", "multiValue":%' THEN
        CAST(events AS VARCHAR)
      ELSE NULL
    END AS scopes_raw,
    CASE
      WHEN CAST(events AS VARCHAR) LIKE '%"client_type", "value": "NATIVE_DESKTOP%' THEN 'Desktop'
      WHEN CAST(events AS VARCHAR) LIKE '%"client_type", "value": "WEB%' THEN 'Web'
      ELSE 'Unknown'
    END AS client_type,
    CASE WHEN CAST(events AS VARCHAR) LIKE '%authorize%' THEN 'authorize' ELSE 'other' END AS event_type
  FROM googleworkspace_oauth_audit
  WHERE actor_email IS NOT NULL
    AND CAST(events AS VARCHAR) LIKE '%authorize%'
)
SELECT
  app_name,
  user_email,
  MIN(event_time) AS first_authorized,
  MAX(event_time) AS last_authorized,
  COUNT(*) AS auth_count,
  client_type,
  'Google Workspace Audit' AS source
FROM audit_parsed
WHERE app_name != 'Sola Security (DWD)'
GROUP BY app_name, user_email, client_type
ORDER BY last_authorized DESC
`;

await q("unified_oauth_history", UNIFIED_SQL);

// Also check if we can get scopes more cleanly
await q("scope_extract", `
SELECT
  actor_email,
  time,
  CASE
    WHEN CAST(events AS VARCHAR) LIKE '%userinfo.email%' AND CAST(events AS VARCHAR) LIKE '%userinfo.profile%' AND CAST(events AS VARCHAR) LIKE '%openid%' THEN 'identity (openid + email + profile)'
    WHEN CAST(events AS VARCHAR) LIKE '%calendar%' THEN 'calendar'
    WHEN CAST(events AS VARCHAR) LIKE '%OAuthLogin%' THEN 'OAuthLogin'
    WHEN CAST(events AS VARCHAR) LIKE '%admin.directory%' THEN 'admin.directory'
    WHEN CAST(events AS VARCHAR) LIKE '%admin.reports%' THEN 'admin.reports'
    ELSE 'other'
  END AS scope_group
FROM googleworkspace_oauth_audit
WHERE actor_email IS NOT NULL
  AND CAST(events AS VARCHAR) LIKE '%authorize%'
  AND CAST(events AS VARCHAR) NOT LIKE '%117307783761781461422%'
ORDER BY time DESC
LIMIT 20
`);
