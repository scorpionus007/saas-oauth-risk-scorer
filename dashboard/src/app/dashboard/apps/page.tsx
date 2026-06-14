"use client";
import React, { useState, useMemo } from "react";
import { Search, ChevronDown, ChevronUp, Download, BellOff, Bell, ExternalLink, History } from "lucide-react";
import { RiskBadge } from "@/components/RiskBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { AuditStatusBar } from "@/components/AuditStatusBar";
import { useAuditData } from "@/hooks/AuditDataProvider";
import { ScoreBreakdown } from "@/components/ScoreBreakdown";
import Link from "next/link";
import type { RiskTier, OAuthApp } from "@/lib/types";

type SortKey = keyof OAuthApp;

function exportCsv(apps: OAuthApp[]) {
  const headers = [
    "App Name", "Platform", "Risk Tier", "Composite Score",
    "Permission Raw", "Vendor Trust", "Exposure Points",
    "Users", "Recommended Action", "Last Authorized",
  ];
  const rows = apps.map((a) => [
    `"${a.app_name}"`,
    a.platform,
    a.risk_tier,
    a.risk_score,
    a.composite?.permission_raw ?? "",
    a.composite?.vendor_trust ?? "",
    a.composite?.exposure_points ?? "",
    a.authorized_users || 0,
    `"${a.recommended_action}"`,
    a.last_authorized,
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `oauth-risk-export-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AppsPage() {
  const { apps, orgUserCount, isSuppressed, toggleSuppress } = useAuditData();
  const [query, setQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("risk_score");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return apps
      .filter((a) => {
        const matchQ = !query || a.app_name.toLowerCase().includes(query.toLowerCase()) ||
          a.scopes.some((s) => s.toLowerCase().includes(query.toLowerCase()));
        const matchP = true;
        const matchR = riskFilter === "All" || a.risk_tier === riskFilter;
        return matchQ && matchP && matchR;
      })
      .sort((a, b) => {
        const av = a[sortKey] as number | string;
        const bv = b[sortKey] as number | string;
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return sortDir === "asc" ? cmp : -cmp;
      });
  }, [apps, query, riskFilter, sortKey, sortDir]);

  const tiers: RiskTier[] = ["Critical", "High", "Medium", "Low"];

  function SortTh({ label, k }: { label: string; k: SortKey }) {
    const active = sortKey === k;
    return (
      <th
        className="text-left px-4 py-3 cursor-pointer select-none hover:text-white"
        style={{ color: active ? "white" : "var(--text-muted)" }}
        onClick={() => { if (active) setSortDir(d => d === "asc" ? "desc" : "asc"); else { setSortKey(k); setSortDir("desc"); } }}
      >
        <span className="flex items-center gap-1">
          {label}
          {active && (sortDir === "desc" ? <ChevronDown size={12} /> : <ChevronUp size={12} />)}
        </span>
      </th>
    );
  }

  return (
    <div className="p-6 space-y-5 max-w-6xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white">App Inventory</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
            Composite score: permissions × vendor reputation + exposure + context
          </p>
        </div>
        <AuditStatusBar />
      </div>

      {/* Coverage notice — apps not shown here + why */}
      <div
        className="rounded-xl border px-4 py-3 text-xs space-y-2"
        style={{ background: "rgba(59,130,246,0.06)", borderColor: "rgba(59,130,246,0.2)" }}
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-2" style={{ color: "#93c5fd" }}>
            <History size={14} className="mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p>
                <strong className="text-white">This table shows active persistent tokens only</strong> (from Sola&apos;s daily snapshot, last run ~4 AM UTC).
                Two categories of apps are not listed here:
              </p>
              <p>
                <span className="font-semibold" style={{ color: "#fbbf24" }}>Sign-in only</span>
                {" "}— xAI, OpenAI, Claude, Zapier, Koalendar used "Sign in with Google" (identity scopes only). No persistent token.
              </p>
              <p>
                <span className="font-semibold" style={{ color: "#93c5fd" }}>Pending sync</span>
                {" "}— Cal.com requested Calendar access. The token exists in Google&apos;s store but won&apos;t appear here until the next daily snapshot.
                If you granted Calendar/Drive access to Koalendar inside the app after signing in, it will also appear here after the next sync.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/history"
            className="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1.5 shrink-0"
            style={{ borderColor: "rgba(59,130,246,0.35)", color: "#93c5fd" }}
          >
            <ExternalLink size={11} />
            View full OAuth History
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
          <input type="text" placeholder="Search apps or scopes…" value={query} onChange={(e) => setQuery(e.target.value)}
            className="pl-9 pr-4 py-2 rounded-lg text-sm border outline-none text-white"
            style={{ background: "var(--surface)", borderColor: "var(--border)", width: 240 }} />
        </div>
        <select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm border text-white outline-none"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <option value="All">All Risk Tiers</option>
          {tiers.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>{filtered.length} apps</span>
        <button
          type="button"
          onClick={() => exportCsv(filtered)}
          className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border"
          style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
        >
          <Download size={12} />
          Export CSV
        </button>
      </div>

      <div className="rounded-xl border overflow-hidden" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs uppercase" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
              <SortTh label="App" k="app_name" />
              <th className="text-left px-4 py-3 text-xs uppercase" style={{ color: "var(--text-muted)" }}>Platform</th>
              <SortTh label="Risk" k="risk_tier" />
              <SortTh label="Composite" k="risk_score" />
              <th className="text-right px-4 py-3 text-xs uppercase" style={{ color: "var(--text-muted)" }}>Perm.</th>
              <SortTh label="Users" k="authorized_users" />
              <th className="text-left px-4 py-3 text-xs uppercase" style={{ color: "var(--text-muted)" }}>Action</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((app) => {
              const id = app.app_name + app.platform;
              const isExpanded = expanded === id;
              const suppressed = isSuppressed(app.app_name, app.platform);
              const revokeUrl = "https://myaccount.google.com/permissions";

              return (
                <React.Fragment key={id}>
                  <tr
                    className="border-b cursor-pointer hover:bg-white/[0.02]"
                    style={{ borderColor: "var(--border)", opacity: suppressed ? 0.6 : 1 }}
                    onClick={() => setExpanded(isExpanded ? null : id)}
                  >
                    <td className="px-5 py-3 font-medium text-white">
                      <div className="flex items-center gap-2">
                        {app.app_name}
                        {suppressed && <BellOff size={11} className="text-slate-500" aria-label="Alerts suppressed" />}
                      </div>
                    </td>
                    <td className="px-4 py-3"><PlatformBadge platform={app.platform} /></td>
                    <td className="px-4 py-3"><RiskBadge tier={app.risk_tier} /></td>
                    <td className="px-4 py-3 text-right font-bold text-red-400">{app.risk_score}</td>
                    <td className="px-4 py-3 text-right text-xs" style={{ color: "var(--text-muted)" }}>
                      {app.composite?.permission_raw ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right" style={{ color: "var(--text-muted)" }}>{app.authorized_users || "—"}</td>
                    <td className="px-4 py-3 text-xs" style={{ color: "var(--text-muted)" }}>{app.recommended_action.split(" — ")[0]}</td>
                    <td className="px-4 py-3 text-center">{isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</td>
                  </tr>
                  {isExpanded && (
                    <tr style={{ background: "var(--surface-2)" }}>
                      <td colSpan={8} className="px-5 py-4 space-y-3">
                        {app.composite && <ScoreBreakdown app={app} orgUserCount={orgUserCount} />}
                        {(app.composite?.alert_suppressed || suppressed) && (
                          <p className="text-xs" style={{ color: "#93c5fd" }}>
                            Alert suppressed — {app.composite?.alert_suppressed ? "org allowlist" : "manually suppressed"}
                          </p>
                        )}
                        <p className="text-xs" style={{ color: "#fbbf24" }}>{app.recommended_action}</p>
                        <div className="flex items-center gap-3 pt-1 flex-wrap">
                          <a
                            href={revokeUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border"
                            style={{ borderColor: "rgba(239,68,68,0.4)", color: "#f87171" }}
                          >
                            <ExternalLink size={11} />
                            Revoke in {app.platform === "Google Workspace" ? "Google Account" : "GitHub"}
                          </a>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); toggleSuppress(app.app_name, app.platform); }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border"
                            style={{
                              borderColor: suppressed ? "rgba(148,163,184,0.4)" : "rgba(59,130,246,0.4)",
                              color: suppressed ? "#94a3b8" : "#93c5fd",
                            }}
                          >
                            {suppressed ? <Bell size={11} /> : <BellOff size={11} />}
                            {suppressed ? "Re-enable alerts" : "Suppress alerts"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
