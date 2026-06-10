"use client";
import { useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { RiskBadge } from "@/components/RiskBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { SAMPLE_APPS, SAMPLE_SCOPES, SAMPLE_USERS } from "@/lib/sample-data";
import { shortenScope, formatDate } from "@/lib/utils";

const QUICK_SEARCHES = [
  "Where does Gmail access exist?",
  "Which apps have Drive full access?",
  "Which users authorized Critical apps?",
  "Show apps added in the last 30 days",
  "GitHub apps with write permissions",
  "Cross-platform vendors",
];

type SearchResult =
  | { type: "app"; data: (typeof SAMPLE_APPS)[0] }
  | { type: "scope"; data: (typeof SAMPLE_SCOPES)[0] }
  | { type: "user"; data: (typeof SAMPLE_USERS)[0] };

function runSearch(q: string): SearchResult[] {
  const lq = q.toLowerCase();
  const results: SearchResult[] = [];

  if (lq.includes("gmail") || lq.includes("mail")) {
    SAMPLE_SCOPES.filter((s) => s.scope_category.toLowerCase().includes("gmail")).forEach((s) => results.push({ type: "scope", data: s }));
    SAMPLE_APPS.filter((a) => a.scopes.some((sc) => sc.includes("mail.google"))).forEach((a) => results.push({ type: "app", data: a }));
  } else if (lq.includes("drive")) {
    SAMPLE_APPS.filter((a) => a.scopes.some((sc) => sc.includes("drive"))).forEach((a) => results.push({ type: "app", data: a }));
    SAMPLE_SCOPES.filter((s) => s.scope_category.toLowerCase().includes("drive")).forEach((s) => results.push({ type: "scope", data: s }));
  } else if (lq.includes("critical")) {
    SAMPLE_APPS.filter((a) => a.risk_tier === "Critical").forEach((a) => results.push({ type: "app", data: a }));
    SAMPLE_USERS.filter((u) => { const app = SAMPLE_APPS.find((a) => a.app_name === u.app_name); return app?.risk_tier === "Critical"; }).forEach((u) => results.push({ type: "user", data: u }));
  } else if (lq.includes("write") || lq.includes("github")) {
    SAMPLE_APPS.filter((a) => a.platform === "GitHub" && (a.risk_tier === "Critical" || a.risk_tier === "High")).forEach((a) => results.push({ type: "app", data: a }));
  } else if (lq.includes("cross")) {
    SAMPLE_APPS.filter((a) => a.is_cross_platform).forEach((a) => results.push({ type: "app", data: a }));
  } else if (lq.includes("recent") || lq.includes("30 days") || lq.includes("last")) {
    SAMPLE_APPS.filter((a) => new Date(a.last_authorized) >= new Date("2026-06-01")).forEach((a) => results.push({ type: "app", data: a }));
  } else {
    SAMPLE_APPS.filter((a) => a.app_name.toLowerCase().includes(lq) || a.scopes.some((s) => s.toLowerCase().includes(lq))).forEach((a) => results.push({ type: "app", data: a }));
    SAMPLE_USERS.filter((u) => u.user_email.toLowerCase().includes(lq) || u.app_name.toLowerCase().includes(lq)).forEach((u) => results.push({ type: "user", data: u }));
  }
  return results;
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searching, setSearching] = useState(false);

  function handleSearch(q?: string) {
    const sq = (q ?? query).trim();
    if (!sq) return;
    setQuery(sq);
    setSearching(true);
    setTimeout(() => {
      setResults(runSearch(sq));
      setSearching(false);
    }, 300);
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-white">OAuth Search</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
          Ask anything about OAuth in your org — where it happened, who authorized what, which scopes exist
        </p>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Sparkles size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="e.g. Where does Gmail access exist? Which users authorized risky apps?"
          className="w-full pl-11 pr-28 py-3.5 rounded-xl text-sm border outline-none text-white"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
        />
        <button onClick={() => handleSearch()} disabled={!query || searching}
          className="absolute right-3 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
          style={{ background: "#2563eb" }}>
          {searching ? "Searching…" : "Search"}
        </button>
      </div>

      {/* Quick searches */}
      {!results && (
        <div>
          <p className="text-xs font-medium mb-2 uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>Quick searches</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_SEARCHES.map((qs) => (
              <button key={qs} onClick={() => handleSearch(qs)}
                className="px-3 py-1.5 rounded-lg text-xs border transition-colors hover:text-white"
                style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--text-muted)" }}>
                {qs}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {results !== null && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-white">{results.length} result{results.length !== 1 ? "s" : ""} for &ldquo;{query}&rdquo;</p>
            <button onClick={() => { setResults(null); setQuery(""); }} className="text-xs hover:text-white transition-colors" style={{ color: "var(--text-muted)" }}>
              Clear
            </button>
          </div>

          {results.length === 0 && (
            <div className="text-center py-10" style={{ color: "var(--text-muted)" }}>
              <Search size={32} className="mx-auto mb-3 opacity-30" />
              <p>No results found. Try one of the quick searches above.</p>
            </div>
          )}

          {results.map((r, i) => (
            <div key={i} className="rounded-xl border p-4" style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
              {r.type === "app" && (
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium px-2 py-0.5 rounded"
                        style={{ background: "var(--surface-2)", color: "#60a5fa" }}>App</span>
                      <span className="font-semibold text-white">{r.data.app_name}</span>
                      {r.data.is_cross_platform && <span className="text-xs text-purple-400">2× platform</span>}
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {r.data.scopes.slice(0, 3).map((s, si) => (
                        <span key={si} className="text-xs font-mono px-1.5 py-0.5 rounded"
                          style={{ background: "var(--surface-2)", color: "#93c5fd" }}>
                          {shortenScope(s)}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs mt-2" style={{ color: "#fbbf24" }}>{r.data.recommended_action}</p>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-2">
                    <RiskBadge tier={r.data.risk_tier} />
                    <PlatformBadge platform={r.data.platform} />
                    <span className="text-xs font-bold text-white">Score {r.data.risk_score}</span>
                  </div>
                </div>
              )}
              {r.type === "scope" && (
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium px-2 py-0.5 rounded"
                        style={{ background: "var(--surface-2)", color: "#a78bfa" }}>Scope</span>
                      <span className="font-semibold text-white">{r.data.scope_category}</span>
                    </div>
                    <p className="text-xs font-mono mt-1" style={{ color: "#93c5fd" }}>{r.data.scope}</p>
                    <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>App: {r.data.app_name}</p>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-2">
                    <RiskBadge tier={r.data.scope_risk} />
                    <span className="text-xs text-white font-bold">{r.data.users_with_scope} users</span>
                  </div>
                </div>
              )}
              {r.type === "user" && (
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium px-2 py-0.5 rounded"
                        style={{ background: "var(--surface-2)", color: "#34d399" }}>User</span>
                      <span className="font-semibold text-white">{r.data.user_email}</span>
                    </div>
                    <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                      Authorized: <span className="text-white">{r.data.app_name}</span>
                    </p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>Last authorized: {formatDate(r.data.last_authorized)}</p>
                  </div>
                  <div className="shrink-0 text-xs" style={{ color: "var(--text-muted)" }}>
                    {r.data.scope_count} scope{r.data.scope_count !== 1 ? "s" : ""}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
