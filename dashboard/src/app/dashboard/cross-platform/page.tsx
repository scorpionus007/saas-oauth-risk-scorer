"use client";
import { GitBranch, AlertTriangle } from "lucide-react";
import { RiskBadge } from "@/components/RiskBadge";
import { SAMPLE_CROSS_PLATFORM, SAMPLE_APPS } from "@/lib/sample-data";
import { shortenScope } from "@/lib/utils";

export default function CrossPlatformPage() {
  return (
    <div className="p-6 space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-white">Cross-Platform Exposure</h1>
        <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
          Vendors connected to BOTH Google Workspace and GitHub — double blast radius, escalated priority
        </p>
      </div>

      <div className="rounded-xl border p-4 flex items-start gap-3"
        style={{ background: "rgba(167,139,250,0.08)", borderColor: "rgba(167,139,250,0.3)" }}>
        <AlertTriangle size={16} className="text-purple-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-white">Why cross-platform exposure matters</p>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            A vendor with Gmail full access AND GitHub Actions write can read emails, exfiltrate code,
            inject secrets, and trigger deployments — all from a single compromised token.
            Treat these at one severity tier higher than their individual scores.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {SAMPLE_CROSS_PLATFORM.map((cp, i) => {
          const gwApp = SAMPLE_APPS.find((a) => a.app_name === cp.app_name && a.platform === "Google Workspace");
          const ghApp = SAMPLE_APPS.find((a) => a.app_name === cp.app_name && a.platform === "GitHub");

          return (
            <div key={i} className="rounded-xl border overflow-hidden" style={{ background: "var(--surface)", borderColor: "rgba(167,139,250,0.3)" }}>
              {/* Header */}
              <div className="px-5 py-4 border-b flex items-center justify-between"
                style={{ borderColor: "var(--border)", background: "rgba(167,139,250,0.06)" }}>
                <div className="flex items-center gap-3">
                  <GitBranch size={16} className="text-purple-400" />
                  <span className="font-semibold text-white text-lg">{cp.app_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-1 rounded border font-bold"
                    style={{ background: "rgba(167,139,250,0.1)", borderColor: "rgba(167,139,250,0.4)", color: "#c4b5fd" }}>
                    {cp.combined_risk_flag}
                  </span>
                </div>
              </div>

              {/* Two-column platform details */}
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x"
                style={{ borderColor: "var(--border)" }}>
                {/* Google Workspace */}
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs px-2 py-0.5 rounded border"
                      style={{ background: "rgba(59,130,246,0.1)", borderColor: "rgba(59,130,246,0.3)", color: "#60a5fa" }}>
                      Google Workspace
                    </span>
                    {gwApp && <RiskBadge tier={gwApp.risk_tier} />}
                  </div>
                  <p className="text-sm text-white mb-1">
                    <span className="font-bold">{cp.gw_users_exposed}</span>
                    <span style={{ color: "var(--text-muted)" }}> users authorized</span>
                  </p>
                  <div className="space-y-1 mt-2">
                    {(gwApp?.scopes ?? []).map((s, si) => (
                      <span key={si} className="block text-xs font-mono px-2 py-0.5 rounded w-fit"
                        style={{ background: "var(--surface-2)", color: "#93c5fd" }}>
                        {shortenScope(s)}
                      </span>
                    ))}
                  </div>
                </div>

                {/* GitHub */}
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs px-2 py-0.5 rounded border"
                      style={{ background: "rgba(139,92,246,0.1)", borderColor: "rgba(139,92,246,0.3)", color: "#a78bfa" }}>
                      GitHub
                    </span>
                    {ghApp && <RiskBadge tier={ghApp.risk_tier} />}
                  </div>
                  <p className="text-sm text-white mb-1">
                    <span className="font-bold capitalize">{cp.github_scope}</span>
                    <span style={{ color: "var(--text-muted)" }}> repository scope</span>
                  </p>
                  <div className="space-y-1 mt-2">
                    {(ghApp?.scopes ?? []).map((s, si) => (
                      <span key={si} className="block text-xs font-mono px-2 py-0.5 rounded w-fit"
                        style={{ background: "var(--surface-2)", color: "#c4b5fd" }}>
                        {s.length > 60 ? s.slice(0, 60) + "…" : s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="px-5 py-3 border-t flex items-center gap-2"
                style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}>
                <AlertTriangle size={13} className="text-yellow-400 shrink-0" />
                <p className="text-xs" style={{ color: "#fbbf24" }}>{cp.recommended_action}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
