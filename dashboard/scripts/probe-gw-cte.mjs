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
  console.log(`${text.startsWith("Error") ? "FAIL" : "OK  "} ${label}: ${text.slice(0, 180)}`);
}

const GW_TOKENS_CTE = `
tokens AS (
  SELECT
    t.display_text AS app_name,
    t.client_id,
    u.primary_email AS user_email,
    CAST(t.scopes AS VARCHAR) AS scopes_text,
    t.scopes,
    t.sola_snapshot AS authorized_at
  FROM googleworkspace_oauth_token t
  LEFT JOIN googleworkspace_user u ON u.id = t.user_key
)`;

await q("full_cte", `WITH ${GW_TOKENS_CTE} SELECT * FROM tokens LIMIT 3`);
await q("no_raw_scopes", `WITH tokens AS (SELECT t.display_text AS app_name, t.client_id, u.primary_email AS user_email, CAST(t.scopes AS VARCHAR) AS scopes_text, t.sola_snapshot AS authorized_at FROM googleworkspace_oauth_token t LEFT JOIN googleworkspace_user u ON u.id = t.user_key) SELECT * FROM tokens LIMIT 3`);
await q("like_mail", `WITH ${GW_TOKENS_CTE} SELECT app_name, CASE WHEN scopes_text LIKE '%mail.google.com%' THEN 10 ELSE 1 END AS score FROM tokens LIMIT 3`);
await q("group_by_scopes", `WITH ${GW_TOKENS_CTE} SELECT app_name, client_id, scopes FROM tokens GROUP BY app_name, client_id, scopes LIMIT 3`);
