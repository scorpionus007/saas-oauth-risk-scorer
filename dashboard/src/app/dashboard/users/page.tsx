"use client";
import { useState, useMemo } from "react";
import { Search, User } from "lucide-react";
import { RiskBadge } from "@/components/RiskBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { AuditStatusBar } from "@/components/AuditStatusBar";
import { useAuditData } from "@/hooks/AuditDataProvider";
import { formatDate } from "@/lib/utils";
import type { UserExposure } from "@/lib/types";

export default function UsersPage() {
  const { users, apps } = useAuditData();
  const [query, setQuery] = useState("");

  const userMap = useMemo(() => {
    const m = new Map<string, { apps: UserExposure[]; criticalCount: number; identity: UserExposure }>();
    for (const u of users) {
      const key = `GW::${u.user_email}`;
      if (!m.has(key)) m.set(key, { apps: [], criticalCount: 0, identity: u });
      const entry = m.get(key)!;
      entry.apps.push(u);
      const appInfo = apps.find((a) => a.app_name === u.app_name);
      if (appInfo?.risk_tier === "Critical") entry.criticalCount++;
    }
    return m;
  }, [users, apps]);

  const userList = [...userMap.entries()]
    .filter(([, data]) => {
      const hay = data.identity.user_email.toLowerCase();
      return !query || hay.includes(query.toLowerCase());
    })
    .sort(([, a], [, b]) => b.criticalCount - a.criticalCount);

  return (
    <div className="p-6 space-y-5 max-w-5xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white">User Exposure</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
            Google Workspace — per-user OAuth grants tracked by Sola
          </p>
        </div>
        <AuditStatusBar />
      </div>

      <div
        className="rounded-xl border px-4 py-3 text-xs"
        style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-muted)" }}
      >
        <span className="text-blue-400">Google Workspace</span> — users who personally authorized an OAuth app from their account.{" "}
        Revoke at{" "}
        <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer" className="text-blue-400 underline">
          myaccount.google.com/permissions
        </a>
        . ({users.length} total permission rows)
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
          <input
            type="text"
            placeholder="Search by email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg text-sm border outline-none text-white"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          />
        </div>
      </div>

      <div className="space-y-4">
        {userList.map(([key, data]) => {
          const id = data.identity;
          return (
            <div key={key} className="rounded-xl border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
              <div className="px-5 py-3 border-b flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
                <div className="flex items-center gap-3">
                  <User size={14} style={{ color: "var(--text-muted)" }} />
                  <div>
                    <p className="text-sm font-medium text-white">{id.user_email}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <PlatformBadge platform={id.platform} />
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>{data.apps.length} app permission{data.apps.length !== 1 ? "s" : ""}</p>
                    </div>
                  </div>
                </div>
                {data.criticalCount > 0 && (
                  <span
                    className="text-xs px-2 py-0.5 rounded border text-red-400"
                    style={{ borderColor: "rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.1)" }}
                  >
                    {data.criticalCount} Critical
                  </span>
                )}
              </div>
              <div className="p-4 space-y-2">
                {data.apps.map((u: UserExposure, i: number) => {
                  const appInfo = apps.find((a) => a.app_name === u.app_name);
                  return (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg" style={{ background: "var(--surface-2)" }}>
                      <div className="min-w-0">
                        <p className="text-sm text-white">{u.app_name}</p>
                        <p className="text-xs mt-0.5" style={{ color: "#60a5fa" }}>
                          User authorized this OAuth app
                        </p>
                        <p className="text-xs font-mono mt-1 break-all" style={{ color: "#93c5fd" }}>
                          {u.scopes_granted.slice(0, 3).map((s) => s.replace("https://www.googleapis.com/auth/", "")).join(", ")}
                        </p>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        {appInfo && <RiskBadge tier={appInfo.risk_tier} />}
                        <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                          {formatDate(u.last_authorized)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        {userList.length === 0 && (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>No user exposure data found</p>
        )}
      </div>
    </div>
  );
}
