import { readFileSync } from "fs";
import { solaGetAccessToken } from "../src/lib/sola-auth.ts";

const env = readFileSync(".env.local", "utf8");
const id = env.match(/SOLA_CLIENT_ID=(.+)/)?.[1]?.trim();
const sec = env.match(/SOLA_CLIENT_SECRET=(.+)/)?.[1]?.trim();
const { token, error } = await solaGetAccessToken(id, sec);
if (error) {
  console.log("AUTH", error);
  process.exit(1);
}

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
  if (text.startsWith("Error")) {
    console.log("===", label, text.slice(0, 300));
    return null;
  }
  const j = JSON.parse(text);
  console.log("===", label, "rows:", j.row_count);
  if (j.rows?.length) console.log(JSON.stringify(j.rows, null, 2));
  return j;
}

await q(
  "gh_member_all",
  "SELECT login, email, name, role FROM github_organization_member"
);
await q(
  "gw_user_wagh",
  "SELECT primary_email FROM googleworkspace_user WHERE LOWER(primary_email) LIKE '%waghprerana%'"
);
await q(
  "gw_oauth_wagh",
  `SELECT t.display_text AS app, u.primary_email
   FROM googleworkspace_oauth_token t
   LEFT JOIN googleworkspace_user u ON u.id = t.user_key
   WHERE LOWER(u.primary_email) LIKE '%waghprerana%'`
);
await q(
  "gh_collab_all",
  "SELECT user_login, repository_full_name, permission FROM github_repository_collaborator LIMIT 10"
);
