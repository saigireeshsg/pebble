"use client";
import { supabase } from "./supabase";

export type Goal = { class_id: string; subject: string; start_date: string; mid_date: string; end_date: string; target_mid: number; target_end: number; weekly_practice: number };
export type Pt = { date: string; score: number };

export async function loadGoal(classId: string, subject: string): Promise<Goal | null> {
  const { data } = await supabase().from("goals").select("*").eq("class_id", classId).eq("subject", subject).maybeSingle();
  return (data as Goal) || null;
}
export async function saveGoal(g: Goal) { return supabase().from("goals").upsert(g); }

const t = (d: string) => new Date(d).getTime();
/** Where the score should be on a given day: a straight path from baseline to midline target to endline target. */
export function expectedAt(g: Goal, baseline: number, when = new Date().toISOString()) {
  const x = t(when), s = t(g.start_date), m = t(g.mid_date), e = t(g.end_date);
  if (x <= s) return baseline;
  if (x <= m) return baseline + ((g.target_mid - baseline) * (x - s)) / Math.max(1, m - s);
  if (x <= e) return g.target_mid + ((g.target_end - g.target_mid) * (x - m)) / Math.max(1, e - m);
  return g.target_end;
}
/** A student's own targets: the class goal, or at least +10 over their own baseline (stretch for strong starters). */
export function personal(g: Goal, baseline: number): Goal {
  const end = Math.max(g.target_end, Math.min(100, baseline + 10));
  return { ...g, target_end: end, target_mid: Math.max(g.target_mid, Math.round(baseline + (end - baseline) / 2)) };
}
/** Baseline = first score; now = average of the last two (one bad day shouldn't swing it). */
export function standing(g0: Goal, pts: Pt[], own = true) {
  const sorted = [...pts].sort((a, b) => t(a.date) - t(b.date));
  if (!sorted.length) return null;
  const baseline = sorted[0].score;
  const g = own ? personal(g0, baseline) : g0;
  const last = sorted.slice(-2);
  const now = Math.round(last.reduce((n, p) => n + p.score, 0) / last.length);
  const exp = Math.round(expectedAt(g, baseline));
  const need = g.target_end - baseline;
  const progress = need <= 0 ? 1 : Math.max(0, Math.min(1, (now - baseline) / need));
  const status: "reached" | "on_track" | "behind" = now >= g.target_end ? "reached" : now >= exp - 3 ? "on_track" : "behind";
  return { baseline, now, exp, progress, status, gain: now - baseline, target: g.target_end, goal: g };
}
export const STATUS = { reached: { label: "Goal reached", color: "#14a06b", bg: "#e7f7ef" }, on_track: { label: "On track", color: "#2f6fdf", bg: "#e6f0ff" }, behind: { label: "Behind", color: "#e0484f", bg: "#fdecec" } };

/** Baseline → midline → endline path (dashed) with actual scores (solid). Optional second series (practice). */
export function GoalChart({ g, pts, pts2, label = "Tests", label2 = "Practice", height = 170 }: { g: Goal; pts: Pt[]; pts2?: Pt[]; label?: string; label2?: string; height?: number }) {
  const W = 600, H = height, L = 30, R = 16, T = 14, B = 24;
  const s = t(g.start_date), e = t(g.end_date);
  const x = (d: string) => L + ((Math.min(Math.max(t(d), s), e) - s) / Math.max(1, e - s)) * (W - L - R);
  const y = (v: number) => T + (1 - v / 100) * (H - T - B);
  const sorted = [...pts].sort((a, b) => t(a.date) - t(b.date));
  const base = sorted[0]?.score ?? Math.max(0, g.target_mid - 20);
  const path = `M${x(g.start_date)},${y(base)} L${x(g.mid_date)},${y(g.target_mid)} L${x(g.end_date)},${y(g.target_end)}`;
  const line = (p: Pt[]) => [...p].sort((a, b) => t(a.date) - t(b.date)).map((q, i) => `${i ? "L" : "M"}${x(q.date)},${y(q.score)}`).join(" ");
  const today = x(new Date().toISOString());
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Progress toward goal">
        {[25, 50, 75, 100].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#eef0f4" /><text x={L - 6} y={y(v) + 4} fontSize="10" textAnchor="end" fill="#8a8aa0">{v}</text></g>)}
        <line x1={today} x2={today} y1={T} y2={H - B} stroke="#c9c4e8" strokeDasharray="2 3" />
        <path d={path} fill="none" stroke="#7c5cff" strokeWidth="2" strokeDasharray="6 5" opacity=".55" />
        {pts2 && pts2.length > 0 && <path d={line(pts2)} fill="none" stroke="#f2a33a" strokeWidth="2" />}
        {pts2?.map((q, i) => <circle key={"b" + i} cx={x(q.date)} cy={y(q.score)} r="3" fill="#f2a33a" />)}
        {sorted.length > 0 && <path d={line(sorted)} fill="none" stroke="#7c5cff" strokeWidth="2.5" />}
        {sorted.map((q, i) => <circle key={i} cx={x(q.date)} cy={y(q.score)} r="4.5" fill="#7c5cff" stroke="#fff" strokeWidth="1.5" />)}
        {([[g.start_date, "Baseline", base], [g.mid_date, "Midline", g.target_mid], [g.end_date, "Endline", g.target_end]] as const).map(([d, l, v]) => (
          <g key={l}><circle cx={x(d)} cy={y(v)} r="4" fill="#fff" stroke="#7c5cff" strokeWidth="2" /><text x={Math.min(Math.max(x(d), L + 22), W - R - 22)} y={H - 6} fontSize="10" textAnchor="middle" fill="#6b6780" fontWeight="700">{l} {Math.round(v)}</text></g>
        ))}
      </svg>
      <div className="flex flex-wrap gap-3 text-[11px] font-bold text-mute">
        <span><i className="mr-1 inline-block h-0.5 w-4 bg-[#7c5cff] align-middle" />{label}</span>
        {pts2 && <span><i className="mr-1 inline-block h-0.5 w-4 bg-[#f2a33a] align-middle" />{label2}</span>}
        <span><i className="mr-1 inline-block h-0.5 w-4 border-t-2 border-dashed border-[#7c5cff] align-middle opacity-60" />Goal path</span>
        <span>┆ today</span>
      </div>
    </div>
  );
}
