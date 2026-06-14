import {
  credentialsFromEnv,
  parseSolaCredentials,
  solaGetAccessToken,
} from "./sola-auth";
import { normalizeSolaRows } from "./sola-parse";
import { buildExploreQuestion, parseExploreAnswer } from "./search-engine";

const SOLA_MCP_URL = "https://api.sola.security/mcp";

interface McpRequest {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params: Record<string, unknown>;
}

let requestId = 1;

function parseMcpSseResponse(raw: string): unknown {
  // MCP returns SSE: event: message\ndata: {...}\r\n\r\n
  const dataLines = raw
    .split("\n")
    .filter((line) => line.startsWith("data: "))
    .map((line) => line.slice("data: ".length).trim());

  if (dataLines.length === 0) {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  const last = dataLines[dataLines.length - 1];
  return JSON.parse(last);
}

async function resolveAccessToken(authHeader: string | null): Promise<{ token: string; error?: string }> {
  const fromHeader = parseSolaCredentials(authHeader);
  const fromEnv = credentialsFromEnv();

  const clientId = fromHeader.clientId ?? fromEnv.clientId;
  const clientSecret = fromHeader.clientSecret ?? fromEnv.clientSecret;

  if (!clientId || !clientSecret) {
    return {
      token: "",
      error: "Missing Sola credentials. Provide Client ID + Secret Key, or set SOLA_CLIENT_ID and SOLA_CLIENT_SECRET in .env.local",
    };
  }

  return solaGetAccessToken(clientId, clientSecret);
}

async function solaMcpCall(
  authHeader: string | null,
  toolName: string,
  args: Record<string, unknown>
): Promise<{ text: string; error?: string }> {
  const { token, error: authError } = await resolveAccessToken(authHeader);
  if (authError || !token) return { text: "", error: authError ?? "Auth failed" };

  const body: McpRequest = {
    jsonrpc: "2.0",
    id: requestId++,
    method: "tools/call",
    params: { name: toolName, arguments: args },
  };

  try {
    const res = await fetch(SOLA_MCP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const raw = await res.text();

    if (!res.ok) {
      return { text: "", error: `Sola MCP HTTP ${res.status}: ${raw}` };
    }

    const json = parseMcpSseResponse(raw) as {
      error?: { message?: string };
      result?: { content?: { type: string; text?: string }[]; isError?: boolean };
    };

    if (json?.error) {
      return { text: "", error: json.error.message ?? "Sola MCP error" };
    }

    const content = json?.result?.content ?? [];
    const text = content.find((c) => c.type === "text")?.text ?? "";

    if (json?.result?.isError || text.startsWith("Error calling tool")) {
      return { text: "", error: text || "Sola MCP tool error" };
    }

    if (!text) return { text: "", error: "Empty response from Sola MCP" };
    return { text };
  } catch (e) {
    return { text: "", error: e instanceof Error ? e.message : "Sola MCP request failed" };
  }
}

export async function solaExecuteSql<T = Record<string, unknown>>(
  authHeader: string | null,
  sql: string
): Promise<{ rows: T[]; error?: string }> {
  const { text, error } = await solaMcpCall(authHeader, "execute_sql", { sql });
  if (error) return { rows: [], error };

  try {
    const parsed = JSON.parse(text);
    const rows = normalizeSolaRows(parsed);
    if (rows.length > 0) return { rows: rows as T[] };
    if (Array.isArray(parsed)) return { rows: parsed };
    return { rows: [], error: parsed?.row_count === 0 ? undefined : "Unexpected Sola MCP response shape" };
  } catch {
    return { rows: [], error: `Could not parse SQL result: ${text.slice(0, 200)}` };
  }
}

export async function solaExploreData(
  authHeader: string | null,
  question: string
): Promise<{ answer: string; error?: string }> {
  const scopedQuestion = buildExploreQuestion(question);
  const { text, error } = await solaMcpCall(authHeader, "explore_data", { question: scopedQuestion });
  if (error) return { answer: "", error };
  return { answer: parseExploreAnswer(text) };
}
