import checklist from "./config/vendor-research-checklist.json";
import type { ReputationStatus } from "./types";

export interface VendorResearchFindings {
  google_verified?: boolean;
  domain_brand_match?: boolean;
  privacy_policy_url?: string | null;
  terms_of_service_url?: string | null;
  soc2_attested?: boolean;
  iso27001_certified?: boolean;
  typosquat_detected?: boolean;
  recent_security_incident?: boolean;
  casa_met?: boolean;
  business_critical?: boolean;
}

const RESEARCH_MODIFIERS = (
  checklist as { composite_modifiers_from_research: Record<string, number> }
).composite_modifiers_from_research;

const TRUST_DELTAS: Record<string, { pass?: number; fail?: number }> = {
  google_verified: { pass: 12, fail: -15 },
  domain_brand_match: { pass: 10, fail: -25 },
  privacy_policy_url: { pass: 5, fail: -8 },
  terms_of_service_url: { pass: 3, fail: -5 },
  soc2_attested: { pass: 10, fail: 0 },
  iso27001_certified: { pass: 8, fail: 0 },
  typosquat_detected: { fail: -40 },
  recent_security_incident: { fail: -20 },
  casa_met: { pass: 8, fail: -12 },
};

export function applyResearchTrust(baseTrust: number, findings: VendorResearchFindings): number {
  let trust = baseTrust;

  if (findings.google_verified === true) trust += TRUST_DELTAS.google_verified.pass ?? 0;
  if (findings.google_verified === false) trust += TRUST_DELTAS.google_verified.fail ?? 0;

  if (findings.domain_brand_match === true) trust += TRUST_DELTAS.domain_brand_match.pass ?? 0;
  if (findings.domain_brand_match === false) trust += TRUST_DELTAS.domain_brand_match.fail ?? 0;

  if (findings.privacy_policy_url) trust += TRUST_DELTAS.privacy_policy_url.pass ?? 0;
  else if (findings.privacy_policy_url === null) trust += TRUST_DELTAS.privacy_policy_url.fail ?? 0;

  if (findings.terms_of_service_url) trust += TRUST_DELTAS.terms_of_service_url.pass ?? 0;
  else if (findings.terms_of_service_url === null) trust += TRUST_DELTAS.terms_of_service_url.fail ?? 0;

  if (findings.soc2_attested) trust += TRUST_DELTAS.soc2_attested.pass ?? 0;
  if (findings.iso27001_certified) trust += TRUST_DELTAS.iso27001_certified.pass ?? 0;
  if (findings.casa_met === false) trust += TRUST_DELTAS.casa_met.fail ?? 0;
  if (findings.recent_security_incident) trust += TRUST_DELTAS.recent_security_incident.fail ?? 0;

  if (findings.typosquat_detected) trust = Math.min(trust, 18);

  if (
    findings.business_critical &&
    findings.google_verified &&
    findings.domain_brand_match &&
    findings.soc2_attested
  ) {
    trust = Math.max(trust, 70);
  }

  return Math.max(0, Math.min(100, Math.round(trust)));
}

export function researchModifiers(findings: VendorResearchFindings): {
  total: number;
  breakdown: string[];
} {
  const breakdown: string[] = [];
  let total = 0;

  const add = (key: string, label: string, condition: boolean | undefined) => {
    if (!condition) return;
    const delta = RESEARCH_MODIFIERS[key];
    if (delta == null) return;
    total += delta;
    breakdown.push(`${label} (${delta >= 0 ? "+" : ""}${delta})`);
  };

  add("google_unverified_app", "Google app unverified", findings.google_verified === false);
  add("domain_brand_mismatch", "Domain ≠ brand", findings.domain_brand_match === false);
  add("no_privacy_policy", "No privacy policy", findings.privacy_policy_url === null);
  add("no_terms_of_service", "No terms of service", findings.terms_of_service_url === null);
  add("typosquat_detected", "Typosquat detected", findings.typosquat_detected === true);
  add("recent_security_incident", "Recent security incident", findings.recent_security_incident === true);
  add("casa_not_met", "CASA Tier 2+ not met", findings.casa_met === false);
  add("soc2_attested", "SOC 2 Type II", findings.soc2_attested === true);
  add("iso27001_certified", "ISO 27001", findings.iso27001_certified === true);

  return { total, breakdown };
}

export function researchReputationStatus(
  findings: VendorResearchFindings,
  trust: number
): ReputationStatus {
  if (findings.typosquat_detected || findings.domain_brand_match === false) {
    return "RESEARCHED_REJECTED";
  }
  if (findings.recent_security_incident) return "RESEARCHED_REJECTED";
  if (trust >= 70 && findings.google_verified && findings.domain_brand_match) {
    return "RESEARCHED_APPROVED";
  }
  if (trust >= 50) return "RESEARCHED_CONDITIONAL";
  if (trust <= 39) return "REPUTATION_REVIEW_REQUIRED";
  return "OK";
}

/** Pre-filled findings for known demo vendors */
export const KNOWN_RESEARCH_PROFILES: Record<string, VendorResearchFindings> = {
  notion: {
    google_verified: true,
    domain_brand_match: true,
    privacy_policy_url: "https://www.notion.so/privacy",
    terms_of_service_url: "https://www.notion.so/terms",
    soc2_attested: true,
    iso27001_certified: true,
    typosquat_detected: false,
    business_critical: true,
  },
  calendly: {
    google_verified: true,
    domain_brand_match: true,
    privacy_policy_url: "https://calendly.com/privacy",
    soc2_attested: true,
    typosquat_detected: false,
    business_critical: true,
  },
  notionn: {
    google_verified: false,
    domain_brand_match: false,
    privacy_policy_url: null,
    terms_of_service_url: null,
    soc2_attested: false,
    typosquat_detected: true,
    casa_met: false,
  },
  "email tracker": {
    google_verified: false,
    domain_brand_match: false,
    privacy_policy_url: null,
    typosquat_detected: false,
  },
};

export function getResearchProfileForApp(appName: string): VendorResearchFindings | null {
  const lower = appName.toLowerCase().trim();
  const keys = Object.keys(KNOWN_RESEARCH_PROFILES).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (lower.includes(key)) return KNOWN_RESEARCH_PROFILES[key];
  }
  return null;
}

export function summarizeResearchFindings(findings: VendorResearchFindings): string[] {
  const lines: string[] = [];

  if (findings.google_verified === true) lines.push("Google app verified");
  else if (findings.google_verified === false) lines.push("Google app unverified (consent warning)");

  if (findings.domain_brand_match === true) lines.push("Redirect domain matches brand");
  else if (findings.domain_brand_match === false) lines.push("Redirect domain ≠ brand");

  if (findings.privacy_policy_url) lines.push("Privacy policy published");
  else if (findings.privacy_policy_url === null) lines.push("No privacy policy");

  if (findings.terms_of_service_url) lines.push("Terms of service published");
  else if (findings.terms_of_service_url === null) lines.push("No terms of service");

  if (findings.soc2_attested) lines.push("SOC 2 Type II attested");
  if (findings.iso27001_certified) lines.push("ISO 27001 certified");
  if (findings.typosquat_detected) lines.push("Typosquat detected");
  if (findings.casa_met === false) lines.push("CASA Tier 2+ not met");
  if (findings.recent_security_incident) lines.push("Recent security incident");

  return lines;
}
