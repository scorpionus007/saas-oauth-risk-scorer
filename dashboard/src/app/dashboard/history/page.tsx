"use client";
import { useState, useEffect, useMemo } from "react";
import {
  History, Search, RefreshCw, AlertTriangle, Info,
  ShieldAlert, Clock, ExternalLink, CheckCircle,
} from "lucide-react";
import { AuditStatusBar } from "@/components/AuditStatusBar";
import { useAuditData } from "@/hooks/AuditDataProvider";
import { fetchSolaQuery } from "@/lib/audit-api";
import { GW_OAUTH_HISTORY_SQL, SUSPICIOUS_GRANTS_SQL } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import type { OAuthHistoryEntry, SuspiciousGrant } from "@/lib/types";

const SCOPE_COLORS: Record<string, string> = {
  "identity (openid + email + profile)": "#60a5fa",
  "OAuthLogin": "#a78bfa",
  "calendar": "#34d399",
  "drive": "#f59e0b",
  "gmail": "#ef4444",
  "sheets": "#10b981",
  "docs": "#06b6d4",
  "contacts": "#8b5cf6",
  "admin.directory": "#f87171",
  "admin.reports": "#fb923c",
  "other": "#94a3b8",
};

type FilterType = "all" | "active_token" | "pending_sync" | "sign_in_only" | "dwd";

function SourceBadge({ source }: { source: OAuthHistoryEntry["source"] }) {
  if (source === "active_token") return (
    <span className="text-xs px-1.5 py-0.5 rounded border flex items-center gap-1 w-fit"
      style={{ borderColor: "rgba(52,211,153,0.3)", background: "rgba(52,211,153,0.1)", color: "#34d399" }}>
      <CheckCircle size={9} />Active token
    </span>
  );
  if (source === "pending_sync") return (
    <span className="text-xs px-1.5 py-0.5 rounded border flex items-center gap-1 w-fit"
      style={{ borderColor: "rgba(96,165,250,0.35)", background: "rgba(96,165,250,0.1)", color: "#93c5fd" }}>
      <Clock size={9} />Pending sync
    </span>
  );
  if (source === "sign_in_only") return (
    <span className="text-xs px-1.5 py-0.5 rounded border flex items-center gap-1 w-fit"
      style={{ borderColor: "rgba(251,191,36,0.3)", background: "rgba(251,191,36,0.1)", color: "#fbbf24" }}>
      Sign-in only
    </span>
  );
  if (source === "dwd") return (
    <span className="text-xs px-1.5 py-0.5 rounded border flex items-center gap-1 w-fit"
      style={{ borderColor: "rgba(139,92,246,0.35)", background: "rgba(139,92,246,0.1)", color: "#a78bfa" }}>
      <ShieldAlert size={9} />DWD service
    </span>
  );
  return null;
}

export default function OAuthHistoryPage() {
  const { isDemo } = useAuditData();
  const [rows, setRows] = useState<OAuthHistoryEntry[]>([]);
  const [suspiciousGrants, setSuspiciousGrants] = useState<SuspiciousGrant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  useEffect(() => {
    if (isDemo) {
      setRows(DEMO_HISTORY);
      setSuspiciousGrants(DEMO_SUSPICIOUS);
      return;
    }
    const cid = sessionStorage.getItem("sola_client_id") ?? "";
    const csec = sessionStorage.getItem("sola_client_secret") ?? "";
    if (!cid || !csec) return;
    setLoading(true);
    Promise.all([
      fetchSolaQuery<Record<string, unknown>>(cid, csec, GW_OAUTH_HISTORY_SQL),
      fetchSolaQuery<Record<string, unknown>>(cid, csec, SUSPICIOUS_GRANTS_SQL),
    ]).then(([histRes, suspRes]) => {
      setLoading(false);
      if (histRes.error) { setError(histRes.error); return; }
      setRows(histRes.rows.map((r) => {
        const src = String(r.source ?? "sign_in_only") as OAuthHistoryEntry["source"];
        return {
          app_name: String(r.app_name ?? ""),
          user_email: String(r.user_email ?? ""),
          first_authorized: String(r.first_authorized ?? ""),
          last_authorized: String(r.last_authorized ?? ""),
          auth_count: Number(r.auth_count ?? 1),
          client_type: String(r.client_type ?? "Web"),
          scope_group: String(r.scope_group ?? ""),
          source: src,
          one_time_only: src === "sign_in_only",
          suspicious: src === "dwd",
        };
      }));
      if (!suspRes.error && suspRes.rows.length) {
        setSuspiciousGrants(suspRes.rows.map((r) => ({
          app_name: String(r.app_name ?? ""),
          user_email: String(r.user_email ?? ""),
          grant_count: Number(r.grant_count ?? 1),
          first_seen: String(r.first_seen ?? ""),
          last_seen: String(r.last_seen ?? ""),
          scope_group: String(r.scope_group ?? ""),
        })));
      }
    });
  }, [isDemo]);

  const filtered = useMemo(() => {
    let list = rows;
    if (filter !== "all") list = list.filter((r) => r.source === filter);
    if (query) {
      const q = query.toLowerCase();
      list = list.filter((r) => r.app_name.toLowerCase().includes(q) || r.user_email.toLowerCase().includes(q));
    }
    return list;
  }, [rows, filter, query]);

  const counts = useMemo(() => ({
    active: rows.filter((r) => r.source === "active_token").length,
    pending: rows.filter((r) => r.source === "pending_sync").length,
    signIn: rows.filter((r) => r.source === "sign_in_only").length,
    dwd: rows.filter((r) => r.source === "dwd").length,
    total: new Set(rows.map((r) => r.app_name)).size,
  }), [rows]);

  const FILTERS: { key: FilterType; label: string; color?: string }[] = [
    { key: "all", label: "All" },
    { key: "active_token", label: "Active tokens" },
    { key: "pending_sync", label: "Pending sync" },
    { key: "sign_in_only", label: "Sign-in only" },
    { key: "dwd", label: "DWD service" },
  ];

  return (
    <div className="p-6 space-y-5 max-w-4xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <History size={18} className="text-blue-400" />
            OAuth History
          </h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
            Unified view: active tokens + audit log events — real-time audit, periodic snapshot
          </p>
        </div>
        <AuditStatusBar />
      </div>

      {/* Status explanation */}
      <div
        className="rounded-xl border px-4 py-3 text-xs space-y-2"
        style={{ background: "rgba(59,130,246,0.07)", borderColor: "rgba(59,130,246,0.22)", color: "var(--text-muted)" }}
      >
        <div className="flex items-center gap-2 text-white font-medium text-sm">
          <Info size={14} />
          What each status means
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <p>
            <span className="font-semibold" style={{ color: "#34d399" }}>Active token</span>
            {" "}— app holds a live persistent token (from Sola&apos;s <code className="text-white">googleworkspace_oauth_token</code> snapshot).
            Revoke at <a href="https://myaccount.google.com/permissions" target="_blank" rel="noreferrer" className="underline text-blue-400">myaccount.google.com/permissions</a>.
          </p>
          <p>
            <span className="font-semibold" style={{ color: "#93c5fd" }}>Pending sync</span>
            {" "}— audit log shows a grant with persistent scopes (Calendar, Drive, etc.) but Sola&apos;s token snapshot hasn&apos;t picked it up yet.
            The token exists in Google&apos;s store — <strong className="text-white">Sola&apos;s snapshot runs once a day (around 4 AM UTC)</strong>.
            Cal.com requested full Calendar access during its OAuth flow, so it appears here until the next snapshot.
          </p>
          <p>
            <span className="font-semibold" style={{ color: "#fbbf24" }}>Sign-in only</span>
            {" "}— the sign-in audit event recorded only identity scopes (openid + email + profile).
            xAI, OpenAI, Claude, Zapier, and <strong className="text-white">Koalendar</strong> fall here — their initial OAuth flow only asked for your email/profile.
            <strong className="text-white"> If you later granted Calendar or Drive access inside the app</strong>, that permission exists in Google&apos;s token store
            and will appear as <span style={{ color: "#34d399" }}>Active token</span> after Sola&apos;s next daily snapshot.
          </p>
          <p>
            <span className="font-semibold" style={{ color: "#a78bfa" }}>DWD service</span>
            {" "}— Domain-Wide Delegation service account (server-side impersonation). Tokens are ephemeral by design —
            the service authenticates, reads, and discards the token programmatically.
            <strong className="text-white"> This is Sola&apos;s own monitoring agent</strong> doing its daily scheduled reads of Gmail and Drive metadata.
            No user ever clicked "Allow" — an admin granted DWD on June 11.
          </p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-5 gap-2">
        {[
          { label: "Unique apps", value: counts.total, color: "#e2e8f0" },
          { label: "Active tokens", value: counts.active, color: "#34d399", border: "rgba(52,211,153,0.25)" },
          { label: "Pending sync", value: counts.pending, color: "#93c5fd", border: "rgba(96,165,250,0.25)" },
          { label: "Sign-in only", value: counts.signIn, color: "#fbbf24", border: "rgba(251,191,36,0.25)" },
          { label: "DWD service", value: counts.dwd, color: "#a78bfa", border: "rgba(139,92,246,0.25)" },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-xl border p-3 cursor-pointer"
            style={{
              background: "var(--surface)",
              borderColor: s.border ?? "var(--border)",
            }}
            onClick={() => {
              const fk = s.label === "Unique apps" ? "all"
                : s.label === "Active tokens" ? "active_token"
                : s.label === "Pending sync" ? "pending_sync"
                : s.label === "Sign-in only" ? "sign_in_only"
                : "dwd";
              setFilter(fk as FilterType);
            }}
          >
            <p className="text-xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* DWD info card — show when DWD entries present */}
      {(counts.dwd > 0 || isDemo) && (
        <div
          className="rounded-xl border px-4 py-3 text-xs space-y-1.5"
          style={{ background: "rgba(139,92,246,0.07)", borderColor: "rgba(139,92,246,0.3)" }}
        >
          <div className="flex items-center gap-2 font-semibold" style={{ color: "#a78bfa" }}>
            <ShieldAlert size={13} />
            DWD Service Account — Sola monitoring platform
          </div>
          <p style={{ color: "#c4b5fd" }}>
            The numeric client ID <code className="text-white">117307783761781461422</code> is Sola&apos;s own Domain-Wide Delegation
            service account. It runs <strong className="text-white">frequent automated jobs</strong> from AWS EC2 (<code>18.213.11.4</code>):
            reads <strong className="text-white">Admin Audit Reports</strong> (<code>admin.reports.audit.readonly</code>) and
            <strong className="text-white"> User Directory</strong> (<code>admin.directory.user.readonly</code>) to keep the
            dashboard&apos;s audit data fresh. Tokens are ephemeral — authenticate, read, discard. This is normal CASB behavior.
          </p>
          <p style={{ color: "#c4b5fd" }}>
            <strong className="text-white">Note:</strong> The DWD was set up on Jun 11 from IP <code>47.11.113.71</code> (India/Gujarat).
            If that wasn&apos;t you (or a teammate on VPN), verify who configured it in{" "}
            <a href="https://admin.google.com/ac/owl/domainwidedelegation" target="_blank" rel="noreferrer" className="underline text-purple-400">
              Google Admin → DWD settings
            </a>.
          </p>
        </div>
      )}

      {/* Suspicious grants table */}
      {suspiciousGrants.length > 0 && (
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "rgba(239,68,68,0.3)" }}>
          <div className="px-4 py-2 flex items-center gap-2 text-xs" style={{ background: "rgba(239,68,68,0.08)", color: "#f87171" }}>
            <AlertTriangle size={12} />
            Apps with repeated re-authorizations (2+ grants, no persistent token)
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--border)" }}>
                {["App / Client ID", "User", "Grant count", "Scope", "Last seen"].map((h) => (
                  <th key={h} className="px-3 py-2 text-left font-semibold" style={{ color: "var(--text-muted)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {suspiciousGrants.map((g, i) => (
                <tr key={i} style={{ borderTop: "1px solid var(--border)" }}>
                  <td className="px-3 py-2 font-mono text-white">{g.app_name}</td>
                  <td className="px-3 py-2" style={{ color: "#93c5fd" }}>{g.user_email}</td>
                  <td className="px-3 py-2 font-bold" style={{ color: g.grant_count > 5 ? "#f87171" : "#fbbf24" }}>{g.grant_count}</td>
                  <td className="px-3 py-2" style={{ color: SCOPE_COLORS[g.scope_group] ?? "#94a3b8" }}>{g.scope_group}</td>
                  <td className="px-3 py-2" style={{ color: "var(--text-muted)" }}>{formatDate(g.last_seen)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Filters + search */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative w-56">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-muted)" }} />
          <input
            type="text"
            placeholder="Search app or email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-lg text-sm border outline-none text-white"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          />
        </div>
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className="px-3 py-1.5 rounded-lg text-xs border transition-colors"
            style={{
              background: filter === key ? "var(--surface-2)" : "transparent",
              borderColor: filter === key ? "#3b82f6" : "var(--border)",
              color: filter === key ? "white" : "var(--text-muted)",
            }}
          >
            {label}
          </button>
        ))}
        {loading && <RefreshCw size={13} className="animate-spin text-blue-400 ml-2" />}
        <a
          href="https://myaccount.google.com/permissions"
          target="_blank"
          rel="noreferrer"
          className="ml-auto flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border"
          style={{ borderColor: "rgba(239,68,68,0.3)", color: "#f87171" }}
        >
          <ExternalLink size={11} />
          Revoke access
        </a>
      </div>

      {error && (
        <div className="rounded-lg border px-4 py-3 flex items-center gap-2 text-sm text-red-300"
          style={{ background: "rgba(239,68,68,0.08)", borderColor: "rgba(239,68,68,0.3)" }}>
          <AlertTriangle size={14} />
          {error}
        </div>
      )}

      {/* Main table */}
      <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--border)" }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: "var(--surface-2)", borderBottom: "1px solid var(--border)" }}>
              {["App", "User", "Last seen", "Count", "Scope", "Status"].map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((r, i) => (
              <tr
                key={`${r.app_name}-${r.user_email}-${i}`}
                style={{
                  borderBottom: "1px solid var(--border)",
                  background: r.source === "dwd"
                    ? "rgba(139,92,246,0.04)"
                    : r.source === "pending_sync"
                    ? "rgba(96,165,250,0.03)"
                    : i % 2 === 0 ? "var(--surface)" : "transparent",
                }}
              >
                <td className="px-4 py-3">
                  <span className="font-medium text-white">{r.app_name}</span>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{r.client_type}</p>
                </td>
                <td className="px-4 py-3 text-xs" style={{ color: "#93c5fd" }}>{r.user_email}</td>
                <td className="px-4 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
                  <p>{formatDate(r.last_authorized)}</p>
                  {r.first_authorized !== r.last_authorized && (
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>first: {formatDate(r.first_authorized)}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-center font-bold"
                  style={{ color: r.auth_count > 3 ? "#f87171" : r.auth_count > 1 ? "#fbbf24" : "var(--text-muted)" }}>
                  {r.auth_count}
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs font-mono" style={{ color: SCOPE_COLORS[r.scope_group] ?? "#94a3b8" }}>
                    {r.scope_group}
                  </span>
                </td>
                <td className="px-4 py-3"><SourceBadge source={r.source} /></td>
              </tr>
            ))}
            {filtered.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-sm" style={{ color: "var(--text-muted)" }}>
                  {rows.length === 0 ? "Run audit to load OAuth history" : "No results for this filter"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!isDemo && rows.length === 0 && !loading && (
        <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>
          Requires live Sola connection. Go to Overview → Re-run audit first.
        </p>
      )}
    </div>
  );
}

/* Demo data mirrors the real Sola live snapshot (token table synced 2026-06-14 04:00 UTC).
   Active-token apps: Calendly (calendar), Google Chrome (OAuthLogin), Notion (identity).
   Pending sync: Cal.com has calendar scope in audit log but no token yet → will appear after next sync.
   Sign-in only: Koalendar, xAI, OpenAI, Claude, Zapier — initial OAuth only requested identity scopes.
     Koalendar's full calendar/drive token will appear as active_token after the next Sola sync. */
const DEMO_HISTORY: OAuthHistoryEntry[] = [
  { app_name: "Calendly",  user_email: "admin@hashmarksecurity.com",    first_authorized: "2026-06-11T18:27:19", last_authorized: "2026-06-11T18:27:19", auth_count: 2, client_type: "Web",     scope_group: "calendar",                             source: "active_token", one_time_only: false },
  { app_name: "Google Chrome", user_email: "admin@hashmarksecurity.com",first_authorized: "2026-06-11T13:42:46", last_authorized: "2026-06-14T08:26:51", auth_count: 2, client_type: "Desktop", scope_group: "OAuthLogin",                            source: "active_token", one_time_only: false },
  { app_name: "Google Chrome", user_email: "sales@hashmarksecurity.com",first_authorized: "2026-06-11T13:46:16", last_authorized: "2026-06-11T13:46:16", auth_count: 1, client_type: "Desktop", scope_group: "OAuthLogin",                            source: "active_token", one_time_only: false },
  { app_name: "Notion",    user_email: "sales@hashmarksecurity.com",    first_authorized: "2026-06-11T18:24:27", last_authorized: "2026-06-11T18:24:27", auth_count: 1, client_type: "Web",     scope_group: "identity (openid + email + profile)",  source: "active_token", one_time_only: false },
  { app_name: "Notion",    user_email: "security@hashmarksecurity.com", first_authorized: "2026-06-11T18:25:51", last_authorized: "2026-06-11T18:25:51", auth_count: 1, client_type: "Web",     scope_group: "identity (openid + email + profile)",  source: "active_token", one_time_only: false },
  { app_name: "Cal.com",   user_email: "security@hashmarksecurity.com", first_authorized: "2026-06-14T08:47:29", last_authorized: "2026-06-14T08:47:29", auth_count: 1, client_type: "Web",     scope_group: "calendar",                             source: "pending_sync", one_time_only: false },
  { app_name: "Google Cloud Shell", user_email: "admin@hashmarksecurity.com", first_authorized: "2026-06-11T18:48:53", last_authorized: "2026-06-11T18:48:53", auth_count: 1, client_type: "Web", scope_group: "other",                            source: "pending_sync", one_time_only: false },
  { app_name: "Claude",    user_email: "security@hashmarksecurity.com", first_authorized: "2026-06-14T08:01:20", last_authorized: "2026-06-14T08:01:20", auth_count: 1, client_type: "Web",     scope_group: "identity (openid + email + profile)",  source: "sign_in_only", one_time_only: true },
  { app_name: "Koalendar", user_email: "sales@hashmarksecurity.com",    first_authorized: "2026-06-14T09:17:33", last_authorized: "2026-06-14T09:17:33", auth_count: 1, client_type: "Web",     scope_group: "identity (openid + email + profile)",  source: "sign_in_only", one_time_only: true },
  { app_name: "OpenAI",    user_email: "sales@hashmarksecurity.com",    first_authorized: "2026-06-14T08:00:22", last_authorized: "2026-06-14T08:00:22", auth_count: 1, client_type: "Web",     scope_group: "identity (openid + email + profile)",  source: "sign_in_only", one_time_only: true },
  { app_name: "xAI",       user_email: "sales@hashmarksecurity.com",    first_authorized: "2026-06-14T08:01:41", last_authorized: "2026-06-14T08:01:41", auth_count: 1, client_type: "Web",     scope_group: "identity (openid + email + profile)",  source: "sign_in_only", one_time_only: true },
  { app_name: "Zapier",    user_email: "sales@hashmarksecurity.com",    first_authorized: "2026-06-14T08:45:53", last_authorized: "2026-06-14T08:45:53", auth_count: 1, client_type: "Web",     scope_group: "identity (openid + email + profile)",  source: "sign_in_only", one_time_only: true },
  { app_name: "117307783761781461422", user_email: "admin@hashmarksecurity.com",    first_authorized: "2026-06-11T18:19:32", last_authorized: "2026-06-14T11:20:39", auth_count: 3600, client_type: "Web", scope_group: "admin.reports", source: "dwd", one_time_only: false, suspicious: false },
  { app_name: "117307783761781461422", user_email: "sales@hashmarksecurity.com",    first_authorized: "2026-06-11T18:19:32", last_authorized: "2026-06-14T04:46:42", auth_count: 8,    client_type: "Web", scope_group: "gmail", source: "dwd", one_time_only: false, suspicious: false },
  { app_name: "117307783761781461422", user_email: "security@hashmarksecurity.com", first_authorized: "2026-06-11T18:19:31", last_authorized: "2026-06-14T04:46:42", auth_count: 6,    client_type: "Web", scope_group: "gmail", source: "dwd", one_time_only: false, suspicious: false },
];

const DEMO_SUSPICIOUS: SuspiciousGrant[] = [];
