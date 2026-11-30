"use client";
import { useEffect, useState } from "react";
import { Target, Pencil } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { SectionData } from "@/lib/section";
import { Goal, GoalChart, Pt, STATUS, loadGoal, saveGoal, standing } from "@/lib/goals";
import { Button } from "./ui";

const iso = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

/** Class average per assessment, from each student's history. */
export function classPoints(d: SectionData, only?: Set<string>): Pt[] {
  const m = new Map<string, { date: string; s: number[] }>();
  for (const g of Object.values(d.growth)) for (const v of g.vivas) if (v.status === "completed" && v.overall != null && (!only || only.has(v.assessment_id))) {
    const e = m.get(v.assessment_id) || { date: v.date, s: [] }; e.s.push(v.overall); if (v.date < e.date) e.date = v.date; m.set(v.assessment_id, e);
  }
  return [...m.values()].map((e) => ({ date: e.date, score: Math.round(e.s.reduce((a, b) => a + b, 0) / e.s.length) }));
}

/** Practice answers per student in the last 7 days. */
export async function weeklyPractice(ids: string[]) {
  if (!ids.length) return {} as Record<string, number>;
  const { data } = await supabase().from("practice_attempts").select("student_id").in("student_id", ids).gte("created_at", new Date(Date.now() - 7 * 864e5).toISOString());
  const out: Record<string, number> = {}; for (const r of data || []) out[r.student_id] = (out[r.student_id] || 0) + 1; return out;
}

export function GoalCard({ d, onGoal, compact }: { d: SectionData; onGoal?: (g: Goal | null) => void; compact?: boolean }) {
  const [open, setOpen] = useState(!compact);
  const [g, setG] = useState<Goal | null | undefined>(undefined);
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ mid_date: iso(60), end_date: iso(150), target_mid: 60, target_end: 75, weekly_practice: 5 });
  const [prac, setPrac] = useState<Record<string, number>>({});
  useEffect(() => { loadGoal(d.cls.id, d.subject).then((x) => { setG(x); onGoal?.(x); if (x) setF({ mid_date: x.mid_date, end_date: x.end_date, target_mid: x.target_mid, target_end: x.target_end, weekly_practice: x.weekly_practice }); }); weeklyPractice(d.health.students.map((s) => s.id)).then(setPrac); }, [d]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save() {
    const pts = classPoints(d).sort((a, b) => a.date.localeCompare(b.date));
    const n: Goal = { class_id: d.cls.id, subject: d.subject, start_date: g?.start_date || (pts[0]?.date || new Date().toISOString()).slice(0, 10), ...f };
    await saveGoal(n); setG(n); onGoal?.(n); setEdit(false);
  }
  if (g === undefined) return <div className="h-40 animate-pulse rounded-[14px] bg-white" />;

  if (!g || edit) return (
    <section className="rounded-[14px] border border-line bg-white p-4">
      <p className="flex items-center gap-2 font-extrabold"><Target className="h-5 w-5 text-brand-500" /> {g ? "Edit goal" : `Set a goal for ${d.cls.grade}${d.cls.section} ${d.subject}`}</p>
      <p className="mt-1 text-xs text-mute">Baseline is the class&apos;s first assessment. Pebble tracks every student from their own baseline.</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <label className="text-xs font-bold text-mute">Midline date<input type="date" value={f.mid_date} onChange={(e) => setF({ ...f, mid_date: e.target.value })} className="mt-1 h-10 w-full rounded-[10px] border border-line px-2 text-sm text-ink" /></label>
        <label className="text-xs font-bold text-mute">Midline target<input type="number" min={1} max={100} value={f.target_mid} onChange={(e) => setF({ ...f, target_mid: +e.target.value })} className="mt-1 h-10 w-full rounded-[10px] border border-line px-2 text-sm text-ink" /></label>
        <label className="text-xs font-bold text-mute">Endline date<input type="date" value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} className="mt-1 h-10 w-full rounded-[10px] border border-line px-2 text-sm text-ink" /></label>
        <label className="text-xs font-bold text-mute">Endline target<input type="number" min={1} max={100} value={f.target_end} onChange={(e) => setF({ ...f, target_end: +e.target.value })} className="mt-1 h-10 w-full rounded-[10px] border border-line px-2 text-sm text-ink" /></label>
        <label className="text-xs font-bold text-mute">Practice / week<input type="number" min={0} max={50} value={f.weekly_practice} onChange={(e) => setF({ ...f, weekly_practice: +e.target.value })} className="mt-1 h-10 w-full rounded-[10px] border border-line px-2 text-sm text-ink" /></label>
      </div>
      <div className="mt-3 flex gap-2"><Button size="sm" onClick={save}>Save goal</Button>{g && <Button size="sm" variant="ghost" onClick={() => setEdit(false)}>Cancel</Button>}</div>
    </section>
  );

  const pts = classPoints(d);
  const st = standing(g, pts, false);
  const ids = d.health.students.map((s) => s.id);
  const met = ids.filter((id) => (prac[id] || 0) > 0).length; const full = ids.filter((id) => (prac[id] || 0) >= g.weekly_practice).length;
  if (!open) return (
    <button onClick={() => setOpen(true)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-[14px] border border-line bg-white px-4 py-3 text-left text-sm hover:border-brand-300">
      <span className="flex items-center gap-2 font-extrabold"><Target className="h-4 w-4 text-brand-500" /> Goal {g.target_end} by {new Date(g.end_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
      <span className="text-mute">Baseline <b className="text-ink">{st?.baseline ?? "–"}</b> · Now <b className="text-ink">{st?.now ?? "–"}</b> · Practised <b className="text-ink">{met}/{ids.length}</b></span>
      {st && <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ color: STATUS[st.status].color, background: STATUS[st.status].bg }}>{STATUS[st.status].label}</span>}
      <span className="ml-auto text-xs font-bold text-brand-600">Show progress ▾</span>
    </button>
  );
  return (
    <section className="rounded-[14px] border border-line bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        {compact && <button onClick={() => setOpen(false)} className="order-last text-xs font-bold text-brand-600">Hide ▴</button>}
        <p className="flex flex-1 items-center gap-2 font-extrabold"><Target className="h-5 w-5 text-brand-500" /> Class goal · {g.target_end} by {new Date(g.end_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
        {st && <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ color: STATUS[st.status].color, background: STATUS[st.status].bg }}>{STATUS[st.status].label}</span>}
        <button onClick={() => setEdit(true)} aria-label="Edit goal" className="grid h-8 w-8 place-items-center rounded-[8px] text-mute hover:bg-canvas"><Pencil className="h-4 w-4" /></button>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        {[["Baseline", st?.baseline ?? "–"], ["Now", st?.now ?? "–"], ["Should be", st?.exp ?? "–"], ["Practised this week", `${met}/${ids.length}`]].map(([l, v]) => (
          <div key={l as string} className="rounded-[10px] bg-canvas p-2"><p className="text-xl font-extrabold">{v}</p><p className="text-[11px] font-bold text-mute">{l}</p></div>
        ))}
      </div>
      <div className="mt-3"><GoalChart g={g} pts={pts} label="Class average" /></div>
      {!pts.length && <p className="mt-1 text-xs text-mute">The baseline is set by your first assessment.</p>}
      <p className="mt-1 text-xs text-mute">{full} hit the weekly target of {g.weekly_practice}. Students above the class goal get their own stretch target (+10).</p>
    </section>
  );
}
