"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getSuppressedApps,
  suppressKey,
  saveSuppressedApps,
} from "@/lib/local-allowlist";
import { fetchSolaQuery } from "@/lib/audit-api";
import {
  GW_ORG_USER_COUNT_SQL,
  GW_RISK_SCORER_SQL,
  GW_SCOPES_BY_APP_SQL,
  RECENT_APPS_SQL,
  SCOPES_SEARCH_SQL,
  USERS_BY_APP_SQL,
} from "@/lib/queries";
import {
  DEMO_ORG_USERS,
  SAMPLE_APPS,
  SAMPLE_RECENT,
  SAMPLE_SCOPES,
  SAMPLE_STATS,
  SAMPLE_USERS,
} from "@/lib/sample-data";
import { enrichAppsWithCompositeScore } from "@/lib/reputation-engine";
import {
  buildStats,
  transformGwApps,
  transformRecent,
  transformScopes,
  transformUsers,
  parseOrgUserCount,
} from "@/lib/transformers";
import type {
  AuditStats,
  OAuthApp,
  RecentApp,
  ScopeEntry,
  UserExposure,
} from "@/lib/types";

interface AuditDataContextValue {
  isDemo: boolean;
  loading: boolean;
  error: string | null;
  lastAudit: string | null;
  stats: AuditStats;
  apps: OAuthApp[];
  users: UserExposure[];
  scopes: ScopeEntry[];
  recent: RecentApp[];
  orgUserCount: number;
  refresh: () => Promise<void>;
  suppressedApps: Set<string>;
  isSuppressed: (appName: string, platform: string) => boolean;
  toggleSuppress: (appName: string, platform: string) => void;
}

const AuditDataContext = createContext<AuditDataContextValue | null>(null);

export function AuditDataProvider({ children }: { children: React.ReactNode }) {
  const [isDemo, setIsDemo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAudit, setLastAudit] = useState<string | null>(null);
  const [stats, setStats] = useState<AuditStats>(SAMPLE_STATS);
  const [apps, setApps] = useState<OAuthApp[]>(SAMPLE_APPS);
  const [users, setUsers] = useState<UserExposure[]>(SAMPLE_USERS);
  const [scopes, setScopes] = useState<ScopeEntry[]>(SAMPLE_SCOPES);
  const [recent, setRecent] = useState<RecentApp[]>(SAMPLE_RECENT);
  const [orgUserCount, setOrgUserCount] = useState(DEMO_ORG_USERS);
  const [suppressedApps, setSuppressedApps] = useState<Set<string>>(new Set());

  useEffect(() => {
    setSuppressedApps(getSuppressedApps());
  }, []);

  const isSuppressed = useCallback(
    (appName: string, platform: string) =>
      suppressedApps.has(suppressKey(appName, platform)),
    [suppressedApps]
  );

  const toggleSuppress = useCallback((appName: string, platform: string) => {
    const key = suppressKey(appName, platform);
    setSuppressedApps((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      saveSuppressedApps(next);
      return next;
    });
  }, []);

  const loadLive = useCallback(async (clientId: string, clientSecret: string) => {
    setLoading(true);
    setError(null);

    const [gwRes, scopeRes, userRes, scopeSearchRes, recentRes, orgCountRes] = await Promise.all([
      fetchSolaQuery(clientId, clientSecret, GW_RISK_SCORER_SQL),
      fetchSolaQuery(clientId, clientSecret, GW_SCOPES_BY_APP_SQL),
      fetchSolaQuery(clientId, clientSecret, USERS_BY_APP_SQL),
      fetchSolaQuery(clientId, clientSecret, SCOPES_SEARCH_SQL),
      fetchSolaQuery(clientId, clientSecret, RECENT_APPS_SQL),
      fetchSolaQuery(clientId, clientSecret, GW_ORG_USER_COUNT_SQL),
    ]);

    const results = [
      { name: "GW apps", res: gwRes },
      { name: "GW scopes", res: scopeRes },
      { name: "GW users", res: userRes },
      { name: "Scope search", res: scopeSearchRes },
      { name: "Recent activity", res: recentRes },
      { name: "GW org size", res: orgCountRes },
    ];

    const errors = results.map(({ name, res }) => (res.error ? `${name}: ${res.error}` : null)).filter(Boolean);

    if (errors.length >= 4) {
      setError(errors[0] ?? "Failed to load data from Sola MCP");
      setLoading(false);
      return;
    }

    const gwApps = transformGwApps(gwRes.rows, scopeRes.rows);
    const userData = transformUsers(userRes.rows);
    const oauthUserCount = Math.max(new Set(userData.map((u) => u.user_email)).size, 1);
    const resolvedGwUsers = parseOrgUserCount(orgCountRes.rows, oauthUserCount);
    const allApps = enrichAppsWithCompositeScore(gwApps, { gw: resolvedGwUsers });
    const scopeData = transformScopes(scopeSearchRes.rows);
    const recentData = transformRecent(recentRes.rows, allApps);
    const auditStats = buildStats(allApps, recentData);

    setApps(allApps);
    setUsers(userData);
    setScopes(scopeData);
    setRecent(recentData);
    setStats(auditStats);
    setOrgUserCount(resolvedGwUsers);
    setLastAudit(new Date().toLocaleString());
    setLoading(false);

    if (errors.length > 0) {
      setError(`Partial load: ${errors.join("; ")}`);
    }
  }, []);

  const refresh = useCallback(async () => {
    const clientId = sessionStorage.getItem("sola_client_id");
    const clientSecret = sessionStorage.getItem("sola_client_secret");
    if (!clientId || !clientSecret || clientId === "demo") {
      setIsDemo(true);
      setStats(SAMPLE_STATS);
      setApps(SAMPLE_APPS);
      setUsers(SAMPLE_USERS);
      setScopes(SAMPLE_SCOPES);
      setRecent(SAMPLE_RECENT);
      setOrgUserCount(DEMO_ORG_USERS);
      setLastAudit(null);
      setError(null);
      return;
    }
    setIsDemo(false);
    await loadLive(clientId, clientSecret);
  }, [loadLive]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      isDemo,
      loading,
      error,
      lastAudit,
      stats,
      apps,
      users,
      scopes,
      recent,
      orgUserCount,
      refresh,
      suppressedApps,
      isSuppressed,
      toggleSuppress,
    }),
    [isDemo, loading, error, lastAudit, stats, apps, users, scopes, recent, orgUserCount, refresh, suppressedApps, isSuppressed, toggleSuppress]
  );

  return <AuditDataContext.Provider value={value}>{children}</AuditDataContext.Provider>;
}

export function useAuditData(): AuditDataContextValue {
  const ctx = useContext(AuditDataContext);
  if (!ctx) throw new Error("useAuditData must be used within AuditDataProvider");
  return ctx;
}
