import type { SlackAlertPayload } from "./slack-alerts";

export async function sendSlackAlerts(
  alerts: SlackAlertPayload[],
  webhookUrl?: string
): Promise<{ ok: boolean; error?: string; sent?: number }> {
  const res = await fetch("/api/slack/alert", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      alerts,
      webhookUrl: webhookUrl || undefined,
    }),
  });

  const json = await res.json();
  if (!res.ok) return { ok: false, error: json.error ?? `HTTP ${res.status}` };
  return { ok: true, sent: json.sent };
}
