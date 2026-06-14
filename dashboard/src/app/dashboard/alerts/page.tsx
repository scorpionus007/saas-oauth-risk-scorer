"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Bell, AlertTriangle, Send, CheckCircle, Settings,
  BellOff, ExternalLink, History, Info,
} from "lucide-react";
import Link from "next/link";
import { PlatformBadge } from "@/components/PlatformBadge";
import { RiskBadge } from "@/components/RiskBadge";
import { AuditStatusBar } from "@/components/AuditStatusBar";
import { useAuditData } from "@/hooks/AuditDataProvider";
import {
  appToSlackPayload,
  shouldSlackAlert,
  SLACK_ALERT_THRESHOLD,
  SLACK_P0_THRESHOLD,
  isValidSlackWebhookUrl,
} from "@/lib/slack-alerts";
import { sendSlackAlerts } from "@/lib/slack-api";
import { fetchSolaQuery } from "@/lib/audit-api";
import { GW_OAUTH_HISTORY_SQL } from "@/lib/queries";
import type { OAuthHistoryEntry } from "@/lib/types";

const WEBHOOK_STORAGE_KEY = "slack_webhook_url";

export default function AlertsPage() {
  const { apps, isDemo, isSuppressed, toggleSuppress } = useAuditData();
  const [webhookUrl, setWebhookUrl] = useState("");
  const [showConfig, setShowConfig] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: "ok" | "err"; message: string } | null>(null);
  const [signIns, setSignIns] = useState<OAuthHistoryEntry[]>([]);
  const [signInsLoaded, setSignInsLoaded] = useState(false);

  useEffect(() => {
    const saved = sessionStorage.getItem(WEBHOOK_STORAGE_KEY);
    if (saved) setWebhookUrl(saved);
  }, []);

  // Lazy-load sign-in-only events from audit log
  useEffect(() => {
    if (isDemo || signInsLoaded) return;
    const cid = sessionStorage.getItem("sola_client_id") ?? "";
    const csec = sessionStorage.getItem("sola_client_secret") ?? "";
    if (!cid || !csec) return;
    setSignInsLoaded(true);
    fetchSolaQuery<Record<string, unknown>>(cid, csec, GW_OAUTH_HISTORY_SQL).then((histRes) => {
      if (!histRes.error && histRes.rows.length) {
        const parsed: OAuthHistoryEntry[] = histRes.rows
          .map((r) => ({
            app_name: String(r.app_name ?? ""),
            user_email: String(r.user_email ?? ""),
            first_authorized: String(r.first_authorized ?? ""),
            last_authorized: String(r.last_authorized ?? ""),
            auth_count: Number(r.auth_count ?? 1),
            client_type: String(r.client_type ?? "Web"),
            scope_group: String(r.scope_group ?? ""),
            source: String(r.source ?? "audit_log") as OAuthHistoryEntry["source"],
            one_time_only: r.one_time_only === true || r.one_time_only === "true",
          }))
          .filter((r) => r.source === "sign_in_only" || r.source === "pending_sync");
        setSignIns(parsed);
      }
    });
  }, [isDemo, signInsLoaded]);

  const alertApps = useMemo(
    () =>
      apps
        .filter((a) => shouldSlackAlert(a) || a.risk_tier === "Critical" || a.risk_tier === "High")
        .filter((a) => !a.composite?.alert_suppressed && !isSuppressed(a.app_name, a.platform))
        .sort((a, b) => b.risk_score - a.risk_score),
    [apps, isSuppressed]
  );

  const suppressedCount = useMemo(
    () => apps.filter((a) => isSuppressed(a.app_name, a.platform)).length,
    [apps, isSuppressed]
  );

  const slackEligible = alertApps.filter(shouldSlackAlert);

  const alerts = alertApps.map((a) => ({
    id: a.app_name + a.platform,
    title: a.risk_tier === "Critical" ? "P0 — Critical Composite Risk" : "P1 — High Composite Risk",
    app: a,
    tier: a.risk_tier,
    triggersSlack: shouldSlackAlert(a),
  }));

  function saveWebhook() {
    if (webhookUrl.trim()) {
      sessionStorage.setItem(WEBHOOK_STORAGE_KEY, webhookUrl.trim());
    } else {
      sessionStorage.removeItem(WEBHOOK_STORAGE_KEY);
    }
    setShowConfig(false);
    setStatus({ type: "ok", message: "Webhook saved for this browser session." });
  }

  async function handleSend(ids: string[] | "all" | "test") {
    setStatus(null);
    const url = webhookUrl.trim() || undefined;

    let payloads;
    if (ids === "test") {
      payloads = [
        {
          app_name: "OAuth Risk Scorer",
          platform: "Dashboard",
          risk_tier: "Low",
          composite_score: 0,
          recommended_action: "Test message — Slack integration is working.",
        },
      ];
    } else if (ids === "all") {
      payloads = slackEligible.map(appToSlackPayload);
    } else {
      payloads = alertApps.filter((a) => ids.includes(a.app_name + a.platform)).map(appToSlackPayload);
    }

    if (!payloads.length) {
      setStatus({ type: "err", message: "No alerts to send (score must be ≥14 and not suppressed)." });
      return;
    }

    setSending(ids === "all" ? "all" : ids === "test" ? "test" : ids[0]);
    const result = await sendSlackAlerts(payloads, url);
    setSending(null);

    if (result.ok) {
      setStatus({ type: "ok", message: `Sent ${result.sent} alert(s) to Slack.` });
    } else {
      setStatus({ type: "err", message: result.error ?? "Send failed" });
    }
  }

  const webhookValid = !webhookUrl || isValidSlackWebhookUrl(webhookUrl);

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white">Alerts</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--text-muted)" }}>
            Composite ≥{SLACK_ALERT_THRESHOLD} → Slack · ≥{SLACK_P0_THRESHOLD} → P0 Critical
          </p>
        </div>
        <AuditStatusBar />
      </div>

      {/* Slack config card */}
      <div
        className="rounded-xl border p-4 space-y-3"
        style={{ background: "rgba(59,130,246,0.08)", borderColor: "rgba(59,130,246,0.25)" }}
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Bell size={15} className="text-blue-400" />
            <p className="text-sm font-medium text-white">Slack integration</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowConfig((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border"
              style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
            >
              <Settings size={12} />
              {webhookUrl ? "Webhook configured" : "Configure webhook"}
            </button>
            <button
              type="button"
              disabled={!!sending}
              onClick={() => void handleSend("test")}
              className="px-3 py-1.5 rounded-lg text-xs border disabled:opacity-40"
              style={{ borderColor: "var(--border)", color: "#93c5fd" }}
            >
              {sending === "test" ? "Sending…" : "Test"}
            </button>
            <button
              type="button"
              disabled={!!sending || slackEligible.length === 0}
              onClick={() => void handleSend("all")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
              style={{ background: "#2563eb" }}
            >
              <Send size={12} />
              {sending === "all" ? "Sending…" : `Send ${slackEligible.length} to Slack`}
            </button>
          </div>
        </div>

        {showConfig && (
          <div className="space-y-2 pt-2 border-t" style={{ borderColor: "rgba(59,130,246,0.2)" }}>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Paste an Incoming Webhook URL from Slack → Apps → Incoming Webhooks, or set{" "}
              <code className="text-white">SLACK_WEBHOOK_URL</code> in <code className="text-white">dashboard/.env.local</code>
            </p>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/..."
              className="w-full px-3 py-2 rounded-lg text-sm border outline-none text-white font-mono"
              style={{
                background: "var(--surface)",
                borderColor: webhookValid ? "var(--border)" : "#f87171",
              }}
            />
            <button
              type="button"
              onClick={saveWebhook}
              disabled={!!webhookUrl && !webhookValid}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-white disabled:opacity-40"
              style={{ background: "#1d4ed8" }}
            >
              Save webhook
            </button>
          </div>
        )}

        <p className="text-xs" style={{ color: "#93c5fd" }}>
          Messages include composite score, permission raw, vendor trust, exposure, and recommended action.
          Allowlisted and suppressed apps are excluded.{" "}
          {suppressedCount > 0 && (
            <span className="text-slate-400">{suppressedCount} app(s) manually suppressed.</span>
          )}{" "}
          See <code>docs/slack-alerts.md</code> for setup.
        </p>
      </div>

      {status && (
        <div
          className="rounded-lg border px-4 py-3 flex items-center gap-2 text-sm"
          style={{
            background: status.type === "ok" ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
            borderColor: status.type === "ok" ? "rgba(34,197,94,0.3)" : "rgba(239,68,68,0.3)",
            color: status.type === "ok" ? "#86efac" : "#fca5a5",
          }}
        >
          {status.type === "ok" ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
          {status.message}
        </div>
      )}

      {/* Sign-in only alert section */}
      {(signIns.length > 0 || isDemo) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <History size={14} className="text-blue-400" />
              Recent OAuth Events — Sign-in &amp; Pending Sync ({isDemo ? "4 demo" : signIns.length})
            </h2>
            <Link
              href="/dashboard/history"
              className="flex items-center gap-1 text-xs"
              style={{ color: "#93c5fd" }}
            >
              <ExternalLink size={11} />
              View all
            </Link>
          </div>
          <div
            className="rounded-xl border p-3 space-y-1 text-xs"
            style={{ background: "rgba(251,191,36,0.05)", borderColor: "rgba(251,191,36,0.2)" }}
          >
            <div className="flex items-start gap-2 mb-2">
              <Info size={12} className="text-amber-400 shrink-0 mt-0.5" />
            <p style={{ color: "#93c5fd" }}>
              <strong className="text-white">Pending sync</strong> apps (Koalendar, Cal.com) granted persistent scopes
              and the token exists in Google — it just hasn&apos;t appeared in Sola&apos;s next snapshot yet (6–24h).{" "}
              <strong className="text-white">Sign-in only</strong> apps (xAI, OpenAI, Claude) got identity scopes once
              and no persistent token was ever created.
            </p>
            </div>
            {(isDemo
              ? [
                  { app_name: "Koalendar", user_email: "sales@hashmarksecurity.com", last_authorized: "2026-06-14", source: "pending_sync" },
                  { app_name: "xAI (Grok)", user_email: "sales@hashmarksecurity.com", last_authorized: "2026-06-14", source: "sign_in_only" },
                  { app_name: "Claude", user_email: "security@hashmarksecurity.com", last_authorized: "2026-06-14", source: "sign_in_only" },
                  { app_name: "OpenAI", user_email: "sales@hashmarksecurity.com", last_authorized: "2026-06-13", source: "sign_in_only" },
                ]
              : signIns.slice(0, 8)
            ).map((s, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-1.5 border-b last:border-b-0"
                style={{ borderColor: "rgba(251,191,36,0.1)" }}
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium text-white">{s.app_name}</span>
                  {"source" in s && s.source === "pending_sync" && (
                    <span className="text-xs px-1 py-0.5 rounded" style={{ background: "rgba(96,165,250,0.15)", color: "#93c5fd" }}>pending sync</span>
                  )}
                </div>
                <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {"user_email" in s ? s.user_email : ""} · {"last_authorized" in s ? s.last_authorized : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main high/critical alerts */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-white">
          High &amp; Critical ({alerts.length}) · {slackEligible.length} eligible for Slack
        </h2>
        {alerts.map((alert) => {
          const a = alert.app;
          const c = a.composite;
          const suppressed = isSuppressed(a.app_name, a.platform);
          return (
            <div
              key={alert.id}
              className="rounded-xl border p-4"
              style={{
                background: "rgba(239,68,68,0.06)",
                borderColor: "rgba(239,68,68,0.3)",
                opacity: suppressed ? 0.5 : 1,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <AlertTriangle size={15} className="text-red-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-semibold text-white text-sm">{alert.title}</span>
                      <PlatformBadge platform={a.platform} />
                      <RiskBadge tier={alert.tier} />
                    </div>
                    <p className="text-sm text-white">{a.app_name}</p>
                    <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                      Composite {a.risk_score}
                      {c ? ` · perm ${c.permission_raw} · vendor ${c.vendor_trust}/100 · exposure +${c.exposure_points}` : ""}
                      {a.authorized_users > 0 ? ` · ${a.authorized_users} users` : ""}
                    </p>
                    <p className="text-xs mt-2" style={{ color: "#fbbf24" }}>{a.recommended_action}</p>
                    {alert.triggersSlack && !suppressed ? (
                      <p className="text-xs mt-1" style={{ color: "#93c5fd" }}>
                        → Eligible for Slack (score ≥ {SLACK_ALERT_THRESHOLD})
                      </p>
                    ) : suppressed ? (
                      <p className="text-xs mt-1 flex items-center gap-1" style={{ color: "#94a3b8" }}>
                        <BellOff size={10} /> Alerts manually suppressed
                      </p>
                    ) : (
                      <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                        Below Slack threshold ({SLACK_ALERT_THRESHOLD}) or informational only
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  {alert.triggersSlack && !suppressed && (
                    <button
                      type="button"
                      disabled={!!sending}
                      onClick={() => void handleSend([alert.id])}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border disabled:opacity-40"
                      style={{ borderColor: "var(--border)", color: "#93c5fd" }}
                    >
                      <Send size={11} />
                      {sending === alert.id ? "…" : "Slack"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleSuppress(a.app_name, a.platform)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs border"
                    style={{
                      borderColor: suppressed ? "rgba(148,163,184,0.3)" : "rgba(239,68,68,0.3)",
                      color: suppressed ? "#94a3b8" : "#f87171",
                    }}
                  >
                    {suppressed ? <Bell size={11} /> : <BellOff size={11} />}
                    {suppressed ? "Un-suppress" : "Suppress"}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
        {alerts.length === 0 && (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            No High/Critical alerts — good sign
            {suppressedCount > 0 && ` (${suppressedCount} suppressed)`}
          </p>
        )}
      </div>
    </div>
  );
}
