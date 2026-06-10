import { riskBg } from "@/lib/utils";
import type { RiskTier } from "@/lib/types";

export function RiskBadge({ tier }: { tier: RiskTier }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold border ${riskBg(tier)}`}>
      {tier}
    </span>
  );
}
