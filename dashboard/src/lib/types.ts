export type RiskTier = "Critical" | "High" | "Medium" | "Low";

export interface OAuthApp {
  app_name: string;
  client_id: string;
  platform: "Google Workspace" | "GitHub";
  authorized_users: number;
  risk_score: number;
  risk_tier: RiskTier;
  scopes: string[];
  last_authorized: string;
  first_authorized: string;
  recommended_action: string;
  repository_selection?: string;
  is_cross_platform?: boolean;
}

export interface UserExposure {
  user_email: string;
  platform: string;
  app_name: string;
  scopes_granted: string[];
  last_authorized: string;
  scope_count: number;
}

export interface ScopeEntry {
  scope: string;
  scope_category: string;
  scope_risk: RiskTier;
  app_name: string;
  users_with_scope: number;
  affected_users: string[];
}

export interface CrossPlatformApp {
  app_name: string;
  gw_users_exposed: number;
  github_scope: string;
  platforms: string;
  gw_risk_tier: RiskTier;
  combined_risk_flag: string;
  recommended_action: string;
}

export interface RecentApp {
  platform: string;
  app_name: string;
  first_seen: string;
  users_authorized: number | null;
  scopes: string[];
}

export interface AuditStats {
  total_apps: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
  users_exposed_to_critical: number;
  cross_platform_count: number;
  gw_app_count: number;
  github_app_count: number;
  new_apps_30d: number;
}

export interface SolaQueryResult<T> {
  rows: T[];
  error?: string;
}
