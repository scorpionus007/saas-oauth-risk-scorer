"use client";
import { useState, useMemo } from "react";
import { Search, User } from "lucide-react";
import { RiskBadge } from "@/components/RiskBadge";
import { SAMPLE_USERS, SAMPLE_APPS } from "@/lib/sample-data";
import { formatDate, shortenScope } from "@/lib/utils";

export default function UsersPage() {
  const [query, setQuery] = useState("");

  // Aggregate users: email → apps + risk summary
  const userMap = useMemo(() => {
    const m = new Map<string, { apps: typeof SAMPLE_USERS; maxRisk: string; criticalCount: number }>();
    for (const u of SAMPLE_USERS) {
      if (!m.has(u.user_email)) m.set(u.user_email, { apps: [], maxRisk: "Low", criticalCount: 0 });
      const entry = m.get(u.user_email)!;
      entry.apps.push(u);
      const appInfo = SAMPLE_APPS.find((a) => a.app_name === u.app_name);
      if (appInfo?.risk_tier === "Critical") { entry.maxRisk = "Critical"; entry.criticalCount++; }
      else if (appInfo?.risk_tier === "High" && entry.maxRisk !== "Critical") entry.maxRisk = "High";
    }
    return m;
  }, []);

  const users = [...userMap.entries()]
    .filter(([email]) => !query || email.toLowerCase().includes(query.toLowerCase()))
    .sort(([, a], [, b]) => b.criticalCount - a.criticalCount || b.apps.length - a.apps.length);

  return (
    <div className="p-6 space-y-5 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-white">User Exposure</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
          Which users authorized which OAuth apps — and their risk exposure
        </p>
      </div>

      <div className="flex gap-3 items-center">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
          <input type="text" placeholder="Search by email…" value={query} onChange={(e) => setQuery(e.target.value)}
            className="pl-9 pr-4 py-2 rounded-lg text-sm border outline-none text-white"
            style={{ background: "var(--surface)", borderColor: "var(--border)", width: 260 }} />
        </div>
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>{users.length} users</span>
      </div>

      <div className="space-y-4">
        {users.map(([email, data]) => (
          <div key={email} className="rounded-xl border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
            <div className="px-5 py-3 border-b flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{ background: "var(--surface-2)", color: "#64748b" }}>
                  <User size={14} />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{email}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>{data.apps.length} app{data.apps.length !== 1 ? "s" : ""} authorized</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {data.criticalCount > 0 && (
                  <span className="text-xs px-2 py-0.5 rounded border font-medium"
                    style={{ background: "rgba(239,68,68,0.1)", borderColor: "rgba(239,68,68,0.3)", color: "#f87171" }}>
                    {data.criticalCount} Critical
                  </span>
                )}
              </div>
            </div>
            <div className="p-4">
              <div className="grid gap-2">
                {data.apps.map((u, i) => {
                  const appInfo = SAMPLE_APPS.find((a) => a.app_name === u.app_name);
                  return (
                    <div key={i} className="flex items-start justify-between gap-4 p-3 rounded-lg"
                      style={{ background: "var(--surface-2)" }}>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white">{u.app_name}</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {u.scopes_granted.slice(0, 3).map((s, si) => (
                            <span key={si} className="text-xs font-mono px-1.5 py-0.5 rounded"
                              style={{ background: "var(--surface)", color: "#93c5fd" }}>
                              {shortenScope(s)}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="shrink-0 flex flex-col items-end gap-1">
                        {appInfo && <RiskBadge tier={appInfo.risk_tier} />}
                        <span className="text-xs" style={{ color: "var(--text-muted)" }}>{formatDate(u.last_authorized)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
