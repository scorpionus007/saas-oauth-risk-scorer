"use client";

import { useState } from "react";

import { Sparkles } from "lucide-react";

import { RiskBadge } from "@/components/RiskBadge";

import { PlatformBadge } from "@/components/PlatformBadge";

import { ScoreBreakdown } from "@/components/ScoreBreakdown";

import { AuditStatusBar } from "@/components/AuditStatusBar";

import { useAuditData } from "@/hooks/AuditDataProvider";

import { fetchSolaExplore, fetchSolaQuery } from "@/lib/audit-api";

import {
  buildGwMultiAppSql,
  buildGwUsersByAppSql,
  extractAllAppHints,
  extractAppHint,
  formatSqlSearchAnswer,
  wantsUserEmails,
} from "@/lib/search-engine";

import {

  buildScoreExploreQuestion,

  estimateOrgUsers,

  explainAppScore,

  findAppForScoreQuery,

  wantsScoreExplanation,

} from "@/lib/score-explanation";

import { shortenScope } from "@/lib/utils";

import type { OAuthApp } from "@/lib/types";



const QUICK_SEARCHES = [

  "Why is Notionn scored Critical?",

  "Explain Notion risk score",

  "Which email has given access to Notion?",

  "Where does Gmail access exist?",

  "Which users authorized Critical apps?",

];



type SearchResult = { type: string; label: string; detail: string; app?: OAuthApp };



export default function SearchPage() {

  const { isDemo, apps, scopes, users, orgUserCount } = useAuditData();

  const [query, setQuery] = useState("");

  const [results, setResults] = useState<SearchResult[] | null>(null);

  const [scoreAnswer, setScoreAnswer] = useState<string | null>(null);

  const [scoreApp, setScoreApp] = useState<OAuthApp | null>(null);

  const [mcpAnswer, setMcpAnswer] = useState<string | null>(null);

  const [mcpSource, setMcpSource] = useState<"sql" | "explore" | null>(null);

  const [searching, setSearching] = useState(false);

  const [error, setError] = useState<string | null>(null);



  const orgUsers = orgUserCount;



  function runLocalSearch(sq: string): SearchResult[] {

    const lq = sq.toLowerCase();

    const local: SearchResult[] = [];

    const appHint = extractAppHint(sq);



    if (wantsScoreExplanation(sq)) {

      const app = findAppForScoreQuery(sq, apps);

      if (app) {

        local.push({

          type: "score",

          label: `${app.app_name} — ${app.risk_tier}`,

          detail: `Composite ${app.risk_score} · Permissions ${app.composite?.permission_raw ?? "?"} · Vendor trust ${app.composite?.vendor_trust ?? "?"}`,

          app,

        });

      }

    }



    if (lq.includes("gmail") || lq.includes("mail")) {

      scopes

        .filter((s) => s.scope_category.toLowerCase().includes("gmail") || s.scope.includes("mail"))

        .forEach((s) =>

          local.push({ type: "scope", label: s.scope_category, detail: `${s.app_name} · ${s.users_with_scope} users` })

        );

      apps

        .filter((a) => a.scopes.some((sc) => sc.includes("mail")))

        .forEach((a) => local.push({ type: "app", label: a.app_name, detail: a.recommended_action, app: a }));

    }



    if (lq.includes("critical")) {

      apps

        .filter((a) => a.risk_tier === "Critical")

        .forEach((a) => local.push({ type: "app", label: a.app_name, detail: `Composite ${a.risk_score} · perm raw ${a.composite?.permission_raw ?? "?"}`, app: a }));

    }



    if (appHint && (wantsUserEmails(sq) || lq.includes(appHint))) {
      users
        .filter((u) => u.app_name.toLowerCase().includes(appHint.toLowerCase()))
        .forEach((u) =>
          local.push({
            type: "user",
            label: u.user_email,
            detail: `Authorized ${u.app_name} · ${u.scopes_granted.length} permission(s)`,
          })
        );
    }



    if (appHint) {

      apps

        .filter((a) => a.app_name.toLowerCase().includes(appHint.toLowerCase()))

        .forEach((a) => {

          if (!local.some((r) => r.type === "app" && r.label === a.app_name)) {

            local.push({ type: "app", label: a.app_name, detail: a.recommended_action, app: a });

          }

        });

    }



    if (local.length === 0) {

      apps

        .filter((a) => a.app_name.toLowerCase().includes(lq))

        .forEach((a) => local.push({ type: "app", label: a.app_name, detail: a.recommended_action, app: a }));

      users

        .filter((u) => u.user_email.toLowerCase().includes(lq))

        .forEach((u) => local.push({ type: "user", label: u.user_email, detail: `Authorized ${u.app_name}` }));

    }



    return local;

  }



  async function handleSearch(q?: string) {

    const sq = (q ?? query).trim();

    if (!sq) return;

    setQuery(sq);

    setSearching(true);

    setError(null);

    setMcpAnswer(null);

    setMcpSource(null);

    setScoreAnswer(null);

    setScoreApp(null);



    const local = runLocalSearch(sq);

    setResults(local);



    const isScoreQuery = wantsScoreExplanation(sq);

    const scoreTarget = findAppForScoreQuery(sq, apps);



    if (isScoreQuery && scoreTarget) {

      setScoreAnswer(explainAppScore(scoreTarget, orgUsers));

      setScoreApp(scoreTarget);

    } else if (isScoreQuery && !scoreTarget) {

      setScoreAnswer(

        "Could not match an app name in your question. Try: \"Explain Notion risk score\" or \"Why is Notionn scored Critical?\""

      );

    }



    if (!isDemo) {

      const clientId = sessionStorage.getItem("sola_client_id");

      const clientSecret = sessionStorage.getItem("sola_client_secret");

      if (clientId && clientSecret && clientId !== "demo") {

        const appHint = extractAppHint(sq);
        const allAppHints = extractAllAppHints(sq);

        const useSql = (appHint || allAppHints.length > 0) && (wantsUserEmails(sq) || (appHint ? sq.toLowerCase().includes(appHint) : true)) && !isScoreQuery;



        if (useSql) {
          // Use multi-app SQL when query mentions multiple apps (e.g. "calendly and notion")
          const gwSql = allAppHints.length > 1
            ? buildGwMultiAppSql(allAppHints)
            : buildGwUsersByAppSql(appHint ?? allAppHints[0] ?? "");

          const { rows, error: sqlErr } = await fetchSolaQuery(clientId, clientSecret, gwSql);

          if (!sqlErr && rows.length > 0) {

            setMcpAnswer(formatSqlSearchAnswer(rows, sq));

            setMcpSource("sql");

          } else if (sqlErr) {

            setError(sqlErr);

          } else {

            const exploreQ = isScoreQuery ? buildScoreExploreQuestion(sq, scoreTarget) : sq;

            const { answer, error: exploreErr } = await fetchSolaExplore(clientId, clientSecret, exploreQ);

            if (exploreErr) setError(exploreErr);

            else if (answer) {

              setMcpAnswer(answer);

              setMcpSource("explore");

            }

          }

        } else {

          const exploreQ = isScoreQuery ? buildScoreExploreQuestion(sq, scoreTarget) : sq;

          const { answer, error: exploreErr } = await fetchSolaExplore(clientId, clientSecret, exploreQ);

          if (exploreErr) setError(exploreErr);

          else if (answer && !isScoreQuery) {

            setMcpAnswer(answer);

            setMcpSource("explore");

          }

        }

      }

    }



    setSearching(false);

  }



  return (

    <div className="p-6 space-y-6 max-w-4xl">

      <div className="flex items-start justify-between gap-4 flex-wrap">

        <div>

          <h1 className="text-xl font-bold text-white">OAuth Search &amp; Score AI</h1>

          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>

            Ask about permissions, users, or risk scores — answers cite all four score components

          </p>

        </div>

        <AuditStatusBar />

      </div>



      <div

        className="rounded-xl border px-4 py-3 text-xs"

        style={{ background: "var(--surface-2)", borderColor: "var(--border)", color: "var(--text-muted)" }}

      >

        <span className="text-white font-medium">Composite score</span> ={" "}

        <span style={{ color: "#f87171" }}>permissions</span> ×{" "}

        <span style={{ color: "#60a5fa" }}>vendor trust</span> +{" "}

        <span style={{ color: "#a78bfa" }}>user exposure</span> +{" "}

        <span style={{ color: "#fbbf24" }}>context modifiers</span>

      </div>



      <div className="relative">

        <Sparkles size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400" />

        <input

          type="text"

          value={query}

          onChange={(e) => setQuery(e.target.value)}

          onKeyDown={(e) => e.key === "Enter" && void handleSearch()}

          placeholder="Why is Notionn scored Critical?"

          className="w-full pl-11 pr-28 py-3.5 rounded-xl text-sm border outline-none text-white"

          style={{ background: "var(--surface)", borderColor: "var(--border)" }}

        />

        <button

          onClick={() => void handleSearch()}

          disabled={!query || searching}

          className="absolute right-3 top-1/2 -translate-y-1/2 px-4 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40"

          style={{ background: "#2563eb" }}

        >

          {searching ? "Searching…" : "Ask"}

        </button>

      </div>



      {!results && (

        <div className="flex flex-wrap gap-2">

          {QUICK_SEARCHES.map((qs) => (

            <button

              key={qs}

              onClick={() => void handleSearch(qs)}

              className="px-3 py-1.5 rounded-lg text-xs border"

              style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}

            >

              {qs}

            </button>

          ))}

        </div>

      )}



      {scoreAnswer && (

        <div

          className="rounded-xl border p-4 space-y-4"

          style={{ background: "rgba(34,197,94,0.06)", borderColor: "rgba(34,197,94,0.25)" }}

        >

          <p className="text-xs font-semibold text-emerald-400">Risk Scorer Analysis — all parameters</p>

          <pre className="text-sm whitespace-pre-wrap font-sans" style={{ color: "#e2e8f0" }}>

            {scoreAnswer}

          </pre>

          {scoreApp?.composite && (

            <ScoreBreakdown app={scoreApp} orgUserCount={orgUsers} />

          )}

        </div>

      )}



      {mcpAnswer && (

        <div

          className="rounded-xl border p-4"

          style={{ background: "rgba(59,130,246,0.08)", borderColor: "rgba(59,130,246,0.25)" }}

        >

          <p className="text-xs font-semibold text-blue-400 mb-2">

            Sola MCP {mcpSource === "sql" ? "execute_sql" : "explore_data"}

          </p>

          <p className="text-sm whitespace-pre-wrap" style={{ color: "#e2e8f0" }}>

            {mcpAnswer}

          </p>

        </div>

      )}



      {error && <p className="text-sm text-red-400">{error}</p>}



      {results && (

        <div className="space-y-3">

          <p className="text-sm text-white">

            {results.length} local result{results.length !== 1 ? "s" : ""}

          </p>

          {results.map((r, i) => (

            <div

              key={i}

              className="rounded-xl border p-4"

              style={{ background: "var(--surface)", borderColor: "var(--border)" }}

            >

              <p className="text-xs uppercase mb-1" style={{ color: "var(--text-muted)" }}>

                {r.type}

              </p>

              <p className="font-semibold text-white">{r.label}</p>

              <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>

                {r.detail}

              </p>

              {r.app && (

                <div className="flex gap-2 mt-2 flex-wrap items-center">

                  <RiskBadge tier={r.app.risk_tier} />

                  <PlatformBadge platform={r.app.platform} />

                  {r.app.composite && (

                    <span className="text-xs" style={{ color: "var(--text-muted)" }}>

                      perm {r.app.composite.permission_raw} · trust {r.app.composite.vendor_trust} · composite {r.app.composite.composite_score}

                    </span>

                  )}

                  {r.app.scopes[0] && (

                    <span className="text-xs font-mono" style={{ color: "#93c5fd" }}>

                      {shortenScope(r.app.scopes[0])}

                    </span>

                  )}

                </div>

              )}

            </div>

          ))}

        </div>

      )}

    </div>

  );

}


