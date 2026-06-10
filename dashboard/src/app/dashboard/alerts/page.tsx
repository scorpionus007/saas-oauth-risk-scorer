"use client";
import { Bell, AlertTriangle, Info, CheckCircle } from "lucide-react";
import { RiskBadge } from "@/components/RiskBadge";
import { PlatformBadge } from "@/components/PlatformBadge";
import { SAMPLE_APPS } from "@/lib/sample-data";

const ALERTS = [
  {
    id: "a1",
    type: "critical",
    title: "Critical OAuth App Detected",
    app: "Salesforce",
    platform: "Google Workspace",
    detail: "Score 14 — Gmail Full Access + Drive Full Access. 87 users exposed.",
    time: "2026-06-08 14:22",
    action: "Revoke immediately",
    status: "open",
  },
  {
    id: "a2",
    type: "critical",
    title: "Critical OAuth App Detected",
    app: "GitHub Actions Sync",
    platform: "GitHub",
    detail: "secrets:write + workflows:write — org-wide install. CI/CD supply chain risk.",
    time: "2026-06-05 09:11",
    action: "Revoke immediately",
    status: "open",
  },
  {
    id: "a3",
    type: "new",
    title: "New SaaS App Authorized",
    app: "NewCI Bot",
    platform: "GitHub",
    detail: "First seen 2026-06-09. Has secrets:write. Auto-scored Critical.",
    time: "2026-06-09 16:44",
    action: "Review and assess",
    status: "open",
  },
  {
    id: "a4",
    type: "new",
    title: "New SaaS App Authorized",
    app: "AIWriter",
    platform: "Google Workspace",
    detail: "12 users authorized within 2 days. gmail.modify + drive scopes.",
    time: "2026-06-05 11:30",
    action: "Review within 7 days",
    status: "open",
  },
  {
    id: "a5",
    type: "info",
    title: "Cross-Platform Vendor Detected",
    app: "Notion",
    platform: "Google Workspace",
    detail: "Notion now present on both Google Workspace (134 users) and GitHub (selected repos).",
    time: "2026-05-28 08:00",
    action: "Escalate review",
    status: "acknowledged",
  },
];

const alertIcon = (type: string) => {
  if (type === "critical") return <AlertTriangle size={15} className="text-red-400 shrink-0" />;
  if (type === "new") return <Bell size={15} className="text-blue-400 shrink-0" />;
  return <Info size={15} className="text-yellow-400 shrink-0" />;
};

const alertBorder = (type: string) => {
  if (type === "critical") return "rgba(239,68,68,0.35)";
  if (type === "new") return "rgba(59,130,246,0.3)";
  return "rgba(234,179,8,0.3)";
};

const alertBg = (type: string) => {
  if (type === "critical") return "rgba(239,68,68,0.06)";
  if (type === "new") return "rgba(59,130,246,0.06)";
  return "rgba(234,179,8,0.06)";
};

export default function AlertsPage() {
  const open = ALERTS.filter((a) => a.status === "open");
  const acknowledged = ALERTS.filter((a) => a.status === "acknowledged");

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Alerts</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
            Real-time notifications from your OAuth audit
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border"
          style={{ background: "rgba(239,68,68,0.1)", borderColor: "rgba(239,68,68,0.3)", color: "#f87171" }}>
          <AlertTriangle size={13} />
          {open.length} open
        </div>
      </div>

      {/* Slack workflow note */}
      <div className="rounded-xl border p-4 flex items-start gap-3"
        style={{ background: "rgba(59,130,246,0.08)", borderColor: "rgba(59,130,246,0.25)" }}>
        <Bell size={15} className="text-blue-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-white">Slack workflow active</p>
          <p className="text-sm mt-0.5" style={{ color: "#93c5fd" }}>
            Critical-tier alerts are automatically posted to <span className="font-mono">#security-alerts</span> via
            the Sola Slack connector. Set up via Sola → Integrations → Connectors → Slack.
          </p>
        </div>
      </div>

      {/* Open alerts */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-white">Open ({open.length})</h2>
        {open.map((alert) => {
          const app = SAMPLE_APPS.find((a) => a.app_name === alert.app);
          return (
            <div key={alert.id} className="rounded-xl border p-4"
              style={{ background: alertBg(alert.type), borderColor: alertBorder(alert.type) }}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {alertIcon(alert.type)}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-semibold text-white text-sm">{alert.title}</span>
                      <PlatformBadge platform={alert.platform} />
                      {app && <RiskBadge tier={app.risk_tier} />}
                    </div>
                    <p className="text-sm font-medium text-white">{alert.app}</p>
                    <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{alert.detail}</p>
                    <p className="text-xs mt-2" style={{ color: "#fbbf24" }}>Action: {alert.action}</p>
                  </div>
                </div>
                <div className="shrink-0">
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>{alert.time}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Acknowledged */}
      {acknowledged.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>Acknowledged ({acknowledged.length})</h2>
          {acknowledged.map((alert) => (
            <div key={alert.id} className="rounded-xl border p-4 opacity-60"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
              <div className="flex items-start gap-3">
                <CheckCircle size={15} className="text-green-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-white">{alert.app} — {alert.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{alert.detail}</p>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{alert.time}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
