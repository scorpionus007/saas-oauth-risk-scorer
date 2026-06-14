import type {
  AuditStats,
  OAuthApp,
  RecentApp,
  RiskTier,
  ScopeEntry,
  UserExposure,
} from "./types";
import { isWithinRecentDays } from "./utils";

function asString(v: unknown, fallback = ""): string {
  if (v == null) return fallback;
  return String(v);
}

function asNumber(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function parseOrgUserCount(rows: Record<string, unknown>[], fallback: number): number {
  if (rows.length === 0) return fallback;
  const count = asNumber(rows[0].org_user_count ?? rows[0].count ?? rows[0].org_member_count, 0);
  return count > 0 ? count : fallback;
}

function parseScopes(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return val ? [val] : [];
    }
  }
  return [];
}

function asRiskTier(v: unknown): RiskTier {
  const s = asString(v, "Low");
  if (s === "Critical" || s === "High" || s === "Medium" || s === "Low") return s;
  return "Low";
}

function classifyScope(scope: string): { category: string; risk: RiskTier } {
  if (scope.includes("mail.google.com") || scope.includes("admin.directory")) {
    return { category: "Gmail / Admin SDK", risk: "Critical" };
  }
  if (scope.includes("auth/drive") && !scope.includes("readonly")) {
    return { category: "Drive Full Access", risk: "Critical" };
  }
  if (scope.includes("gmail.modify") || scope.includes("gmail.compose")) {
    return { category: "Gmail Modify", risk: "High" };
  }
  if (scope.includes("readonly")) {
    return { category: "Read-Only Access", risk: "Medium" };
  }
  if (scope.includes("openid") || scope.includes("profile") || scope.includes("email")) {
    return { category: "Basic Identity", risk: "Low" };
  }
  return { category: "Other", risk: "Medium" };
}

export function transformGwApps(
  rows: Record<string, unknown>[],
  scopeRows: Record<string, unknown>[] = []
): OAuthApp[] {
  const scopeMap = new Map<string, string[]>();
  for (const r of scopeRows) {
    const key = `${asString(r.app_name)}::${asString(r.client_id)}`;
    scopeMap.set(key, parseScopes(r.scopes ?? r.all_scopes));
  }

  return rows.map((r) => {
    const key = `${asString(r.app_name)}::${asString(r.client_id)}`;
    return {
      app_name: asString(r.app_name, "Unknown"),
      client_id: asString(r.client_id),
      platform: "Google Workspace" as const,
      authorized_users: asNumber(r.authorized_users),
      risk_score: asNumber(r.raw_score ?? r.risk_score),
      risk_tier: asRiskTier(r.risk_tier),
      scopes: scopeMap.get(key) ?? parseScopes(r.all_scopes ?? r.scopes),
      last_authorized: asString(r.last_authorized_at ?? r.last_authorized),
      first_authorized: asString(r.first_authorized_at ?? r.first_authorized),
      recommended_action: asString(r.recommended_action, "Review access"),
    };
  });
}

export function buildStats(apps: OAuthApp[], recent: RecentApp[]): AuditStats {
  const critical = apps.filter((a) => a.risk_tier === "Critical");
  return {
    total_apps: apps.length,
    critical_count: critical.length,
    high_count: apps.filter((a) => a.risk_tier === "High").length,
    medium_count: apps.filter((a) => a.risk_tier === "Medium").length,
    low_count: apps.filter((a) => a.risk_tier === "Low").length,
    users_exposed_to_critical: critical.reduce((sum, a) => sum + (a.authorized_users || 0), 0),
    new_apps_30d: recent.length,
  };
}

export function transformUsers(rows: Record<string, unknown>[]): UserExposure[] {
  return rows.map((r) => ({
    user_email: asString(r.user_email),
    platform: "Google Workspace" as const,
    app_name: asString(r.app_name),
    scopes_granted: parseScopes(r.scopes_granted ?? r.scopes),
    last_authorized: asString(r.last_authorized ?? r.last_authorized_at),
    scope_count: asNumber(r.scope_count, parseScopes(r.scopes_granted ?? r.scopes).length),
    org_role: r.org_role ? asString(r.org_role) : undefined,
    exposure_type: "oauth_grant" as const,
  }));
}

export function transformScopes(rows: Record<string, unknown>[]): ScopeEntry[] {
  return rows.map((r) => {
    const scope = asString(r.scope);
    const { category, risk } = classifyScope(scope);
    return {
      scope,
      scope_category: category,
      scope_risk: risk,
      app_name: asString(r.app_name),
      users_with_scope: asNumber(r.users_with_scope),
      affected_users: [],
    };
  });
}

export function transformRecent(rows: Record<string, unknown>[], apps: OAuthApp[]): RecentApp[] {
  return rows
    .map((r) => {
      const appName = asString(r.app_name);
      const firstSeen = asString(r.first_seen);
      const lastSeen = asString(r.last_seen ?? r.first_seen);
      const app = apps.find((a) => a.app_name === appName);
      const scopesFromQuery = parseScopes(r.scopes_sample);
      return {
        platform: "Google Workspace" as const,
        app_name: appName,
        first_seen: firstSeen,
        last_seen: lastSeen,
        users_authorized: r.users_authorized == null ? null : asNumber(r.users_authorized),
        scopes: app?.scopes.length ? app.scopes : scopesFromQuery,
      };
    })
    .filter((r) => isWithinRecentDays(r.last_seen) || isWithinRecentDays(r.first_seen))
    .sort((a, b) => new Date(b.last_seen ?? "").getTime() - new Date(a.last_seen ?? "").getTime());
}
