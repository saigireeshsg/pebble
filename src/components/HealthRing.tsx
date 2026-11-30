"use client";
export function HealthRing({ value, size = 120, stroke = 12, label, sub }: { value: number | null; size?: number; stroke?: number; label?: string; sub?: string }) {
  const r = size / 2 - stroke / 2 - 1, c = 2 * Math.PI * r, v = value ?? 0;
  const color = value == null ? "#e2e8f0" : v >= 75 ? "#10b981" : v >= 45 ? "#f59e0b" : "#f43f5e";
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label || "Health"} ${value ?? "not checked"}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" className="text-black/5" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} style={{ transition: "stroke-dashoffset .8s ease" }} />
      </svg>
      <div className="absolute text-center leading-none">
        <p className="font-black" style={{ fontSize: size * 0.28 }}>{value ?? "–"}</p>
        {label && <p className="mt-0.5 font-extrabold uppercase opacity-60" style={{ fontSize: Math.max(9, size * 0.085) }}>{label}</p>}
        {sub && <p className="font-bold opacity-50" style={{ fontSize: Math.max(9, size * 0.08) }}>{sub}</p>}
      </div>
    </div>
  );
}
