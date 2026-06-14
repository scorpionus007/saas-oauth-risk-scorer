"use client";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import type { AuditStats } from "@/lib/types";
import { riskHex } from "@/lib/utils";

export function RiskPieChart({ stats }: { stats: AuditStats }) {
  const data = [
    { name: "Critical", value: stats.critical_count, color: riskHex("Critical") },
    { name: "High",     value: stats.high_count,     color: riskHex("High") },
    { name: "Medium",   value: stats.medium_count,   color: riskHex("Medium") },
    { name: "Low",      value: stats.low_count,       color: riskHex("Low") },
  ].filter((d) => d.value > 0);

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={80}
          paddingAngle={3}
          dataKey="value"
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{ background: "#1a2236", border: "1px solid #1f2d45", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "#e2e8f0" }}
          itemStyle={{ color: "#94a3b8" }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

