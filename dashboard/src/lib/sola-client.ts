/**
 * Sola Security MCP client.
 * Calls the Sola MCP HTTP endpoint (https://api.sola.security/mcp)
 * using the MCP JSON-RPC protocol.
 */

const SOLA_MCP_URL = "https://api.sola.security/mcp";

interface McpRequest {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params: Record<string, unknown>;
}

interface McpResponse<T> {
  jsonrpc: "2.0";
  id: number;
  result?: { content: Array<{ type: string; text: string }> };
  error?: { code: number; message: string };
  data?: T;
}

let _requestId = 1;

export async function solaQuery<T = Record<string, unknown>[]>(
  clientId: string,
  sql: string
): Promise<{ rows: T[]; error?: string }> {
  const body: McpRequest = {
    jsonrpc: "2.0",
    id: _requestId++,
    method: "tools/call",
    params: {
      name: "execute_sql",
      arguments: { query: sql },
    },
  };

  try {
    const res = await fetch(SOLA_MCP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${clientId}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      return { rows: [], error: `HTTP ${res.status}: ${res.statusText}` };
    }

    const json: McpResponse<T> = await res.json();

    if (json.error) {
      return { rows: [], error: json.error.message };
    }

    const text = json.result?.content?.find((c) => c.type === "text")?.text;
    if (!text) return { rows: [], error: "Empty response from Sola" };

    const parsed = JSON.parse(text);
    return { rows: Array.isArray(parsed) ? parsed : parsed.rows ?? [] };
  } catch (e) {
    return { rows: [], error: e instanceof Error ? e.message : "Unknown error" };
  }
}

export async function solaExplore(
  clientId: string,
  question: string
): Promise<{ answer: string; error?: string }> {
  const body: McpRequest = {
    jsonrpc: "2.0",
    id: _requestId++,
    method: "tools/call",
    params: {
      name: "explore_data",
      arguments: { question },
    },
  };

  try {
    const res = await fetch(SOLA_MCP_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${clientId}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      return { answer: "", error: `HTTP ${res.status}: ${res.statusText}` };
    }

    const json: McpResponse<unknown> = await res.json();
    if (json.error) return { answer: "", error: json.error.message };

    const text = json.result?.content?.find((c) => c.type === "text")?.text ?? "";
    return { answer: text };
  } catch (e) {
    return { answer: "", error: e instanceof Error ? e.message : "Unknown error" };
  }
}
