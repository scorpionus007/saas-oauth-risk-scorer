/**
 * Sola OAuth — exchange Client ID + Secret for MCP access token.
 * Token endpoint: https://auth.sola.security/oauth/token
 */

const TOKEN_URL = "https://auth.sola.security/oauth/token";

interface TokenCache {
  accessToken: string;
  expiresAt: number;
}

const cache = new Map<string, TokenCache>();

export async function solaGetAccessToken(
  clientId: string,
  clientSecret: string
): Promise<{ token: string; error?: string }> {
  const key = clientId;
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return { token: cached.accessToken };
  }

  try {
    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    });

    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text();
      return { token: "", error: `Sola auth failed (${res.status}): ${text}` };
    }

    const json = (await res.json()) as { access_token?: string; expires_in?: number };
    if (!json.access_token) {
      return { token: "", error: "Sola auth: no access_token in response" };
    }

    const expiresIn = json.expires_in ?? 3600;
    cache.set(key, {
      accessToken: json.access_token,
      expiresAt: Date.now() + expiresIn * 1000,
    });

    return { token: json.access_token };
  } catch (e) {
    return { token: "", error: e instanceof Error ? e.message : "Sola auth request failed" };
  }
}

export function parseSolaCredentials(authHeader: string | null): {
  clientId?: string;
  clientSecret?: string;
} {
  if (!authHeader?.startsWith("Bearer ")) return {};
  const payload = authHeader.slice("Bearer ".length).trim();

  // Format: base64(clientId:clientSecret) or plain clientId (legacy — needs secret from env)
  if (payload.includes(":")) {
    const [clientId, clientSecret] = payload.split(":", 2);
    return { clientId, clientSecret };
  }

  return { clientId: payload };
}

export function credentialsFromEnv(): { clientId?: string; clientSecret?: string } {
  return {
    clientId: process.env.SOLA_CLIENT_ID,
    clientSecret: process.env.SOLA_CLIENT_SECRET,
  };
}
