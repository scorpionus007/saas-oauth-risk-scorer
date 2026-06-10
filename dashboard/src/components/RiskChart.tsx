"use client";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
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

export function PlatformBarChart({ gwCount, ghCount }: { gwCount: number; ghCount: number }) {
  const data = [
    { platform: "Google WS", apps: gwCount, fill: "#3b82f6" },
    { platform: "GitHub", apps: ghCount, fill: "#8b5cf6" },
  ];

  return (
    <ResponsiveContainer width="100%" height={120}>
      <BarChart data={data} barSize={36}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2d45" />
        <XAxis dataKey="platform" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: "#64748b", fontSize: 11 }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ background: "#1a2236", border: "1px solid #1f2d45", borderRadius: 8, fontSize: 12 }}
          labelStyle={{ color: "#e2e8f0" }}
          cursor={{ fill: "rgba(255,255,255,0.04)" }}
        />
        <Bar dataKey="apps" name="Apps" radius={[4, 4, 0, 0]}>
          {data.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
