import { type ClassValue, clsx } from "clsx";
import type { RiskTier } from "./types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function riskColor(tier: RiskTier): string {
  switch (tier) {
    case "Critical": return "text-red-400";
    case "High":     return "text-orange-400";
    case "Medium":   return "text-yellow-400";
    case "Low":      return "text-slate-400";
  }
}

export function riskBg(tier: RiskTier): string {
  switch (tier) {
    case "Critical": return "bg-red-500/15 text-red-400 border-red-500/30";
    case "High":     return "bg-orange-500/15 text-orange-400 border-orange-500/30";
    case "Medium":   return "bg-yellow-500/15 text-yellow-400 border-yellow-500/30";
    case "Low":      return "bg-slate-500/15 text-slate-400 border-slate-500/30";
  }
}

export function riskHex(tier: RiskTier): string {
  switch (tier) {
    case "Critical": return "#f87171";
    case "High":     return "#fb923c";
    case "Medium":   return "#facc15";
    case "Low":      return "#94a3b8";
  }
}

export function platformColor(platform: string): string {
  if (platform === "Google Workspace") return "bg-blue-500/15 text-blue-400 border-blue-500/30";
  if (platform === "GitHub") return "bg-purple-500/15 text-purple-400 border-purple-500/30";
  return "bg-slate-500/15 text-slate-400 border-slate-500/30";
}

export function formatDate(d: string): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function shortenScope(scope: string): string {
  return scope
    .replace("https://www.googleapis.com/auth/", "")
    .replace("https://mail.google.com/", "gmail.full")
    .replace("openid", "openid");
}
