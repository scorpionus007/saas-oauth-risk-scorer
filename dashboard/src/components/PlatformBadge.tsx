import { platformColor } from "@/lib/utils";

export function PlatformBadge({ platform }: { platform: string }) {
  const short = platform === "Google Workspace" ? "Google WS" : platform;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${platformColor(platform)}`}>
      {short}
    </span>
  );
}
