"use client";
import { useState, useMemo } from "react";
import { Search, ChevronDown, ChevronUp } from "lucide-react";
import { RiskBadge } from "@/components/RiskBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { SAMPLE_APPS } from "@/lib/sample-data";
import { formatDate, shortenScope } from "@/lib/utils";
import type { RiskTier, OAuthApp } from "@/lib/types";

type SortKey = keyof OAuthApp;

export default function AppsPage() {
  const [query, setQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState<string>("All");
  const [riskFilter, setRiskFilter] = useState<string>("All");
  const [sortKey, setSortKey] = useState<SortKey>("risk_score");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return SAMPLE_APPS
      .filter((a) => {
        const matchQ = !query || a.app_name.toLowerCase().includes(query.toLowerCase()) ||
          a.scopes.some((s) => s.toLowerCase().includes(query.toLowerCase()));
        const matchP = platformFilter === "All" || a.platform === platformFilter;
        const matchR = riskFilter === "All" || a.risk_tier === riskFilter;
        return matchQ && matchP && matchR;
      })
      .sort((a, b) => {
        const av = a[sortKey] as number | string;
        const bv = b[sortKey] as number | string;
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return sortDir === "asc" ? cmp : -cmp;
      });
  }, [query, platformFilter, riskFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("desc"); }
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronDown size={12} style={{ opacity: 0.3 }} />;
    return sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  }

  const tiers: RiskTier[] = ["Critical", "High", "Medium", "Low"];

  return (
    <div className="p-6 space-y-5 max-w-6xl">
      <div>
        <h1 className="text-xl font-bold text-white">App Inventory</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
          Every OAuth app across Google Workspace and GitHub, scored by permission risk
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
          <input
            type="text"
            placeholder="Search apps or scopes…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 pr-4 py-2 rounded-lg text-sm border outline-none text-white"
            style={{ background: "var(--surface)", borderColor: "var(--border)", width: 240 }}
          />
        </div>
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm border text-white outline-none"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <option value="All">All Platforms</option>
          <option value="Google Workspace">Google Workspace</option>
          <option value="GitHub">GitHub</option>
        </select>
        <select
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm border text-white outline-none"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        >
          <option value="All">All Risk Tiers</option>
          {tiers.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <span className="ml-auto text-sm self-center" style={{ color: "var(--text-muted)" }}>
          {filtered.length} app{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Table */}
      <div className="rounded-xl border overflow-hidden" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide" style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}>
                <th className="text-left px-5 py-3 font-medium cursor-pointer hover:text-white" onClick={() => toggleSort("app_name")}>
                  <span className="flex items-center gap-1">App <SortIcon k="app_name" /></span>
                </th>
                <th className="text-left px-4 py-3 font-medium">Platform</th>
                <th className="text-left px-4 py-3 font-medium cursor-pointer hover:text-white" onClick={() => toggleSort("risk_tier")}>
                  <span className="flex items-center gap-1">Risk <SortIcon k="risk_tier" /></span>
                </th>
                <th className="text-right px-4 py-3 font-medium cursor-pointer hover:text-white" onClick={() => toggleSort("risk_score")}>
                  <span className="flex items-center gap-1 justify-end">Score <SortIcon k="risk_score" /></span>
                </th>
                <th className="text-right px-4 py-3 font-medium cursor-pointer hover:text-white" onClick={() => toggleSort("authorized_users")}>
                  <span className="flex items-center gap-1 justify-end">Users <SortIcon k="authorized_users" /></span>
                </th>
                <th className="text-left px-4 py-3 font-medium">Last Auth</th>
                <th className="text-left px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((app) => {
                const id = app.app_name + app.platform;
                const isExpanded = expanded === id;
                return (
                  <>
                    <tr key={id} className="border-b hover:bg-white/[0.02] transition-colors cursor-pointer"
                      style={{ borderColor: "var(--border)" }}
                      onClick={() => setExpanded(isExpanded ? null : id)}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-white">{app.app_name}</span>
                          {app.is_cross_platform && (
                            <span className="text-xs px-1.5 py-0.5 rounded border"
                              style={{ background: "rgba(167,139,250,0.1)", borderColor: "rgba(167,139,250,0.3)", color: "#a78bfa" }}>
                              2×
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3"><PlatformBadge platform={app.platform} /></td>
                      <td className="px-4 py-3"><RiskBadge tier={app.risk_tier} /></td>
                      <td className="px-4 py-3 text-right font-bold"
                        style={{ color: app.risk_score >= 8 ? "#f87171" : app.risk_score >= 5 ? "#fb923c" : "#facc15" }}>
                        {app.risk_score}
                      </td>
                      <td className="px-4 py-3 text-right" style={{ color: "var(--text-muted)" }}>
                        {app.authorized_users > 0 ? app.authorized_users : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
                        {formatDate(app.last_authorized)}
                      </td>
                      <td className="px-4 py-3 text-xs max-w-xs truncate" style={{ color: "var(--text-muted)" }}>
                        {app.recommended_action.split(" — ")[0]}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isExpanded ? <ChevronUp size={14} style={{ color: "var(--text-muted)" }} /> : <ChevronDown size={14} style={{ color: "var(--text-muted)" }} />}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={id + "_detail"} className="border-b" style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                        <td colSpan={8} className="px-5 py-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>Scopes / Permissions</p>
                              <div className="space-y-1">
                                {app.scopes.map((s, si) => (
                                  <div key={si} className="text-xs font-mono px-2 py-1 rounded"
                                    style={{ background: "var(--surface)", color: "#93c5fd" }}>
                                    {shortenScope(s)}
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>Details</p>
                              <div className="space-y-1 text-xs" style={{ color: "var(--text-muted)" }}>
                                <p>First authorized: {formatDate(app.first_authorized)}</p>
                                <p>Last authorized: {formatDate(app.last_authorized)}</p>
                                {app.repository_selection && <p>GitHub scope: {app.repository_selection} repos</p>}
                                {app.is_cross_platform && <p className="text-purple-400">⚠ Cross-platform vendor</p>}
                              </div>
                            </div>
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>Recommended Action</p>
                              <p className="text-xs leading-relaxed" style={{ color: "#fbbf24" }}>
                                {app.recommended_action}
                              </p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
