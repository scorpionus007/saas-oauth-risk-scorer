export type RiskTier = "Critical" | "High" | "Medium" | "Low";

export type ReputationStatus =
  | "OK"
  | "REPUTATION_REVIEW_REQUIRED"
  | "SUSPICIOUS"
  | "RESEARCHED_APPROVED"
  | "RESEARCHED_CONDITIONAL"
  | "RESEARCHED_REJECTED";

export interface CompositeScore {
  permission_raw: number;
  vendor_trust: number;
  vendor_tier: string;
  effective_permission: number;
  exposure_points: number;
  context_modifiers: number;
  composite_score: number;
  org_user_count?: number;
  risk_tier: RiskTier;
  reputation_status: ReputationStatus;
  modifier_breakdown: string[];
  research_status?: "PENDING_RESEARCH" | "RESEARCHED" | "CURATED_LIST";
  research_reasoning?: string;
  sources_cited?: string;
  alert_suppressed?: boolean;
  alert_status?: "P0" | "P1" | "OK" | "SUPPRESSED";
}

export interface OAuthApp {
  app_name: string;
  client_id: string;
  platform: "Google Workspace";
  authorized_users: number;
  risk_score: number;
  risk_tier: RiskTier;
  scopes: string[];
  last_authorized: string;
  first_authorized: string;
  recommended_action: string;
  composite?: CompositeScore;
}

export interface UserExposure {
  user_email: string;
  platform: "Google Workspace";
  app_name: string;
  scopes_granted: string[];
  last_authorized: string;
  scope_count: number;
  org_role?: string;
  exposure_type?: "oauth_grant";
}

export interface ScopeEntry {
  scope: string;
  scope_category: string;
  scope_risk: RiskTier;
  app_name: string;
  users_with_scope: number;
  affected_users: string[];
}


export interface RecentApp {
  platform: string;
  app_name: string;
  first_seen: string;
  last_seen?: string;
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
  new_apps_30d: number;
}

export interface OAuthHistoryEntry {
  app_name: string;
  user_email: string;
  first_authorized: string;
  last_authorized: string;
  auth_count: number;
  client_type: string;
  scope_group: string;
  /**
   * active_token  — persistent token exists in googleworkspace_oauth_token
   * pending_sync  — audit log shows a persistent-scope grant but Sola hasn't snapshotted the token yet
   * sign_in_only  — identity scopes only (openid/email/profile), no persistent token issued
   * dwd           — Domain-Wide Delegation service account (ephemeral tokens by design)
   */
  source: "active_token" | "pending_sync" | "sign_in_only" | "dwd";
  /** @deprecated use source === "sign_in_only" instead */
  one_time_only: boolean;
  /** true = numeric client ID pattern detected */
  suspicious?: boolean;
}

export interface SuspiciousGrant {
  app_name: string;
  user_email: string;
  grant_count: number;
  first_seen: string;
  last_seen: string;
  scope_group: string;
}

export interface SolaQueryResult<T> {
  rows: T[];
  error?: string;
}
