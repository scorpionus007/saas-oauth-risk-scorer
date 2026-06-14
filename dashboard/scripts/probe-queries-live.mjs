import { readFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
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

const queries = await import(pathToFileURL(join(dir, "../src/lib/queries.ts")).href);

async function q(label, sql) {
  if (sql.includes("${")) {
    console.log(`FAIL ${label}: SQL still has unexpanded template literal!`);
    return;
  }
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
  console.log(`${ok ? "OK  " : "FAIL"} ${label}${ok ? "" : ": " + text.slice(0, 200)}`);
}

for (const name of [
  "GW_RISK_SCORER_SQL",
  "GH_RISK_SCORER_SQL",
  "GW_SCOPES_BY_APP_SQL",
  "USERS_BY_APP_SQL",
  "GH_USER_EXPOSURE_SQL",
  "GH_REPO_COLLABORATOR_SQL",
  "SCOPES_SEARCH_SQL",
  "RECENT_APPS_SQL",
  "GW_ORG_USER_COUNT_SQL",
  "GH_ORG_MEMBER_COUNT_SQL",
]) {
  await q(name, queries[name]);
}
