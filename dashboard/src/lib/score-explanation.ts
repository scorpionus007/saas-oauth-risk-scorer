import { extractAppHint } from "./search-engine";
import { scoreScopes } from "./scope-scoring";
import { DEMO_ORG_USERS } from "./sample-data";
import { getResearchProfileForApp, summarizeResearchFindings } from "./vendor-research";
import type { OAuthApp, UserExposure } from "./types";

export function wantsScoreExplanation(query: string): boolean {
  const q = query.toLowerCase();
  return (
    q.includes("score") ||
    q.includes("composite") ||
    q.includes("risk tier") ||
    q.includes("risk level") ||
    (q.includes("risk") && (q.includes("why") || q.includes("explain") || q.includes("how"))) ||
    (q.includes("permission") && (q.includes("why") || q.includes("score") || q.includes("risk"))) ||
    q.includes("why is") ||
    q.includes("explain the") ||
    q.includes("how is") && q.includes("scored")
  );
}

export function findAppForScoreQuery(query: string, apps: OAuthApp[]): OAuthApp | null {
  const hint = extractAppHint(query);
  if (hint) {
    const match = apps.find((a) => a.app_name.toLowerCase().includes(hint.toLowerCase()));
    if (match) return match;
  }
  const q = query.toLowerCase();
  return apps.find((a) => q.includes(a.app_name.toLowerCase())) ?? null;
}

export function estimateOrgUsers(users: UserExposure[], apps: OAuthApp[]): number {
  const fromComposite = apps.find((a) => a.composite?.org_user_count)?.composite?.org_user_count;
  if (fromComposite && fromComposite > 0) return fromComposite;
  const fromUsers = new Set(users.map((u) => u.user_email)).size;
  if (fromUsers > 1) return fromUsers;
  return DEMO_ORG_USERS;
}

export function explainAppScore(app: OAuthApp, orgUserCount?: number): string {
  const c = app.composite;
  if (!c) {
    const { entries, total } = scoreScopes(app.scopes);
    const scopeLines = entries.map((e) => `  • ${e.label} (+${e.points}) — ${e.reason}`).join("\n");
    return `${app.app_name} — permission-only score (vendor research pending)

Permission raw: ${total} (sum of OAuth scope points)
${scopeLines}

Composite score not yet computed — run full audit for vendor × permission scoring.`;
  }

  const orgUsers = c.org_user_count ?? orgUserCount ?? 250;
  const multiplier = (2.0 - c.vendor_trust / 100).toFixed(2);
  const { entries } = scoreScopes(app.scopes);
  const scopeLines = entries
    .map((e) => `  • ${e.label} (+${e.points}) — ${e.reason}`)
    .join("\n");

  const research = getResearchProfileForApp(app.app_name);
  const researchLines = research ? summarizeResearchFindings(research) : [];

  const lines = [
    `${app.app_name} (Google Workspace) — ${c.risk_tier} tier`,
    `Composite score: ${c.composite_score}`,
    "",
    "FORMULA",
    "  composite = effective_permission + exposure_points + context_modifiers",
    "",
    "1) PERMISSIONS (what the token can do)",
    `  permission_raw = ${c.permission_raw}  ← sum of granted OAuth scope risk points`,
    scopeLines || "  • (no scopes listed)",
    `  Scopes directly drive permission_raw — broader scopes (Gmail full, Drive write) score higher.`,
    "",
    "2) VENDOR REPUTATION (who receives the token)",
    `  vendor_trust = ${c.vendor_trust}/100 (${c.vendor_tier})`,
    `  vendor_multiplier = 2.0 − (trust/100) = ${multiplier}`,
    `  effective_permission = ${c.permission_raw} × ${multiplier} = ${c.effective_permission}`,
    `  Lower vendor trust amplifies permission risk — unknown/typosquat vendors score higher.`,
  ];

  if (researchLines.length) {
    lines.push(`  Research: ${researchLines.join(" · ")}`);
  }
  if (c.research_status === "PENDING_RESEARCH") {
    lines.push("  ⚠ Vendor research pending — trust may change after due diligence.");
  }

  lines.push(
    "",
    "3) ORGANIZATIONAL EXPOSURE (how many users granted access)",
    `  exposure_points = min(8, (${app.authorized_users} users / ${orgUsers} org users) × 8) = ${c.exposure_points}`,
    "",
    "4) CONTEXT MODIFIERS",
    `  context_modifiers = ${c.context_modifiers}`,
  );

  if (c.modifier_breakdown.length) {
    c.modifier_breakdown.forEach((m) => lines.push(`  • ${m}`));
  } else {
    lines.push("  • (none)");
  }

  lines.push(
    "",
    "FINAL",
    `  ${c.effective_permission} + ${c.exposure_points} + ${c.context_modifiers} = ${c.composite_score}`,
    `  Risk tier: ${c.risk_tier} (Critical ≥20, High ≥14, Medium ≥8, Low <8)`,
    `  Reputation: ${c.reputation_status}`,
    `  Action: ${app.recommended_action}`,
  );

  if (c.alert_suppressed) {
    lines.push("  Alerts suppressed — org-approved allowlist.");
  }

  return lines.join("\n");
}

export function buildScoreExploreQuestion(query: string, app: OAuthApp | null): string {
  const scoreBlock = app?.composite
    ? `
Include these verified composite parameters in your answer:
- app: ${app.app_name}
- permission_raw: ${app.composite.permission_raw} (from OAuth scopes: ${app.scopes.join("; ")})
- vendor_trust: ${app.composite.vendor_trust}/100
- effective_permission: ${app.composite.effective_permission}
- exposure_points: ${app.composite.exposure_points}
- context_modifiers: ${app.composite.context_modifiers}
- composite_score: ${app.composite.composite_score}
- risk_tier: ${app.composite.risk_tier}
- modifiers: ${app.composite.modifier_breakdown.join("; ") || "none"}`
    : `
Explain using: composite = permission_raw × (2 − vendor_trust/100) + exposure + context_modifiers.
Always break down: (1) permissions/scopes, (2) vendor trust, (3) user exposure, (4) context modifiers.`;

  return `${query}
${scoreBlock}
Answer must cite all four score components. Do not give permission-only answers.`;
}
