/**
 * Normalize Sola MCP SQL result into array of row objects.
 * Sola returns rows as arrays aligned to columns[], not plain objects.
 */
export function normalizeSolaRows(parsed: unknown): Record<string, unknown>[] {
  if (!parsed || typeof parsed !== "object") return [];

  const obj = parsed as {
    rows?: unknown[];
    columns?: { name: string }[];
    data?: unknown[];
  };

  const rows = obj.rows ?? obj.data;
  if (!Array.isArray(rows) || rows.length === 0) return [];

  const first = rows[0];
  if (first && typeof first === "object" && !Array.isArray(first)) {
    return rows as Record<string, unknown>[];
  }

  const colNames = obj.columns?.map((c) => c.name) ?? [];
  if (colNames.length === 0) return [];

  return (rows as unknown[][]).map((row) => {
    const record: Record<string, unknown> = {};
    colNames.forEach((name, i) => {
      record[name] = row[i];
    });
    return record;
  });
}
