"use client";

import { RiskBadge } from "./RiskBadge";
import { scoreScopes } from "@/lib/scope-scoring";
import { getResearchProfileForApp, summarizeResearchFindings } from "@/lib/vendor-research";
import { shortenScope } from "@/lib/utils";
import type { OAuthApp } from "@/lib/types";

const PILLAR_COLORS = {
  permission: "#f87171",
  vendor: "#60a5fa",
  exposure: "#a78bfa",
  context: "#fbbf24",
};

interface ScoreBreakdownProps {
  app: OAuthApp;
  orgUserCount?: number;
  compact?: boolean;
}

export function ScoreBreakdown({ app, orgUserCount, compact = false }: ScoreBreakdownProps) {
  const c = app.composite;
  if (!c) return null;

  const orgUsers = c.org_user_count ?? orgUserCount ?? 250;
  const multiplier = (2.0 - c.vendor_trust / 100).toFixed(2);
  const exposurePct =
    app.authorized_users > 0 && orgUsers > 0
      ? Math.round((app.authorized_users / orgUsers) * 1000) / 10
      : 0;
  const exposureFormula =
    app.authorized_users > 0 && orgUsers > 0
      ? `min(8, (${app.authorized_users}/${orgUsers}) × 8) = ${c.exposure_points}`
      : null;
  const { entries } = scoreScopes(app.scopes);
  const research = getResearchProfileForApp(app.app_name);
  const researchSummary = research ? summarizeResearchFindings(research) : [];

  if (compact) {
    return (
      <div className="text-xs space-y-1" style={{ color: "var(--text-muted)" }}>
        <p>
          <span style={{ color: PILLAR_COLORS.permission }}>Permissions {c.permission_raw}</span>
          {" × "}
          <span style={{ color: PILLAR_COLORS.vendor }}>vendor {multiplier}</span>
          {" + "}
          <span style={{ color: PILLAR_COLORS.exposure }}>exposure {c.exposure_points}</span>
          {" + "}
          <span style={{ color: PILLAR_COLORS.context }}>context {c.context_modifiers}</span>
          {" = "}
          <span className="text-white font-bold">{c.composite_score}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
            Composite risk score
          </p>
          <p className="text-3xl font-bold text-white">
            {c.composite_score}
            <span className="text-base font-normal ml-2" style={{ color: "var(--text-muted)" }}>
              = effective_permission + exposure + context
            </span>
          </p>
        </div>
        <RiskBadge tier={c.risk_tier} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-lg border p-3" style={{ borderColor: `${PILLAR_COLORS.permission}40`, background: `${PILLAR_COLORS.permission}08` }}>
          <p className="text-xs font-semibold mb-1" style={{ color: PILLAR_COLORS.permission }}>
            1 — Permissions (OAuth scopes)
          </p>
          <p className="text-lg font-bold text-white">{c.permission_raw} pts</p>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            Sum of scope risk points — what the token can access
          </p>
          <ul className="mt-2 space-y-1">
            {entries.map((e, i) => (
              <li key={i} className="text-xs flex justify-between gap-2">
                <span className="text-white">{e.label}</span>
                <span style={{ color: PILLAR_COLORS.permission }}>+{e.points}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border p-3" style={{ borderColor: `${PILLAR_COLORS.vendor}40`, background: `${PILLAR_COLORS.vendor}08` }}>
          <p className="text-xs font-semibold mb-1" style={{ color: PILLAR_COLORS.vendor }}>
            2 — Vendor reputation
          </p>
          <p className="text-lg font-bold text-white">
            {c.vendor_trust}/100 <span className="text-sm font-normal">({c.vendor_tier})</span>
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            Multiplier {multiplier} → effective permission{" "}
            <span className="text-white font-medium">{c.effective_permission}</span>
          </p>
          <p className="text-xs mt-2 font-mono" style={{ color: "#93c5fd" }}>
            {c.permission_raw} × {multiplier} = {c.effective_permission}
          </p>
          {researchSummary.length > 0 && (
            <p className="text-xs mt-2" style={{ color: "#93c5fd" }}>
              {researchSummary.join(" · ")}
            </p>
          )}
          {c.research_status === "PENDING_RESEARCH" && (
            <p className="text-xs mt-1 text-amber-400">Vendor research required</p>
          )}
        </div>

        <div className="rounded-lg border p-3" style={{ borderColor: `${PILLAR_COLORS.exposure}40`, background: `${PILLAR_COLORS.exposure}08` }}>
          <p className="text-xs font-semibold mb-1" style={{ color: PILLAR_COLORS.exposure }}>
            3 — User exposure
          </p>
          <p className="text-lg font-bold text-white">
            {c.exposure_points >= 0 ? "+" : ""}
            {c.exposure_points}
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            {app.authorized_users > 0
              ? `${app.authorized_users} of ${orgUsers} org users (${exposurePct}% of org)`
              : "No active user grants recorded"}
          </p>
          {exposureFormula && (
            <p className="text-xs mt-2 font-mono" style={{ color: "#93c5fd" }}>
              {exposureFormula}
            </p>
          )}
        </div>

        <div className="rounded-lg border p-3" style={{ borderColor: `${PILLAR_COLORS.context}40`, background: `${PILLAR_COLORS.context}08` }}>
          <p className="text-xs font-semibold mb-1" style={{ color: PILLAR_COLORS.context }}>
            4 — Context modifiers
          </p>
          <p className="text-lg font-bold text-white">
            {c.context_modifiers >= 0 ? "+" : ""}
            {c.context_modifiers}
          </p>
          {c.modifier_breakdown.length > 0 ? (
            <ul className="mt-2 space-y-0.5">
              {c.modifier_breakdown.map((m, i) => (
                <li key={i} className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {m}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
              No additional context signals
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {app.scopes.map((s, i) => (
          <span
            key={i}
            className="text-xs font-mono px-2 py-0.5 rounded"
            style={{ background: "var(--surface)", color: "#93c5fd" }}
            title={s}
          >
            {shortenScope(s)}
          </span>
        ))}
      </div>
    </div>
  );
}
