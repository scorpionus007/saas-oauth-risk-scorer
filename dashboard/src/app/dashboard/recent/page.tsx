"use client";
import { Clock, RefreshCw, ExternalLink } from "lucide-react";
import Link from "next/link";
import { PlatformBadge } from "@/components/PlatformBadge";
import { RiskBadge } from "@/components/RiskBadge";
import { AuditStatusBar } from "@/components/AuditStatusBar";
import { useAuditData } from "@/hooks/AuditDataProvider";
import { formatDate, formatScopesPreview } from "@/lib/utils";

export default function RecentPage() {
  const { recent, apps, refresh, loading } = useAuditData();

  return (
    <div className="p-6 space-y-5 max-w-3xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white">Recent Activity</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>Apps synced or installed in the last 30 days</p>
        </div>
        <AuditStatusBar />
      </div>

      <div
        className="rounded-xl border px-4 py-3 text-xs space-y-2"
        style={{ background: "rgba(251,191,36,0.06)", borderColor: "rgba(251,191,36,0.2)", color: "#fbbf24" }}
      >
        <p>
          <strong className="text-white">New app authorized but not showing here?</strong>{" "}
          This table shows apps from Sola&apos;s <code className="text-white">googleworkspace_oauth_token</code> snapshot.
          Sola syncs Google Workspace data every <strong className="text-white">10–30 minutes</strong> — newly
          authorized apps will appear after the next sync.
        </p>
        <div className="flex items-center gap-4 flex-wrap">
          <button
            type="button"
            disabled={loading}
            onClick={() => void refresh()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs disabled:opacity-50"
            style={{ borderColor: "rgba(251,191,36,0.35)", color: "#fbbf24", background: "rgba(251,191,36,0.07)" }}
          >
            <RefreshCw size={11} className={loading ? "animate-spin" : ""} />
            {loading ? "Refreshing…" : "Re-run audit now"}
          </button>
          <Link
            href="/dashboard/history"
            className="flex items-center gap-1.5 text-xs"
            style={{ color: "#93c5fd" }}
          >
            <ExternalLink size={11} />
            Check OAuth History for sign-in events
          </Link>
        </div>
      </div>

      <div className="space-y-3">
        {recent.map((r) => {
          const app = apps.find((a) => a.app_name === r.app_name && a.platform === r.platform);
          const scopePreview = formatScopesPreview(r.scopes, 3);
          return (
            <div key={`${r.platform}-${r.app_name}`} className="rounded-xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-white">{r.app_name}</p>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                    Synced {formatDate(r.last_seen ?? r.first_seen)}
                    {r.users_authorized != null ? ` · ${r.users_authorized} users` : ""}
                    {app ? ` · composite ${app.risk_score}` : ""}
                  </p>
                  {scopePreview && (
                    <p className="text-xs font-mono mt-2 break-all" style={{ color: "#93c5fd" }}>
                      {scopePreview}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <PlatformBadge platform={r.platform as "Google Workspace" | "GitHub"} />
                  {app && <RiskBadge tier={app.risk_tier} />}
                </div>
              </div>
            </div>
          );
        })}
        {recent.length === 0 && (
          <div className="text-center py-10" style={{ color: "var(--text-muted)" }}>
            <Clock size={28} className="mx-auto mb-2 opacity-40" />
            <p>No apps synced in the last 30 days</p>
            <p className="text-xs mt-2">Re-run audit after Sola finishes GW sync</p>
          </div>
        )}
      </div>
    </div>
  );
}
