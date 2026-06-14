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
  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name: "execute_sql", arguments: { sql } },
  });
  const res = await fetch("https://api.sola.security/mcp", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body,
  });
  const raw = await res.text();
  const dataLine = raw.split("\n").find((l) => l.startsWith("data: "));
  const text = dataLine ? JSON.parse(dataLine.slice(6))?.result?.content?.[0]?.text ?? "" : raw;
  const ok = !text.startsWith("Error");
  console.log(`${ok ? "OK  " : "FAIL"} ${label}: ${text.slice(0, 220)}`);
}

const tests = [
  ["simple", "SELECT display_text, client_id FROM googleworkspace_oauth_token LIMIT 3"],
  ["cast_scopes", "SELECT CAST(scopes AS VARCHAR) AS s FROM googleworkspace_oauth_token LIMIT 1"],
  ["join_user", "SELECT t.display_text, u.primary_email FROM googleworkspace_oauth_token t LEFT JOIN googleworkspace_user u ON u.id = t.user_key LIMIT 3"],
  ["cte_basic", "WITH tokens AS (SELECT display_text AS app_name FROM googleworkspace_oauth_token) SELECT * FROM tokens LIMIT 3"],
  ["cte_cast", "WITH tokens AS (SELECT display_text AS app_name, CAST(scopes AS VARCHAR) AS scopes_text FROM googleworkspace_oauth_token) SELECT * FROM tokens LIMIT 3"],
  ["recent_gw", "SELECT display_text AS app_name, MIN(sola_snapshot) AS first_seen, MAX(sola_snapshot) AS last_seen FROM googleworkspace_oauth_token GROUP BY display_text LIMIT 5"],
  ["recent_min_scopes", "SELECT display_text, CAST(MIN(scopes) AS VARCHAR) AS scopes_sample FROM googleworkspace_oauth_token GROUP BY display_text LIMIT 3"],
  ["recent_union", `SELECT 'Google Workspace' AS platform, display_text AS app_name, MIN(sola_snapshot) AS first_seen, MAX(sola_snapshot) AS last_seen, COUNT(DISTINCT user_key) AS users_authorized, CAST(MIN(scopes) AS VARCHAR) AS scopes_sample FROM googleworkspace_oauth_token GROUP BY display_text UNION ALL SELECT 'GitHub' AS platform, app_slug AS app_name, created_at AS first_seen, created_at AS last_seen, NULL AS users_authorized, CAST(permissions AS VARCHAR) AS scopes_sample FROM github_organization_app_installation LIMIT 10`],
];

for (const [label, sql] of tests) await q(label, sql);
