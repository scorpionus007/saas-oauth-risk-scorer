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
      console.log(`OK   ${label}: ${j.row_count} rows, columns: ${j.columns?.map(c=>c.name).join(", ")}`);
      console.log("  sample:", JSON.stringify(j.rows?.[0]));
    } catch { console.log(`OK   ${label}:`, text.slice(0, 100)); }
  } else {
    console.log(`FAIL ${label}: ${text.slice(0,100)}`);
  }
}

// Get column names from audit table
await q("audit_columns", "SELECT * FROM googleworkspace_oauth_audit LIMIT 1");

// Understand the events column (JSON blob)
await q("authorize_events", `
  SELECT
    events,
    actor_email,
    event_time,
    ip_address,
    sola_snapshot
  FROM googleworkspace_oauth_audit
  WHERE CAST(events AS VARCHAR) LIKE '%authorize%'
    AND actor_email IS NOT NULL
    AND CAST(events AS VARCHAR) NOT LIKE '%117307783761781461422%'
  LIMIT 10
`);

// Count by event type
await q("event_types", `
  SELECT
    actor_email,
    CASE
      WHEN CAST(events AS VARCHAR) LIKE '%authorize%' THEN 'authorize'
      WHEN CAST(events AS VARCHAR) LIKE '%revoke%' THEN 'revoke'
      WHEN CAST(events AS VARCHAR) LIKE '%issue%' THEN 'issue'
      ELSE 'other'
    END AS event_type,
    COUNT(*) AS cnt
  FROM googleworkspace_oauth_audit
  WHERE actor_email IS NOT NULL
    AND CAST(events AS VARCHAR) NOT LIKE '%117307783761781461422%'
  GROUP BY actor_email, event_type
  ORDER BY actor_email, cnt DESC
`);
