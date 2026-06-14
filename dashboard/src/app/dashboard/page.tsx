"use client";
import { AlertTriangle, Shield, Users, Clock } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { RiskBadge } from "@/components/RiskBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { RiskPieChart } from "@/components/RiskChart";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import { AuditStatusBar } from "@/components/AuditStatusBar";
import { useAuditData } from "@/hooks/AuditDataProvider";
import { formatDate, shortenScope } from "@/lib/utils";

export default function OverviewPage() {
  const { stats, apps, recent, orgUserCount } = useAuditData();

  const criticalApps = apps.filter((a) => a.risk_tier === "Critical");
  const topApps = [...apps].sort((a, b) => b.risk_score - a.risk_score).slice(0, 6);

  return (
    <div className="p-6 space-y-6 max-w-6xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white">OAuth Risk Overview</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
            Composite = permissions × vendor trust + exposure + context
          </p>
        </div>
        <AuditStatusBar />
      </div>

      <div
        className="rounded-xl border px-5 py-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-center text-xs"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div>
          <p className="font-semibold text-red-400">Permissions</p>
          <p style={{ color: "var(--text-muted)" }}>OAuth scope risk points summed</p>
        </div>
        <div>
          <p className="font-semibold text-blue-400">× Vendor trust</p>
          <p style={{ color: "var(--text-muted)" }}>Lower trust amplifies permission risk</p>
        </div>
        <div>
          <p className="font-semibold text-purple-400">+ Exposure</p>
          <p style={{ color: "var(--text-muted)" }}>Users who authorized the app</p>
        </div>
        <div>
          <p className="font-semibold text-amber-400">+ Context</p>
          <p style={{ color: "var(--text-muted)" }}>Marketplace, shadow IT, research</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Critical Apps" value={stats.critical_count} sub="Immediate action required" accent="#f87171" icon={<AlertTriangle size={16} />} />
        <StatCard label="High Risk" value={stats.high_count} sub="Review within 7 days" accent="#fb923c" icon={<Shield size={16} />} />
        <StatCard label="Users Exposed" value={stats.users_exposed_to_critical} sub="to Critical-tier apps" accent="#f87171" icon={<Users size={16} />} />
        <StatCard label="New This Month" value={stats.new_apps_30d} sub="shadow IT radar" accent="#60a5fa" icon={<Clock size={16} />} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Apps" value={stats.total_apps} sub="Google Workspace OAuth" />
        <StatCard label="Medium Risk" value={stats.medium_count} sub="Quarterly review" accent="#facc15" />
        <StatCard label="Low Risk" value={stats.low_count} sub="Monitor only" />
        <StatCard label="Org Users" value={orgUserCount} sub="in org directory" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white mb-1">Risk Distribution</h2>
          <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>Apps by risk tier</p>
          <RiskPieChart stats={stats} />
        </div>
        <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white mb-3">Critical Apps</h2>
          <div className="space-y-3">
            {criticalApps.slice(0, 4).map((app) => (
              <div key={app.app_name + app.platform} className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{app.app_name}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {app.authorized_users > 0 ? `${app.authorized_users} users` : "–"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-xs font-bold text-red-400">Score {app.risk_score}</span>
                  <PlatformBadge platform={app.platform} />
                </div>
              </div>
            ))}
            {criticalApps.length === 0 && (
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>No Critical apps detected</p>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white">Top Risk Apps</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <th className="text-left px-5 py-3">App</th>
                <th className="text-left px-4 py-3">Platform</th>
                <th className="text-left px-4 py-3">Risk</th>
                <th className="text-right px-4 py-3">Composite</th>
                <th className="text-right px-4 py-3">Perm.</th>
                <th className="text-left px-4 py-3">Top Scope</th>
                <th className="text-left px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {topApps.map((app, i) => (
                <tr key={app.app_name + i} className="border-b last:border-0" style={{ borderColor: "var(--border)" }}>
                  <td className="px-5 py-3 font-medium text-white">{app.app_name}</td>
                  <td className="px-4 py-3"><PlatformBadge platform={app.platform} /></td>
                  <td className="px-4 py-3"><RiskBadge tier={app.risk_tier} /></td>
                  <td className="px-4 py-3 text-right font-bold text-red-400">{app.risk_score}</td>
                  <td className="px-4 py-3 text-right text-xs" style={{ color: "var(--text-muted)" }}>
                    {app.composite?.permission_raw ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono" style={{ color: "var(--text-muted)" }}>
                    {shortenScope(app.scopes[0] ?? "")}
                  </td>
                  <td className="px-4 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
                    {app.recommended_action.split(" — ")[0]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {topApps[0]?.composite && (
        <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white mb-1">Score breakdown example</h2>
          <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
            Highest-risk app — permissions and vendor trust both contribute
          </p>
          <ScoreBreakdown app={topApps[0]} orgUserCount={orgUserCount} compact={false} />
        </div>
      )}

      <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <h2 className="text-sm font-semibold text-white mb-3">Recent Additions</h2>
        <div className="space-y-3">
          {recent.slice(0, 5).map((r, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm text-white">{r.app_name}</p>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>{formatDate(r.first_seen)}</p>
              </div>
              <PlatformBadge platform={r.platform} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
