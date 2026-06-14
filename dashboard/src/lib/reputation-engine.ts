import allowlistDb from "./config/approved-allowlist.json";
import vendorDb from "./config/vendor-reputation.json";
import algorithm from "./config/scoring-algorithm.json";
import {
  applyResearchTrust,
  getResearchProfileForApp,
  researchModifiers,
  researchReputationStatus,
} from "./vendor-research";
import type { CompositeScore, OAuthApp, RiskTier, ReputationStatus } from "./types";

interface VendorEntry {
  patterns: string[];
  trust: number;
  tier: string;
  category: string;
  marketplace: boolean;
}

const vendors = (vendorDb as { vendors: VendorEntry[] }).vendors;
const DEFAULT_UNKNOWN = (vendorDb as { default_unknown_trust: number }).default_unknown_trust;
const SUSPICIOUS_PATTERNS = (vendorDb as { suspicious_patterns: string[] }).suspicious_patterns;
const DEFAULT_SUSPICIOUS = (vendorDb as { default_suspicious_trust: number }).default_suspicious_trust;
const MODIFIERS = (algorithm as { context_modifiers: Record<string, number> }).context_modifiers;
const TIER_THRESHOLDS = (algorithm as { tiers: Record<string, { minScore: number }> }).tiers;

interface AllowlistEntry {
  patterns: string[];
  platform?: string;
  suppress_alerts: boolean;
  vendor_trust_override?: number;
}

const ALLOWLIST = (allowlistDb as { apps: AllowlistEntry[] }).apps;

function isAllowlisted(appName: string, platform: string): AllowlistEntry | null {
  const lower = appName.toLowerCase();
  for (const entry of ALLOWLIST) {
    if (entry.platform && entry.platform !== platform) continue;
    if (entry.patterns.some((p) => lower.includes(p.toLowerCase()))) return entry;
  }
  return null;
}

export interface VendorReputation {
  vendor_trust: number;
  vendor_tier: string;
  category: string;
  marketplace_listed: boolean;
  reputation_status: ReputationStatus;
  matched_vendor: string | null;
}

export function resolveVendorReputation(appName: string): VendorReputation {
  const lower = appName.toLowerCase();

  for (const pat of SUSPICIOUS_PATTERNS) {
    if (lower.includes(pat)) {
      return {
        vendor_trust: DEFAULT_SUSPICIOUS,
        vendor_tier: "T5",
        category: "Suspicious",
        marketplace_listed: false,
        reputation_status: "SUSPICIOUS",
        matched_vendor: null,
      };
    }
  }

  for (const v of vendors) {
    for (const p of v.patterns) {
      if (lower.includes(p.toLowerCase())) {
        return {
          vendor_trust: v.trust,
          vendor_tier: v.tier,
          category: v.category,
          marketplace_listed: v.marketplace,
          reputation_status: v.trust < 50 ? "REPUTATION_REVIEW_REQUIRED" : "OK",
          matched_vendor: p,
        };
      }
    }
  }

  return {
    vendor_trust: DEFAULT_UNKNOWN,
    vendor_tier: "T4",
    category: "Unknown",
    marketplace_listed: false,
    reputation_status: "REPUTATION_REVIEW_REQUIRED",
    matched_vendor: null,
  };
}

export function computeCompositeScore(
  app: OAuthApp,
  orgCounts: number | { gw: number },
  options?: {
    isRecent?: boolean;
  }
): CompositeScore {
  const orgUserCount =
    typeof orgCounts === "number" ? orgCounts : orgCounts.gw;
  const allowlisted = isAllowlisted(app.app_name, app.platform);
  const rep = resolveVendorReputation(app.app_name);
  if (allowlisted?.vendor_trust_override) {
    rep.vendor_trust = allowlisted.vendor_trust_override;
    rep.vendor_tier = "T1";
    rep.reputation_status = "OK";
  }

  const researchProfile = getResearchProfileForApp(app.app_name);
  let researchedTrust = rep.vendor_trust;
  let researchModifierTotal = 0;
  let researchBreakdown: string[] = [];

  if (researchProfile) {
    researchedTrust = applyResearchTrust(rep.vendor_trust, researchProfile);
    const rm = researchModifiers(researchProfile);
    researchModifierTotal = rm.total;
    researchBreakdown = rm.breakdown;
    rep.vendor_trust = researchedTrust;
    rep.reputation_status = researchReputationStatus(researchProfile, researchedTrust);
    if (researchedTrust >= 90) rep.vendor_tier = "T1";
    else if (researchedTrust >= 70) rep.vendor_tier = "T2";
    else if (researchedTrust >= 50) rep.vendor_tier = "T3";
    else if (researchedTrust >= 25) rep.vendor_tier = "T4";
    else rep.vendor_tier = "T5";
  }

  const permission_raw = app.risk_score;
  const multiplier = 2.0 - rep.vendor_trust / 100;
  const effective_permission = Math.round(permission_raw * multiplier * 10) / 10;

  const exposure_points =
    orgUserCount > 0
      ? Math.min(8, Math.round((app.authorized_users / orgUserCount) * 8 * 10) / 10)
      : 0;

  const breakdown: string[] = [];
  let context_modifiers = 0;

  if (rep.vendor_trust <= 39) {
    context_modifiers += MODIFIERS.vendor_unknown;
    breakdown.push(`Unknown vendor (+${MODIFIERS.vendor_unknown})`);
  }
  if (!rep.marketplace_listed && rep.vendor_trust < 70) {
    context_modifiers += MODIFIERS.not_in_marketplace;
    breakdown.push(`Not in marketplace (+${MODIFIERS.not_in_marketplace})`);
  }
  if (options?.isRecent && rep.vendor_trust < 50) {
    context_modifiers += MODIFIERS.new_shadow_it;
    breakdown.push(`New shadow IT (+${MODIFIERS.new_shadow_it})`);
  }
  if (rep.marketplace_listed && rep.vendor_trust >= 80) {
    context_modifiers += MODIFIERS.marketplace_verified_trusted;
    breakdown.push(`Verified publisher (${MODIFIERS.marketplace_verified_trusted})`);
  }

  context_modifiers += researchModifierTotal;
  breakdown.push(...researchBreakdown);

  const composite_score =
    Math.round((effective_permission + exposure_points + context_modifiers) * 10) / 10;

  let risk_tier: RiskTier = "Low";
  if (composite_score >= TIER_THRESHOLDS.Critical.minScore) risk_tier = "Critical";
  else if (composite_score >= TIER_THRESHOLDS.High.minScore) risk_tier = "High";
  else if (composite_score >= TIER_THRESHOLDS.Medium.minScore) risk_tier = "Medium";

  const research_status = researchProfile
    ? "RESEARCHED"
    : rep.reputation_status === "REPUTATION_REVIEW_REQUIRED"
      ? "PENDING_RESEARCH"
      : "CURATED_LIST";

  const alert_suppressed = allowlisted?.suppress_alerts ?? false;
  let alert_status: CompositeScore["alert_status"] = "OK";
  if (alert_suppressed) alert_status = "SUPPRESSED";
  else if (composite_score >= TIER_THRESHOLDS.Critical.minScore) alert_status = "P0";
  else if (composite_score >= TIER_THRESHOLDS.High.minScore) alert_status = "P1";

  return {
    permission_raw,
    vendor_trust: rep.vendor_trust,
    vendor_tier: rep.vendor_tier,
    effective_permission,
    exposure_points,
    context_modifiers,
    composite_score,
    org_user_count: orgUserCount,
    risk_tier,
    reputation_status: rep.reputation_status,
    modifier_breakdown: breakdown,
    research_status,
    alert_suppressed,
    alert_status,
  };
}

export function compositeRecommendedAction(score: CompositeScore): string {
  if (score.composite_score >= TIER_THRESHOLDS.Critical.minScore) {
    return "P0: Revoke immediately — Slack alert + Jira ticket required";
  }
  if (score.composite_score >= TIER_THRESHOLDS.High.minScore) {
    return "P1: Review within 24h — Jira ticket + Slack notification";
  }
  if (score.composite_score >= TIER_THRESHOLDS.Medium.minScore) {
    return "P2: Quarterly review — add to third-party risk register";
  }
  return "P3: Monitor — no immediate action";
}

export function enrichAppsWithCompositeScore(
  apps: OAuthApp[],
  orgCounts: number | { gw: number }
): (OAuthApp & { composite: CompositeScore })[] {
  return apps.map((app) => {
    const composite = computeCompositeScore(app, orgCounts, { isRecent: false });
    return {
      ...app,
      risk_score: composite.composite_score,
      risk_tier: composite.risk_tier,
      recommended_action: compositeRecommendedAction(composite),
      composite,
    };
  });
}
