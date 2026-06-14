"use client";

import { Info, Loader2, AlertTriangle, RefreshCw } from "lucide-react";
import { useAuditData } from "@/hooks/AuditDataProvider";

export function AuditStatusBar() {
  const { isDemo, loading, error, lastAudit, refresh } = useAuditData();

  return (
    <div className="flex flex-wrap items-center gap-3">
      {isDemo && !loading && (
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border"
          style={{
            background: "rgba(234,179,8,0.1)",
            borderColor: "rgba(234,179,8,0.3)",
            color: "#fbbf24",
          }}
        >
          <Info size={12} />
          Demo mode — connect Sola token for live MCP data
        </div>
      )}
      {!isDemo && lastAudit && (
        <div className="text-xs" style={{ color: "var(--text-muted)" }}>
          Live via Sola MCP · Last audit: {lastAudit}
        </div>
      )}
      {error && (
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border max-w-md"
          style={{
            background: "rgba(239,68,68,0.08)",
            borderColor: "rgba(239,68,68,0.3)",
            color: "#f87171",
          }}
        >
          <AlertTriangle size={12} className="shrink-0" />
          <span className="truncate">{error}</span>
        </div>
      )}
      <button
        onClick={() => void refresh()}
        disabled={loading}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border transition-colors hover:text-white disabled:opacity-50"
        style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
        {loading ? "Running audit…" : "Re-run audit"}
      </button>
    </div>
  );
}
