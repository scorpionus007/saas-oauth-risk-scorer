"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Shield, Zap, Search, Bell, Users, GitBranch, AlertTriangle, CheckCircle } from "lucide-react";

const FEATURES = [
  { icon: Shield, title: "Risk Scoring", desc: "Every OAuth app scored by Google's scope classification — non-sensitive, sensitive, restricted." },
  { icon: Users, title: "User Exposure", desc: "See which users authorized which apps. 200-user blast radius vs 1 is quantified." },
  { icon: GitBranch, title: "Cross-Platform", desc: "Same vendor on GW and GitHub? Flagged as double-blast-radius automatically." },
  { icon: Search, title: "OAuth Search", desc: "Find where Gmail, Drive, or repo-write access exists across your entire org instantly." },
  { icon: Bell, title: "Real-Time Alerts", desc: "Slack notification the moment a Critical-tier app is detected — before anyone asks." },
  { icon: AlertTriangle, title: "Remediation-First", desc: "Every flagged app gets a clear action: revoke, restrict, or request scope downgrade." },
];

export default function LandingPage() {
  const router = useRouter();
  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId.trim() || !clientSecret.trim()) return;
    setLoading(true);
    setError("");

    const { validateSolaToken } = await import("@/lib/audit-api");
    const { ok, error: validateError, needsDataSources } = await validateSolaToken(
      clientId.trim(),
      clientSecret.trim()
    );

    if (!ok) {
      setError(validateError ?? "Could not connect to Sola MCP. Check Client ID and Secret Key.");
      setLoading(false);
      return;
    }

    sessionStorage.setItem("sola_client_id", clientId.trim());
    sessionStorage.setItem("sola_client_secret", clientSecret.trim());
    if (needsDataSources) {
      sessionStorage.setItem("sola_needs_sources", "1");
    } else {
      sessionStorage.removeItem("sola_needs_sources");
    }
    setLoading(false);
    router.push("/dashboard");
  }

  function handleDemo() {
    sessionStorage.setItem("sola_client_id", "demo");
    sessionStorage.removeItem("sola_client_secret");
    router.push("/dashboard");
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg)" }}>
      {/* Nav */}
      <nav className="border-b px-6 py-4 flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
        <div className="flex items-center gap-2">
          <Shield className="text-red-400" size={22} />
          <span className="font-semibold text-white text-sm tracking-wide">OAuth Risk Scorer</span>
        </div>
        <div className="flex items-center gap-4 text-sm" style={{ color: "var(--text-muted)" }}>
          <a href="https://boring.security" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">boring.security</a>
          <a href="https://sola.security" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">Sola Security</a>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20">
        <div className="max-w-3xl w-full text-center mb-14">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full mb-6 border"
            style={{ background: "rgba(239,68,68,0.1)", borderColor: "rgba(239,68,68,0.3)", color: "#f87171" }}>
            <Zap size={12} />
            boring.security hackathon · Sola Security
          </div>

          <h1 className="text-4xl font-bold text-white mb-4 leading-tight">
            Know which OAuth apps can<br />
            <span style={{ color: "#f87171" }}>delete your files.</span>
          </h1>

          <p className="text-lg mb-2" style={{ color: "var(--text-muted)" }}>
            Connect your workspace. Get a full audit in seconds — every third-party app scored by
            real permission risk, not just listed.
          </p>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            SSPM tools cost $80k/yr to show you this. This is free.
          </p>
        </div>

        {/* Connect card */}
        <div className="w-full max-w-md rounded-xl border p-6 mb-10"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
          <h2 className="font-semibold text-white mb-1">Connect your Sola workspace</h2>
          <p className="text-xs mb-5" style={{ color: "var(--text-muted)" }}>
            Sola → Settings → Privacy and Security → Personal Tokens → copy <strong>Client ID</strong> and <strong>Secret Key</strong>
          </p>

          <form onSubmit={handleConnect} className="space-y-3">
            <input
              type="password"
              placeholder="Client ID"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg text-sm text-white border outline-none transition-colors"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              onFocus={(e) => (e.target.style.borderColor = "#3b82f6")}
              onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
            />
            <input
              type="password"
              placeholder="Secret Key"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg text-sm text-white border outline-none transition-colors"
              style={{ background: "var(--surface-2)", borderColor: "var(--border)" }}
              onFocus={(e) => (e.target.style.borderColor = "#3b82f6")}
              onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
            />
            {error && <p className="text-xs text-red-400">{error}</p>}
            <button
              type="submit"
              disabled={loading || !clientId || !clientSecret}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-50"
              style={{ background: "#2563eb" }}
            >
              {loading ? "Connecting…" : "Run OAuth Audit"}
            </button>
          </form>

          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>or</span>
            <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
          </div>

          <button
            onClick={handleDemo}
            className="w-full py-2.5 rounded-lg text-sm font-medium border transition-colors"
            style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
            onMouseEnter={(e) => { (e.target as HTMLButtonElement).style.color = "white"; }}
            onMouseLeave={(e) => { (e.target as HTMLButtonElement).style.color = "var(--text-muted)"; }}
          >
            View with sample data
          </button>

          <div className="flex items-start gap-2 mt-4 p-3 rounded-lg"
            style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)" }}>
            <CheckCircle size={14} className="text-blue-400 mt-0.5 shrink-0" />
            <p className="text-xs" style={{ color: "#93c5fd" }}>
              Read-only. Sola never modifies your data. Token stored in session only.
            </p>
          </div>
        </div>

        {/* Features grid */}
        <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="p-4 rounded-xl border"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}>
              <f.icon size={18} className="text-blue-400 mb-2" />
              <p className="text-sm font-medium text-white mb-1">{f.title}</p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-xs border-t" style={{ color: "var(--text-muted)", borderColor: "var(--border)" }}>
        Built for <a href="https://boring.security" className="text-blue-400 hover:underline">boring.security</a> hackathon · Powered by <a href="https://sola.security" className="text-blue-400 hover:underline">Sola Security</a>
      </footer>
    </div>
  );
}
