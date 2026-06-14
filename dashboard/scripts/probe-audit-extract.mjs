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
      for (const row of (j.rows ?? []).slice(0, 8)) {
        console.log("  row:", JSON.stringify(row));
      }
    } catch { console.log(`OK   ${label}:`, text.slice(0, 120)); }
  } else {
    console.log(`FAIL ${label}: ${text.slice(0, 150)}`);
  }
}

// Use column index — events is col 0, time is col 4, actor_email is col 5
await q("event_col_names", `SELECT events, time, actor_email, ip_address FROM googleworkspace_oauth_audit LIMIT 1`);

// Try to extract app_name from events JSON text using LIKE patterns
await q("non_sola_authorizations", `
SELECT
  actor_email,
  time,
  CASE
    WHEN CAST(events AS VARCHAR) LIKE '%"xai"%' THEN 'xAI'
    WHEN CAST(events AS VARCHAR) LIKE '%"openai"%' OR CAST(events AS VARCHAR) LIKE '%"Open AI"%' THEN 'OpenAI'
    WHEN CAST(events AS VARCHAR) LIKE '%"claude"%' OR CAST(events AS VARCHAR) LIKE '%"Anthropic"%' THEN 'Claude/Anthropic'
    WHEN CAST(events AS VARCHAR) LIKE '%"Google Cloud Shell"%' THEN 'Google Cloud Shell'
    WHEN CAST(events AS VARCHAR) LIKE '%"Calendly"%' THEN 'Calendly'
    WHEN CAST(events AS VARCHAR) LIKE '%"Notion"%' THEN 'Notion'
    ELSE 'Other'
  END AS inferred_app,
  CAST(events AS VARCHAR) AS events_text
FROM googleworkspace_oauth_audit
WHERE CAST(events AS VARCHAR) LIKE '%authorize%'
  AND actor_email IS NOT NULL
  AND CAST(events AS VARCHAR) NOT LIKE '%117307783761781461422%'
ORDER BY time DESC
LIMIT 20
`);

// Try to extract client_id / app_name from the nested JSON  
await q("all_authorize_raw", `
SELECT
  actor_email,
  time,
  CAST(events AS VARCHAR) AS events_raw
FROM googleworkspace_oauth_audit
WHERE CAST(events AS VARCHAR) LIKE '%authorize%'
  AND actor_email IS NOT NULL
ORDER BY time DESC
LIMIT 30
`);
