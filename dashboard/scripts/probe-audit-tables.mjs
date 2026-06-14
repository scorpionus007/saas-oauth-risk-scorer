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
  console.log(`${ok ? "OK  " : "FAIL"} ${label}`);
  if (ok) {
    try { const j = JSON.parse(text); console.log("  ", JSON.stringify(j.rows?.slice(0, 5))); } catch {}
  } else {
    console.log("  ", text.slice(0, 200));
  }
}

// Discover googleworkspace audit / activity tables
const candidates = [
  "googleworkspace_oauth_audit",
  "googleworkspace_audit_log",
  "googleworkspace_token_activity",
  "googleworkspace_activity",
  "googleworkspace_admin_activity",
  "googleworkspace_login_activity",
  "googleworkspace_oauth_grant",
  "googleworkspace_oauth_activity",
];

for (const t of candidates) {
  await q(t, `SELECT * FROM ${t} LIMIT 3`);
}

// Also list all googleworkspace tables via information_schema
await q("list_gw_tables", `SELECT table_name FROM information_schema.tables WHERE table_name LIKE 'googleworkspace%' ORDER BY table_name`);
