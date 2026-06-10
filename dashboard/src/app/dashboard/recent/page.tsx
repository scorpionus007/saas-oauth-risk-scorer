"use client";
import { Clock, Shield, AlertTriangle } from "lucide-react";
import { PlatformBadge } from "@/components/PlatformBadge";
import { SAMPLE_RECENT, SAMPLE_APPS } from "@/lib/sample-data";
import { RiskBadge } from "@/components/RiskBadge";
import { formatDate, shortenScope } from "@/lib/utils";

export default function RecentPage() {
  return (
    <div className="p-6 space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold text-white">Recent Activity</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
          Shadow IT radar — OAuth apps and GitHub integrations authorized in the last 30 days
        </p>
      </div>

      <div className="rounded-xl border p-4 flex items-start gap-3"
        style={{ background: "rgba(59,130,246,0.08)", borderColor: "rgba(59,130,246,0.25)" }}>
        <Clock size={15} className="text-blue-400 shrink-0 mt-0.5" />
        <p className="text-sm" style={{ color: "#93c5fd" }}>
          New apps here should be reviewed promptly — shadow IT is most risky in the first days before anyone notices.
          Any new GitHub App with write permissions is an automatic P0.
        </p>
      </div>

      <div className="space-y-3">
        {SAMPLE_RECENT.map((r, i) => {
          const app = SAMPLE_APPS.find((a) => a.app_name === r.app_name);
          const isCritical = app?.risk_tier === "Critical";

          return (
            <div key={i} className="rounded-xl border p-4"
              style={{
                background: "var(--surface)",
                borderColor: isCritical ? "rgba(239,68,68,0.35)" : "var(--border)",
              }}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-white">{r.app_name}</span>
                    {isCritical && <AlertTriangle size={13} className="text-red-400" />}
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
                    <span>First seen: <span className="text-white">{formatDate(r.first_seen)}</span></span>
                    {r.users_authorized != null && (
                      <span>{r.users_authorized} user{r.users_authorized !== 1 ? "s" : ""} authorized</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {r.scopes.slice(0, 3).map((s, si) => (
                      <span key={si} className="text-xs font-mono px-1.5 py-0.5 rounded"
                        style={{ background: "var(--surface-2)", color: "#93c5fd" }}>
                        {shortenScope(s)}
                      </span>
                    ))}
                  </div>
                  {app && (
                    <p className="text-xs mt-2" style={{ color: "#fbbf24" }}>
                      {app.recommended_action}
                    </p>
                  )}
                </div>
                <div className="shrink-0 flex flex-col items-end gap-2">
                  <PlatformBadge platform={r.platform} />
                  {app && <RiskBadge tier={app.risk_tier} />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
