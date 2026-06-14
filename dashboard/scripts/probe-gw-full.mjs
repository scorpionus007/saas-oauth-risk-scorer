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
  if (text.startsWith("Error")) console.log("  ", text.slice(0, 220));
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

const SCORE_CASE = `
    CASE
      WHEN scopes_text LIKE '%mail.google.com%' THEN 10
      WHEN scopes_text LIKE '%admin.directory.user%' AND scopes_text NOT LIKE '%readonly%' THEN 10
      WHEN scopes_text LIKE '%admin.directory.group%' AND scopes_text NOT LIKE '%readonly%' THEN 10
      WHEN scopes_text LIKE '%admin%' THEN 10
      WHEN scopes_text LIKE '%auth/drive%' AND scopes_text NOT LIKE '%readonly%'
        AND scopes_text NOT LIKE '%file%' AND scopes_text NOT LIKE '%appdata%' THEN 10
      WHEN scopes_text LIKE '%gmail.modify%' THEN 7
      WHEN scopes_text LIKE '%gmail.compose%' THEN 7
      WHEN scopes_text LIKE '%calendar%' AND scopes_text NOT LIKE '%readonly%' THEN 7
      WHEN scopes_text LIKE '%contacts%' AND scopes_text NOT LIKE '%readonly%' THEN 7
      WHEN scopes_text LIKE '%drive.file%' THEN 7
      WHEN scopes_text LIKE '%gmail.readonly%' THEN 4
      WHEN scopes_text LIKE '%mail.readonly%' THEN 4
      WHEN scopes_text LIKE '%drive.readonly%' THEN 4
      WHEN scopes_text LIKE '%calendar.readonly%' THEN 4
      WHEN scopes_text LIKE '%spreadsheets%' THEN 4
      WHEN scopes_text LIKE '%contacts.readonly%' THEN 4
      ELSE 1
    END AS scope_score`;

await q("full_scored_cte", `WITH ${GW_TOKENS_CTE}, scored AS (SELECT app_name, client_id, user_email, authorized_at, ${SCORE_CASE} FROM tokens) SELECT * FROM scored LIMIT 5`);

await q("full_pipeline_no_strings", `WITH ${GW_TOKENS_CTE}, scored AS (SELECT app_name, client_id, user_email, authorized_at, ${SCORE_CASE} FROM tokens), app_scores AS (SELECT app_name, client_id, COUNT(DISTINCT user_email) AS authorized_users, SUM(scope_score) AS raw_score, MAX(authorized_at) AS last_authorized_at, MIN(authorized_at) AS first_authorized_at FROM scored GROUP BY app_name, client_id) SELECT app_name, raw_score, CASE WHEN raw_score >= 8 THEN 'Critical' WHEN raw_score >= 5 THEN 'High' WHEN raw_score >= 3 THEN 'Medium' ELSE 'Low' END AS risk_tier FROM app_scores`);

await q("with_emdash", `WITH ${GW_TOKENS_CTE}, scored AS (SELECT app_name, client_id, user_email, ${SCORE_CASE} FROM tokens), app_scores AS (SELECT app_name, client_id, SUM(scope_score) AS raw_score FROM scored GROUP BY app_name, client_id) SELECT app_name, CASE WHEN raw_score >= 8 THEN 'Revoke immediately - audit users' ELSE 'Monitor' END AS recommended_action FROM app_scores`);

await q("with_authorized_at_in_scored", `WITH ${GW_TOKENS_CTE}, scored AS (SELECT app_name, client_id, user_email, authorized_at, ${SCORE_CASE} FROM tokens), app_scores AS (SELECT app_name, client_id, COUNT(DISTINCT user_email) AS authorized_users, SUM(scope_score) AS raw_score, MAX(authorized_at) AS last_authorized_at, MIN(authorized_at) AS first_authorized_at FROM scored GROUP BY app_name, client_id) SELECT * FROM app_scores`);
