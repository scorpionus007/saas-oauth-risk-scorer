"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, Shield, Users, GitBranch, Clock, RefreshCw, Info } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { RiskBadge } from "@/components/RiskBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { RiskPieChart, PlatformBarChart } from "@/components/RiskChart";
import { SAMPLE_STATS, SAMPLE_APPS, SAMPLE_RECENT, SAMPLE_CROSS_PLATFORM } from "@/lib/sample-data";
import { formatDate, shortenScope } from "@/lib/utils";
import type { AuditStats, OAuthApp, RecentApp } from "@/lib/types";

export default function OverviewPage() {
  const [stats, setStats] = useState<AuditStats>(SAMPLE_STATS);
  const [apps, setApps] = useState<OAuthApp[]>(SAMPLE_APPS);
  const [recent, setRecent] = useState<RecentApp[]>(SAMPLE_RECENT);
  const [isDemo, setIsDemo] = useState(true);
  const [lastAudit] = useState(new Date().toLocaleString());

  useEffect(() => {
    const token = sessionStorage.getItem("sola_token");
    setIsDemo(!token || token === "demo");
  }, []);

  const criticalApps = apps.filter((a) => a.risk_tier === "Critical");
  const topApps = [...apps].sort((a, b) => b.risk_score - a.risk_score).slice(0, 6);

  return (
    <div className="p-6 space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">OAuth Risk Overview</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
            Last audit: {lastAudit}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isDemo && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs border"
              style={{ background: "rgba(234,179,8,0.1)", borderColor: "rgba(234,179,8,0.3)", color: "#fbbf24" }}>
              <Info size={12} />
              Demo mode — sample data
            </div>
          )}
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border transition-colors hover:text-white"
            style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
            <RefreshCw size={14} />
            Re-run audit
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Critical Apps" value={stats.critical_count} sub="Immediate action required" accent="#f87171" icon={<AlertTriangle size={16} />} />
        <StatCard label="High Risk" value={stats.high_count} sub="Review within 7 days" accent="#fb923c" icon={<Shield size={16} />} />
        <StatCard label="Users Exposed" value={stats.users_exposed_to_critical} sub="to Critical-tier apps" accent="#f87171" icon={<Users size={16} />} />
        <StatCard label="Cross-Platform" value={stats.cross_platform_count} sub="on GW + GitHub" accent="#a78bfa" icon={<GitBranch size={16} />} />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Apps" value={stats.total_apps} sub="across all platforms" />
        <StatCard label="Medium Risk" value={stats.medium_count} sub="Quarterly review" accent="#facc15" />
        <StatCard label="New This Month" value={stats.new_apps_30d} sub="shadow IT radar" accent="#60a5fa" icon={<Clock size={16} />} />
        <StatCard label="Low Risk" value={stats.low_count} sub="Monitor only" />
      </div>

      {/* Charts + Critical alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pie */}
        <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white mb-1">Risk Distribution</h2>
          <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>Apps by risk tier</p>
          <RiskPieChart stats={stats} />
          <div className="grid grid-cols-2 gap-2 mt-3">
            {[
              { label: "Critical", count: stats.critical_count, color: "#f87171" },
              { label: "High", count: stats.high_count, color: "#fb923c" },
              { label: "Medium", count: stats.medium_count, color: "#facc15" },
              { label: "Low", count: stats.low_count, color: "#94a3b8" },
            ].map((t) => (
              <div key={t.label} className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: t.color }} />
                <span style={{ color: "var(--text-muted)" }}>{t.label}</span>
                <span className="ml-auto font-bold text-white">{t.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Platform split */}
        <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white mb-1">Platform Split</h2>
          <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>Apps by source platform</p>
          <PlatformBarChart gwCount={stats.gw_app_count} ghCount={stats.github_app_count} />
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                <span style={{ color: "var(--text-muted)" }}>Google Workspace</span>
              </span>
              <span className="text-white font-bold">{stats.gw_app_count} apps</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-400" />
                <span style={{ color: "var(--text-muted)" }}>GitHub</span>
              </span>
              <span className="text-white font-bold">{stats.github_app_count} apps</span>
            </div>
          </div>
        </div>

        {/* Critical apps fast view */}
        <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white mb-1">Critical Apps</h2>
          <p className="text-xs mb-3" style={{ color: "var(--text-muted)" }}>Require immediate action</p>
          <div className="space-y-3">
            {criticalApps.slice(0, 4).map((app) => (
              <div key={app.app_name + app.platform} className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{app.app_name}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {app.authorized_users > 0 ? `${app.authorized_users} users` : app.repository_selection === "all" ? "org-wide" : "selected repos"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-xs font-bold text-red-400">Score {app.risk_score}</span>
                  <PlatformBadge platform={app.platform} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top risky apps table */}
      <div className="rounded-xl border" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="px-5 py-4 border-b" style={{ borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white">Top Risk Apps</h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>Sorted by risk score · highest blast radius first</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <th className="text-left px-5 py-3 font-medium">App</th>
                <th className="text-left px-4 py-3 font-medium">Platform</th>
                <th className="text-left px-4 py-3 font-medium">Risk</th>
                <th className="text-right px-4 py-3 font-medium">Score</th>
                <th className="text-right px-4 py-3 font-medium">Exposed Users</th>
                <th className="text-left px-4 py-3 font-medium">Top Scope</th>
                <th className="text-left px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {topApps.map((app, i) => (
                <tr key={app.app_name + i} className="border-b last:border-0 hover:bg-white/[0.02] transition-colors"
                  style={{ borderColor: "var(--border)" }}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-white">{app.app_name}</span>
                      {app.is_cross_platform && (
                        <span className="text-xs px-1.5 py-0.5 rounded border font-medium"
                          style={{ background: "rgba(167,139,250,0.1)", borderColor: "rgba(167,139,250,0.3)", color: "#a78bfa" }}>
                          2× platform
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3"><PlatformBadge platform={app.platform} /></td>
                  <td className="px-4 py-3"><RiskBadge tier={app.risk_tier} /></td>
                  <td className="px-4 py-3 text-right font-bold" style={{ color: app.risk_score >= 8 ? "#f87171" : "#fb923c" }}>
                    {app.risk_score}
                  </td>
                  <td className="px-4 py-3 text-right" style={{ color: "var(--text-muted)" }}>
                    {app.authorized_users > 0 ? app.authorized_users : app.repository_selection === "all" ? "All repos" : "Selected"}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-mono px-2 py-0.5 rounded"
                      style={{ background: "var(--surface-2)", color: "var(--text-muted)" }}>
                      {shortenScope(app.scopes[0] ?? "")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs max-w-xs truncate" style={{ color: "var(--text-muted)" }}>
                    {app.recommended_action.split(" — ")[0]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent activity + Cross-platform */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent */}
        <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="text-sm font-semibold text-white mb-3">Recent Additions</h2>
          <div className="space-y-3">
            {recent.map((r, i) => (
              <div key={i} className="flex items-start justify-between gap-2 pb-3 border-b last:border-0 last:pb-0"
                style={{ borderColor: "var(--border)" }}>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{r.app_name}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {formatDate(r.first_seen)}
                    {r.users_authorized != null ? ` · ${r.users_authorized} users` : ""}
                  </p>
                </div>
                <PlatformBadge platform={r.platform} />
              </div>
            ))}
          </div>
        </div>

        {/* Cross-platform */}
        <div className="rounded-xl border p-5" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <div className="flex items-center gap-2 mb-3">
            <GitBranch size={14} className="text-purple-400" />
            <h2 className="text-sm font-semibold text-white">Cross-Platform Vendors</h2>
          </div>
          <p className="text-xs mb-3" style={{ color: "var(--text-muted)" }}>Same vendor on Google Workspace AND GitHub — double blast radius</p>
          <div className="space-y-3">
            {SAMPLE_CROSS_PLATFORM.map((cp, i) => (
              <div key={i} className="p-3 rounded-lg border" style={{ background: "var(--surface-2)", borderColor: "rgba(167,139,250,0.2)" }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-white">{cp.app_name}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded border"
                    style={{ background: "rgba(167,139,250,0.1)", borderColor: "rgba(167,139,250,0.3)", color: "#a78bfa" }}>
                    {cp.combined_risk_flag}
                  </span>
                </div>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {cp.gw_users_exposed} GW users · GitHub {cp.github_scope} repos
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
