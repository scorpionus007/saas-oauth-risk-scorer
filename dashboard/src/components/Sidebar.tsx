"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Shield,
  Users,
  Search,
  GitBranch,
  Bell,
  Clock,
  LogOut,
} from "lucide-react";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/apps", label: "App Inventory", icon: Shield },
  { href: "/dashboard/users", label: "User Exposure", icon: Users },
  { href: "/dashboard/search", label: "OAuth Search", icon: Search },
  { href: "/dashboard/cross-platform", label: "Cross-Platform", icon: GitBranch },
  { href: "/dashboard/recent", label: "Recent Activity", icon: Clock },
  { href: "/dashboard/alerts", label: "Alerts", icon: Bell },
];

export function Sidebar() {
  const path = usePathname();

  return (
    <aside
      className="w-56 shrink-0 border-r flex flex-col"
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}
    >
      {/* Logo */}
      <div className="px-5 py-4 border-b flex items-center gap-2" style={{ borderColor: "var(--border)" }}>
        <Shield size={18} className="text-red-400" />
        <span className="font-semibold text-sm text-white">OAuth Risk Scorer</span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {NAV.map((item) => {
          const active = path === item.href || (item.href !== "/dashboard" && path.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                active ? "text-white font-medium" : "hover:text-white"
              }`}
              style={{
                background: active ? "var(--surface-2)" : "transparent",
                color: active ? "white" : "var(--text-muted)",
                borderLeft: active ? "2px solid #3b82f6" : "2px solid transparent",
              }}
            >
              <item.icon size={15} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t text-xs space-y-2" style={{ borderColor: "var(--border)" }}>
        <a
          href="https://docs.sola.security"
          target="_blank"
          rel="noreferrer"
          className="block hover:text-white transition-colors"
          style={{ color: "var(--text-muted)" }}
        >
          Sola Docs ↗
        </a>
        <Link
          href="/"
          className="flex items-center gap-1.5 hover:text-white transition-colors"
          style={{ color: "var(--text-muted)" }}
        >
          <LogOut size={12} />
          Disconnect
        </Link>
      </div>
    </aside>
  );
}
