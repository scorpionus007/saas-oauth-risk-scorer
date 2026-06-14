import { NextResponse } from "next/server";
import { formatSlackMessage, isValidSlackWebhookUrl, type SlackAlertPayload } from "@/lib/slack-alerts";

export async function POST(req: Request) {
  let body: { alerts?: SlackAlertPayload[]; webhookUrl?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const alerts = body.alerts;
  if (!alerts?.length) {
    return NextResponse.json({ error: "alerts array is required" }, { status: 400 });
  }

  const webhookUrl = (body.webhookUrl?.trim() || process.env.SLACK_WEBHOOK_URL?.trim()) ?? "";
  if (!webhookUrl) {
    return NextResponse.json(
      { error: "Slack webhook not configured. Set SLACK_WEBHOOK_URL in .env.local or paste webhook on Alerts page." },
      { status: 400 }
    );
  }

  if (!isValidSlackWebhookUrl(webhookUrl)) {
    return NextResponse.json({ error: "Invalid Slack webhook URL (must be https://hooks.slack.com/...)" }, { status: 400 });
  }

  const payload = formatSlackMessage(alerts);

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Slack returned ${res.status}: ${errText.slice(0, 200)}` },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, sent: alerts.length });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to reach Slack" },
      { status: 502 }
    );
  }
}
