/** OAuth search — local matching + SQL + explore_data routing */

export type SolaVendor = "GOOGLEWORKSPACE";

const GW_APP_KEYWORDS = [
  "notion", "calendly", "chrome", "gmail", "drive", "calendar", "google workspace", "gw ",
];

export function inferVendors(query: string): SolaVendor[] {
  void query;
  return ["GOOGLEWORKSPACE"];
}

export function buildExploreQuestion(query: string): string {
  // Pass the question verbatim — Sola's explore_data selects vendors automatically.
  return query;
}

/** Extract app name hint from natural language, e.g. "access to notion" → notion */
export function extractAppHint(query: string): string | null {
  const q = query.toLowerCase();
  const patterns = [
    /(?:permissions?\s+to|access to|authorized|authorised|given access to|granted(?:\s+access)?\s+to|connected to|using)\s+([a-z0-9][a-z0-9 .-]{1,30})/i,
    /(?:access|authorized|authorised|given access to|granted|connected to|using)\s+([a-z0-9][a-z0-9 .-]{1,30})/i,
    /(?:app|vendor)\s+([a-z0-9][a-z0-9 .-]{1,30})/i,
    /\b(preranawagh|sola|notion|calendly|chrome|zapier|slack|figma|grammarly|hubspot|notionn|pdf converter|email tracker|productivity booster|oauth test|waghprerana|koalendar|cal\.com|openai|xai|claude)\b/i,
  ];
  for (const pat of patterns) {
    const m = q.match(pat);
    if (m?.[1]) {
      return m[1].trim().replace(/[?.!]+$/, "").split(/\s+and\s+|\s+or\s+/)[0].trim();
    }
    if (m?.[0] && pat.source.includes("\\b(")) return m[0].trim();
  }
  return null;
}

export function wantsUserEmails(query: string): boolean {
  const q = query.toLowerCase();
  return (
    q.includes("email") ||
    q.includes("user") ||
    q.includes("who") ||
    q.includes("which") ||
    q.includes("authorized") ||
    q.includes("authorised") ||
    q.includes("granted") ||
    q.includes("given access")
  );
}

export function buildGwUsersByAppSql(appHint: string): string {
  const safe = appHint.replace(/'/g, "''");
  return `
SELECT
  u.primary_email AS user_email,
  t.display_text AS app_name,
  t.scopes,
  t.sola_snapshot AS authorized_at
FROM googleworkspace_oauth_token t
LEFT JOIN googleworkspace_user u ON u.id = t.user_key
WHERE LOWER(t.display_text) LIKE '%${safe.toLowerCase()}%'
ORDER BY u.primary_email
`;
}

/** Build a SQL query that answers "which accounts granted X and Y" for multiple apps at once. */
export function buildGwMultiAppSql(appHints: string[]): string {
  const conditions = appHints
    .map((h) => `LOWER(t.display_text) LIKE '%${h.replace(/'/g, "''").toLowerCase()}%'`)
    .join(" OR ");
  return `
SELECT
  u.primary_email AS user_email,
  t.display_text AS app_name,
  t.scopes,
  t.sola_snapshot AS authorized_at
FROM googleworkspace_oauth_token t
LEFT JOIN googleworkspace_user u ON u.id = t.user_key
WHERE ${conditions}
ORDER BY t.display_text, u.primary_email
`;
}

/** Extract all app name hints from natural language (handles "X and Y" queries). */
export function extractAllAppHints(query: string): string[] {
  const q = query.toLowerCase();
  const multiMatch = q.match(
    /(?:permissions?\s+to|access to|authorized|given access to|granted(?:\s+access)?\s+to|connected to|using)\s+((?:[a-z0-9][a-z0-9 .-]{0,20})(?:\s+and\s+[a-z0-9][a-z0-9 .-]{0,20})*)/i
  );
  if (multiMatch?.[1]) {
    return multiMatch[1].split(/\s+and\s+/).map((s) => s.trim().replace(/[?.!]+$/, "")).filter(Boolean);
  }
  const single = extractAppHint(query);
  return single ? [single] : [];
}

export function formatSqlSearchAnswer(
  rows: Record<string, unknown>[],
  query: string
): string {
  if (rows.length === 0) return `No results found in Sola for: ${query}`;

  const lines = rows.map((r) => {
    const email = r.user_email ?? r.primary_email;
    const app = r.app_name;
    const label = email ? String(email) : "unknown";
    if (app && email) return `• ${label} — ${app}`;
    if (email) return `• ${label}`;
    return `• ${app}`;
  });

  return `${rows.length} result(s):\n${lines.join("\n")}`;
}

export function parseExploreAnswer(raw: string): string {
  try {
    const parsed = JSON.parse(raw) as { response?: string; structuredContent?: { response?: string } };
    return parsed.response ?? parsed.structuredContent?.response ?? raw;
  } catch {
    return raw;
  }
}

// Keep exported for unused-import safety — not needed but harmless
export { GW_APP_KEYWORDS };
