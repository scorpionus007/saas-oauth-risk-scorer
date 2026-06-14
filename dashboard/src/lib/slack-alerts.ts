import type { OAuthApp } from "./types";

export const SLACK_ALERT_THRESHOLD = 14;
export const SLACK_P0_THRESHOLD = 20;

export interface SlackAlertPayload {
  app_name: string;
  platform: string;
  risk_tier: string;
  composite_score: number;
  permission_raw?: number;
  vendor_trust?: number;
  vendor_tier?: string;
  reputation_status?: string;
  authorized_users?: number;
  effective_permission?: number;
  exposure_points?: number;
  context_modifiers?: number;
  recommended_action: string;
  scopes_preview?: string;
}

export function appToSlackPayload(app: OAuthApp): SlackAlertPayload {
  const c = app.composite;
  return {
    app_name: app.app_name,
    platform: app.platform,
    risk_tier: app.risk_tier,
    composite_score: app.risk_score,
    permission_raw: c?.permission_raw,
    vendor_trust: c?.vendor_trust,
    vendor_tier: c?.vendor_tier,
    reputation_status: c?.reputation_status,
    authorized_users: app.authorized_users,
    effective_permission: c?.effective_permission,
    exposure_points: c?.exposure_points,
    context_modifiers: c?.context_modifiers,
    recommended_action: app.recommended_action,
    scopes_preview: app.scopes.slice(0, 3).join(", "),
  };
}

export function shouldSlackAlert(app: OAuthApp): boolean {
  if (app.composite?.alert_suppressed) return false;
  return app.risk_score >= SLACK_ALERT_THRESHOLD;
}

function tierEmoji(tier: string): string {
  if (tier === "Critical") return ":rotating_light:";
  if (tier === "High") return ":warning:";
  return ":information_source:";
}

export function formatSlackMessage(alerts: SlackAlertPayload[]): { text: string; blocks: object[] } {
  const p0 = alerts.some((a) => a.composite_score >= SLACK_P0_THRESHOLD);
  const header = p0
    ? ":rotating_light: *P0 — Critical OAuth Risk — Immediate Action*"
    : ":warning: *High OAuth Risk — Review Required*";

  const blocks: object[] = [
    {
      type: "header",
      text: { type: "plain_text", text: "SaaS OAuth Risk Scorer Alert", emoji: true },
    },
    {
      type: "section",
      text: { type: "mrkdwn", text: header },
    },
    { type: "divider" },
  ];

  for (const a of alerts.slice(0, 10)) {
    const users =
      a.authorized_users && a.authorized_users > 0
        ? `${a.authorized_users} users`
        : "—";

    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: [
          `${tierEmoji(a.risk_tier)} *${a.risk_tier}* — *${a.app_name}* (${a.platform})`,
          `*Composite:* ${a.composite_score}${a.permission_raw != null ? ` (perm raw ${a.permission_raw})` : ""}`,
          `*Vendor trust:* ${a.vendor_trust ?? "?"}/100 (${a.vendor_tier ?? "?"}) — ${a.reputation_status ?? "—"}`,
          `*Exposure:* ${users}`,
          a.effective_permission != null
            ? `*Breakdown:* effective ${a.effective_permission} + exposure ${a.exposure_points ?? 0} + context ${a.context_modifiers ?? 0}`
            : null,
          `*Action:* ${a.recommended_action}`,
          a.scopes_preview ? `_Scopes:_ ${a.scopes_preview}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
      },
    });
  }

  if (alerts.length > 10) {
    blocks.push({
      type: "context",
      elements: [{ type: "mrkdwn", text: `_+ ${alerts.length - 10} more apps not shown_` }],
    });
  }

  blocks.push(
    { type: "divider" },
    {
      type: "context",
      elements: [
        {
          type: "mrkdwn",
          text: "Sent from *SaaS OAuth Risk Scorer* dashboard · composite = permissions × vendor trust + exposure + context",
        },
      ],
    }
  );

  const text = `${alerts[0]?.risk_tier} OAuth risk: ${alerts.map((a) => a.app_name).join(", ")}`;
  return { text, blocks };
}

export function isValidSlackWebhookUrl(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return u.protocol === "https:" && u.hostname === "hooks.slack.com";
  } catch {
    return false;
  }
}
