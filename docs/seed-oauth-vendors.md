# Seed OAuth Vendors — Safe + Unsafe Demo Data

Populate your hackathon demo with a mix of **trusted enterprise SaaS** and **risky shadow IT** so composite scoring shows clear differences.

---

## How scoring will look

| Type | Example | vendor_trust | Typical tier |
|------|---------|--------------|--------------|
| **T1 Safe** | Slack, Salesforce, Google Chrome | 90–98 | Low–Medium even with broad scopes |
| **T2 Established** | Notion, Calendly, Zapier, Grammarly | 70–89 | Medium–High if scopes + exposure high |
| **T3 Niche** | Loom, Canva, Jasper | 50–69 | Depends on scopes |
| **T4 Unknown** | AnalyticsTool Pro, AIWriter | 25–39 | High — +3 unknown modifier |
| **T5 Suspicious** | Notionn (typosquat), Email Tracker Free | 0–24 | Critical even with read-only scopes |

Full list: `config/vendor-reputation.json`

---

## Part 1 — Live Google Workspace (recommended)

Have **each GW user** authorize 2–3 apps from each tier. Sola syncs within ~15 min.

### Tier A — Safe (connect now)

| App | How to connect | Expected trust |
|-----|----------------|----------------|
| **Calendly** | calendly.com → Sign up with Google | 85 T2 ✅ you have this |
| **Notion** | notion.so → Continue with Google | 88 T2 ✅ you have this |
| **Google Chrome** | Already on most accounts | 98 T1 ✅ you have this |
| **Zapier** | zapier.com → Sign in with Google | 82 T2 |
| **Grammarly** | grammarly.com → Add to Chrome/Gmail | 83 T2 |
| **Slack** | slack.com → Sign in with Google | 92 T1 |
| **Figma** | figma.com → Log in with Google | 88 T2 |
| **HubSpot** | hubspot.com → Connect Google | 87 T2 |
| **Loom** | loom.com → Sign in with Google | 78 T3 |

### Tier B — Simulate shadow IT (unsafe)

These won't match the safe list → default trust **30** (+ unknown modifiers).

| Method | What it creates |
|--------|-----------------|
| **Random Chrome extension** with Google access | Unknown vendor, often broad scopes — pick one from Chrome Web Store that requests Gmail/Drive |
| **Obscure SaaS signup** | e.g. small AI writing tool, email tracker extension — sign in with Google |
| **Your own GCP OAuth test app** | Create OAuth client in GCP Console, name it something scary like `DataSync Helper` or `Productivity Booster AI`, authorize from a GW user |

#### Quick GCP test app (5 min, best for demo)

1. [GCP Console](https://console.cloud.google.com) → APIs & Services → OAuth consent screen → External → create
2. App name: **`Productivity Booster AI`** (matches T4 in vendor DB, trust 28)
3. Scopes: add `.../auth/gmail.readonly` and `.../auth/drive.readonly`
4. Credentials → Create OAuth Client ID → Web application
5. Authorized redirect URI: `https://developers.google.com/oauthplayground`
6. Open [OAuth Playground](https://developers.google.com/oauthplayground) → use your client → authorize as a GW user
7. Wait for Sola sync → appears as unknown/high-risk app

Repeat with the **Notionn typosquat demo app** (trust 18, Critical-tier demo):

```powershell
cd C:\Users\Skyworth\Projects\notionn-oauth-demo
copy .env.example .env
# Set GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET from GCP OAuth client named "Notionn"
npm install
npm start
```

Open http://localhost:3847 → authorize as a GW user. See `notionn-oauth-demo/README.md` for GCP setup (unverified consent screen is intentional — tests Google Verification pillar).

### Tier C — Typosquat names (pre-seeded in vendor DB)

If the OAuth app `display_text` in GW contains these strings, scoring auto-penalizes:

- `Notionn` / `Notoin` — trust 18 (T5 typosquat)
- `Slackk` — trust 16
- `Free PDF Converter` — trust 22
- `Email Tracker Free` — trust 20
- `OAuth Test App` — trust 15

---

## Part 2 — Live GitHub

| Type | Action |
|------|--------|
| **Safe** | `sola-security-app` (already installed, trust 95, allowlisted) |
| **Safe** | Dependabot, official GitHub apps (read-only) |
| **Risky** | Install a GitHub App from marketplace with `contents: write` + org-wide repos |
| **Risky** | Custom GitHub App you create with `secrets: read` for demo |

---

## Part 3 — Demo mode (no live seeding)

Click **Explore with sample data** on the dashboard landing page. Sample data includes:

- Safe: Salesforce, Notion, Slack, Zapier, Grammarly, Calendly, Dependabot
- Unsafe: Random OAuth Tool, Notionn (typosquat), Free PDF Converter Pro, Email Tracker Free, OAuth Test App Dev, Productivity Booster AI

---

## Part 4 — Add custom vendors to the DB

Edit `config/vendor-reputation.json` (synced to `dashboard/src/lib/config/`):

```json
{
  "patterns": ["your sketchy app name"],
  "trust": 22,
  "tier": "T5",
  "category": "Suspicious",
  "marketplace": false
}
```

For live apps researched via MCP, add rows to `queries/14-vendor-reputation-research.sql`.

---

## Verify after seeding

1. Re-run audit in dashboard (or wait for Sola sync)
2. **Apps page** — sort by composite score
3. Confirm: **Notion** scores lower than **Notionn** with same scopes
4. **Search**: `which email authorized [app name]`

---

## Suggested demo script (30 sec)

1. Show **Calendly** — T2, Medium tier (trusted vendor)
2. Show **Notion** — T2, higher exposure
3. Show **Productivity Booster AI** or unknown app — T4, REPUTATION_REVIEW_REQUIRED, High/Critical
4. Say: *"Same read-only scopes. Unknown vendor scores 2× higher because we don't know who they are."*
