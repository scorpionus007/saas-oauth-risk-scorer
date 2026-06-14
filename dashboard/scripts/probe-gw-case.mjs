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
  console.log(`${text.startsWith("Error") ? "FAIL" : "OK  "} ${label}`);
  if (text.startsWith("Error")) console.log("  ", text.slice(0, 200));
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

await q("scored_simple", `WITH ${GW_TOKENS_CTE}, scored AS (SELECT app_name, CASE WHEN scopes_text LIKE '%mail.google.com%' THEN 10 ELSE 1 END AS scope_score FROM tokens) SELECT * FROM scored LIMIT 3`);

await q("scored_readonly", `WITH ${GW_TOKENS_CTE}, scored AS (SELECT app_name, CASE WHEN scopes_text LIKE '%admin.directory.user%' AND scopes_text NOT LIKE '%readonly%' THEN 10 ELSE 1 END AS scope_score FROM tokens) SELECT * FROM scored LIMIT 3`);

await q("scored_drive", `WITH ${GW_TOKENS_CTE}, scored AS (SELECT app_name, CASE WHEN scopes_text LIKE '%auth/drive%' AND scopes_text NOT LIKE '%readonly%' AND scopes_text NOT LIKE '%file%' AND scopes_text NOT LIKE '%appdata%' THEN 10 ELSE 1 END AS scope_score FROM tokens) SELECT * FROM scored LIMIT 3`);

await q("app_scores", `WITH ${GW_TOKENS_CTE}, scored AS (SELECT app_name, client_id, user_email, CASE WHEN scopes_text LIKE '%mail.google.com%' THEN 10 ELSE 1 END AS scope_score FROM tokens), app_scores AS (SELECT app_name, client_id, COUNT(DISTINCT user_email) AS authorized_users, SUM(scope_score) AS raw_score FROM scored GROUP BY app_name, client_id) SELECT * FROM app_scores`);

await q("full_gw_short", readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const GW_RISK_SCORER_SQL = `([\s\S]*?)`;/)[1]);
