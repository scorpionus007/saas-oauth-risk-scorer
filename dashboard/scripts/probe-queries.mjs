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
  body: new URLSearchParams({
    grant_type: "client_credentials",
    client_id: id,
    client_secret: sec,
  }),
});
const { access_token: token, error: authErr } = await authRes.json();
if (!token) {
  console.error("AUTH FAIL", authErr);
  process.exit(1);
}

const queries = {
  GW_RISK_SCORER: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const GW_RISK_SCORER_SQL = `([\s\S]*?)`;/)[1],
  GH_RISK_SCORER: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const GH_RISK_SCORER_SQL = `([\s\S]*?)`;/)[1],
  GW_SCOPES: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const GW_SCOPES_BY_APP_SQL = `([\s\S]*?)`;/)[1],
  USERS: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const USERS_BY_APP_SQL = `([\s\S]*?)`;/)[1],
  GH_USER: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const GH_USER_EXPOSURE_SQL = `([\s\S]*?)`;/)[1],
  GH_COLLAB: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const GH_REPO_COLLABORATOR_SQL = `([\s\S]*?)`;/)[1],
  SCOPES_SEARCH: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const SCOPES_SEARCH_SQL = `([\s\S]*?)`;/)[1],
  RECENT: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const RECENT_APPS_SQL = `([\s\S]*?)`;/)[1],
  GW_ORG_COUNT: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const GW_ORG_USER_COUNT_SQL = `([\s\S]*?)`;/)[1],
  GH_ORG_COUNT: readFileSync(join(dir, "../src/lib/queries.ts"), "utf8").match(/export const GH_ORG_MEMBER_COUNT_SQL = `([\s\S]*?)`;/)[1],
};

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
  const parsed = dataLine ? JSON.parse(dataLine.slice(6)) : {};
  const text = parsed?.result?.content?.[0]?.text ?? "";
  const isErr = parsed?.result?.isError || text.startsWith("Error");
  if (isErr) {
    console.log(`FAIL ${label}:`, text.slice(0, 400));
    return false;
  }
  try {
    const j = JSON.parse(text);
    console.log(`OK   ${label}: ${j.row_count ?? j.rows?.length ?? "?"} rows`);
  } catch {
    console.log(`OK   ${label}:`, text.slice(0, 80));
  }
  return true;
}

for (const [label, sql] of Object.entries(queries)) {
  await q(label, sql);
}
