"use client";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { DIMENSIONS } from "@/lib/constants";

const COLORS = ["#7650f7", "#10b981", "#f59e0b"];
export function SkillRadar({ series, height = 280, labels }: { series: { name: string; values: Record<string, number | null | undefined>; dashed?: boolean }[]; height?: number; labels?: Record<string, string> }) {
  const data = DIMENSIONS.map((d) => {
    const row: Record<string, string | number> = { dim: labels?.[d.id] || d.short };
    series.forEach((s) => { row[s.name] = s.values[d.id] ?? 0; });
    return row;
  });
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="60%" margin={{ top: 8, right: 28, bottom: 8, left: 28 }}>
          <PolarGrid stroke="#e9e3ff" />
          <PolarAngleAxis dataKey="dim" tick={{ fill: "#2b2550", fontSize: 11, fontWeight: 700 }} />
          <PolarRadiusAxis domain={[0, 4]} tickCount={5} tick={false} axisLine={false} />
          {series.map((s, i) => (
            <Radar key={s.name} name={s.name} dataKey={s.name} stroke={COLORS[i % 3]} fill={COLORS[i % 3]} fillOpacity={s.dashed ? 0.05 : 0.25} strokeDasharray={s.dashed ? "4 4" : undefined} strokeWidth={2} />
          ))}
          <Tooltip formatter={(v) => Number(v).toFixed(1)} />
          {series.length > 1 && <Legend wrapperStyle={{ fontWeight: 700, fontSize: 12 }} />}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
