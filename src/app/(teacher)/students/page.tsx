"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { listPairs, latestPair } from "@/lib/pairs";
import { loadSection, SectionData } from "@/lib/section";
import { EffortRing } from "@/lib/growth";
import { Avatar, Button, Spinner } from "@/components/ui";
import { C, ClassifiedStudents, MoversBoard } from "@/components/Overview";
import { Goal, STATUS, loadGoal, standing } from "@/lib/goals";
import { weeklyPractice } from "@/components/GoalCard";

/** Every student in the section: test history, effort, who is rising and who is slipping. */
export default function Students() {
  const [d, setD] = useState<SectionData | null | undefined>(undefined);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [prac, setPrac] = useState<Record<string, number>>({});
  useEffect(() => { listPairs().then(async (all) => { const p = latestPair(all); const x = p ? await loadSection(p.classId, p.subject || null) : null; setD(x);
    if (x) { setGoal(await loadGoal(x.cls.id, x.subject)); setPrac(await weeklyPractice(x.health.students.map((s) => s.id))); } }); }, []);
  if (d === undefined) return <Spinner />;
  if (!d) return <Link href="/classes"><Button>Add section</Button></Link>;
  const pts = (id: string) => (d.growth[id]?.vivas || []).filter((v) => v.status === "completed" && v.overall != null).map((v) => ({ date: v.date, score: v.overall! }));
  const st = (id: string) => (goal ? standing(goal, pts(id)) : null);
  const rank = { behind: 0, on_track: 1, reached: 2 } as const;
  const students = [...d.health.students].sort((a, b) => (st(a.id) ? rank[st(a.id)!.status] : 3) - (st(b.id) ? rank[st(b.id)!.status] : 3));
  const open = (id: string) => (location.href = `/classes/${d.cls.id}/students/${id}`);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex-1 text-2xl font-extrabold">Students · {d.cls.grade}{d.cls.section}</h1>
        <Link href={`/classes/${d.cls.id}`}><Button variant="secondary">Manage roster</Button></Link>
      </div>
      <MoversBoard students={students} growth={d.growth} onStudent={open} />
      <ClassifiedStudents students={students} growth={d.growth} onStudent={open} />
      <div className="overflow-x-auto rounded-[14px] border border-line bg-white">
        <table className="w-full min-w-[620px] text-sm">
          <thead><tr className="text-left text-xs font-bold text-mute"><th className="px-4 py-3">Student</th><th>Baseline → now</th><th className="w-40">{goal ? `Goal ${goal.target_end}` : "Goal (set on Home)"}</th><th>Status</th><th>Practice · wk</th><th>Tests</th><th className="pr-4 text-right">Effort</th></tr></thead>
          <tbody>{students.map((s) => { const g = d.growth[s.id]; const x = st(s.id); const p = prac[s.id] || 0; return (
            <tr key={s.id} onClick={() => open(s.id)} className="cursor-pointer border-t border-line hover:bg-canvas/60">
              <td className="px-4 py-2"><span className="flex items-center gap-2 font-bold"><Avatar name={s.name} size={30} mood={x?.status === "behind" ? -1 : 1} />{s.name}</span></td>
              <td className="font-bold">{x ? <>{x.baseline} → {x.now} <span className="text-xs text-mute">/ {x.target}</span> <span className="text-xs" style={{ color: x.gain >= 0 ? C.green : C.red }}>{x.gain > 0 ? "+" : ""}{x.gain}</span></> : "–"}</td>
              <td>{x && goal ? <span className="relative block h-2.5 rounded-full bg-[#eef0f4]"><span className="block h-full rounded-full" style={{ width: `${x.progress * 100}%`, background: STATUS[x.status].color }} /></span> : <span className="text-xs text-mute">–</span>}</td>
              <td>{x ? <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ color: STATUS[x.status].color, background: STATUS[x.status].bg }}>{STATUS[x.status].label}</span> : <span className="text-xs text-mute">No test yet</span>}</td>
              <td><span className="flex gap-0.5">{Array.from({ length: goal?.weekly_practice || 5 }, (_, i) => <span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: i < p ? "#f2a33a" : "#eef0f4" }} />)}</span></td>
              <td><span className="flex gap-1">{(g?.vivas || []).filter((v) => v.status !== "open").slice(-6).map((v) => <span key={v.assessment_id} title={`${v.title}: ${v.overall ?? "missed"}`} className="h-5 w-2.5 rounded-sm" style={{ background: v.status === "missed" ? "#e5e7eb" : (v.overall ?? 0) >= 75 ? C.green : (v.overall ?? 0) >= 50 ? "#2f6fdf" : (v.overall ?? 0) >= 25 ? "#f2a33a" : C.red }} />)}</span></td>
              <td className="pr-4"><span className="ml-auto block w-fit"><EffortRing value={g?.effort ?? null} size={30} /></span></td>
            </tr>); })}</tbody>
        </table>
      </div>
    </div>
  );
}
