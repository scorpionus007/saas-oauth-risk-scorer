/** Client-side API helpers for fetching audit data via Next.js routes */

import { VALIDATE_SOLA_SQL } from "./queries";

function authHeader(clientId: string, clientSecret: string): string {
  return `Bearer ${clientId}:${clientSecret}`;
}

export async function fetchSolaQuery<T = Record<string, unknown>>(
  clientId: string,
  clientSecret: string,
  sql: string
): Promise<{ rows: T[]; error?: string }> {
  const res = await fetch("/api/sola/query", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authHeader(clientId, clientSecret),
    },
    body: JSON.stringify({ sql }),
  });

  const json = await res.json();
  if (!res.ok) return { rows: [], error: json.error ?? `HTTP ${res.status}` };
  return json;
}

export async function fetchSolaExplore(
  clientId: string,
  clientSecret: string,
  question: string
): Promise<{ answer: string; error?: string }> {
  const res = await fetch("/api/sola/explore", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: authHeader(clientId, clientSecret),
    },
    body: JSON.stringify({ question }),
  });

  const json = await res.json();
  if (!res.ok) return { answer: "", error: json.error ?? `HTTP ${res.status}` };
  return json;
}

export async function validateSolaToken(
  clientId: string,
  clientSecret: string
): Promise<{ ok: boolean; error?: string; needsDataSources?: boolean }> {
  const { rows, error } = await fetchSolaQuery(clientId, clientSecret, VALIDATE_SOLA_SQL);

  if (!error) return { ok: true };

  if (error.includes("MISSING_TABLE") || error.includes("doesn't exist") || error.includes("Table not found")) {
    return { ok: false, error: "Google Workspace not synced yet. Connect GW in Sola and wait 10–15 min." };
  }

  if (error.includes("Sola auth failed") || error.includes("401")) {
    return { ok: false, error: "Invalid Client ID or Secret Key" };
  }

  return { ok: true, needsDataSources: rows.length === 0 };
}
