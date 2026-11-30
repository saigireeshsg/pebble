"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BarChart3, BookOpen, Megaphone, Plus, Target, TrendingDown, Pencil } from "lucide-react";
import { useTeacher } from "@/components/TeacherContext";
import { listPairs, latestPair } from "@/lib/pairs";
import { SectionSwitch } from "@/components/SectionSwitch";
import { loadSection, SectionData } from "@/lib/section";
import type { ChapterHealth } from "@/lib/health";
import { Sparkline } from "@/lib/growth";
import { Goal, loadGoal, standing, STATUS } from "@/lib/goals";
import { GoalCard, classPoints } from "@/components/GoalCard";
import { Button, Empty, Modal } from "@/components/ui";
import { TopicBadge } from "@/lib/icons";
import { fmtDate, waShareLink } from "@/lib/constants";
import { C, TestBrief, loadTestBriefs, movers } from "@/components/Overview";

const col = (h: number | null) => (h == null ? "#c9ccd6" : h >= 75 ? C.green : h >= 45 ? "#f2a33a" : C.red);
type Action = { key: string; icon: React.ReactNode; tone: string; title: string; detail: string; cta: React.ReactNode };

export default function Home() {
  const { teacher } = useTeacher();
  const [d, setD] = useState<SectionData | null | undefined>(undefined);
  const [briefs, setBriefs] = useState<Record<string, TestBrief>>({});
  const [goal, setGoal] = useState<Goal | null>(null);
  const [sheet, setSheet] = useState<ChapterHealth | null>(null);
  const [goalOpen, setGoalOpen] = useState(false);
  const [pairs, setPairs] = useState<{ classId: string; grade: number; section: string }[]>([]);
  useEffect(() => {
    listPairs().then(async (all) => {
      setPairs(all); const p = latestPair(all); if (!p) { setD(null); return; }
      const x = await loadSection(p.classId, p.subject || null); setD(x);
      if (x) { const [b, g] = await Promise.all([loadTestBriefs(x.vivas.slice(0, 4).map((v) => v.id)), loadGoal(x.cls.id, x.subject)]); setBriefs(b); setGoal(g); }
    });
  }, []);

  if (d === undefined) return <div className="h-64 animate-pulse rounded-[16px] bg-white" />;
  if (!d) return <Empty emoji="🏫" title="Add your section" text="Create your section and add students with a parent's mobile number." action={<Link href="/classes"><Button>Add section</Button></Link>} />;

  const chapters = [...d.health.chapters].sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  const students = d.health.students;
  const live = d.vivas.find((v) => !v.closed);
  const last = d.vivas.find((v) => v.closed);
  const lb = last ? briefs[last.id] : undefined;
  const weak = chapters.filter((c) => c.health != null && c.vivas.length).sort((a, b) => (a.health ?? 0) - (b.health ?? 0))[0];
  const untested = chapters.find((c) => (c.status === "done" || c.status === "teaching") && !c.vivas.length);
  const { down } = movers(students, d.growth);
  const origin = typeof window !== "undefined" ? location.origin : "";

  // The few things worth doing today, most urgent first. Each has exactly one main button.
  const actions: Action[] = [];
  if (live && live.submitted.length < live.roster.length) actions.push({ key: "live", icon: <Megaphone className="h-5 w-5" />, tone: C.amber,
    title: `${live.roster.length - live.submitted.length} haven't answered yet`, detail: `${live.title} · due ${fmtDate(live.due_at)}`,
    cta: <a href={waShareLink(`Reminder: please finish the ${d.subject} assessment "${live.title}". Open: ${origin}/a/${live.share_code}`)} target="_blank" rel="noreferrer"><Button size="sm">Remind</Button></a> });
  if (last && lb) actions.push({ key: "res", icon: <BarChart3 className="h-5 w-5" />, tone: C.brand,
    title: `${last.title}: class scored ${lb.avg ?? "–"}`, detail: lb.low.length ? `${lb.low.length} students below 50${lb.bad[0] ? ` · “${lb.bad[0]}”` : ""}` : "Everyone above 50",
    cta: <Link href={`/assessments/${last.id}`}><Button size="sm" variant="secondary">See who</Button></Link> });
  if (weak && (weak.health ?? 100) < 60) { const k = weak.concepts.filter((x) => x.health != null).sort((a, b) => (a.health ?? 0) - (b.health ?? 0))[0];
    actions.push({ key: "weak", icon: <Target className="h-5 w-5" />, tone: C.red, title: `Ch ${weak.number} ${weak.title} is weak`, detail: k ? `Most stuck on: ${k.name}` : `Health ${weak.health}`,
      cta: <Link href={`/assessments/new?chapter=${weak.id}`}><Button size="sm">Retest</Button></Link> }); }
  if (down.length) actions.push({ key: "down", icon: <TrendingDown className="h-5 w-5" />, tone: C.red, title: `${down.length} students slipping`, detail: down.slice(0, 3).map((m) => m.name.split(" ")[0]).join(", "),
    cta: <Link href="/students"><Button size="sm" variant="secondary">See</Button></Link> });
  if (untested) actions.push({ key: "un", icon: <BookOpen className="h-5 w-5" />, tone: C.grey, title: `Ch ${untested.number} not assessed yet`, detail: untested.title,
    cta: <Link href={`/assessments/new?chapter=${untested.id}`}><Button size="sm" variant="secondary">Create</Button></Link> });

  // class trend from closed assessments only (a live one with 2 answers would skew it)
  const closedIds = new Set(d.vivas.filter((v) => v.closed).map((v) => v.id));
  const pts = classPoints(d, closedIds).sort((a, b) => a.date.localeCompare(b.date));
  const st = goal ? standing(goal, pts, false) : null;
  const h = new Date().getHours();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-mute">{h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, {(teacher.name || "").split(" ")[0] || "teacher"}</p>
          <h1 className="text-2xl font-extrabold">{d.cls.grade}{d.cls.section} · {d.subject}</h1>
          <div className="mt-2"><SectionSwitch pairs={pairs} current={d.cls.id} /></div>
        </div>
        <Link href="/assessments/new" className="hidden md:block"><Button><Plus className="h-4 w-4" /> New assessment</Button></Link>
      </div>

      {/* 1. what to do now */}
      <section>
        <h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-mute">Do next</h2>
        {actions.length === 0 ? <p className="rounded-[16px] border border-line bg-white p-4 text-sm">All caught up. 🎉</p> : (
          <div className="overflow-hidden rounded-[16px] border border-line bg-white">
            {actions.slice(0, 3).map((a) => (
              <div key={a.key} className="flex items-center gap-3 border-b border-line p-3.5 last:border-0">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px]" style={{ color: a.tone, background: a.tone + "1a" }}>{a.icon}</span>
                <div className="min-w-0 flex-1"><p className="truncate font-bold">{a.title}</p><p className="truncate text-sm text-mute">{a.detail}</p></div>
                {a.cta}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. class pulse */}
      <section className="flex items-center gap-4 rounded-[16px] border border-line bg-white p-4">
        <div><p className="text-xs font-bold text-mute">Class average</p><p className="text-3xl font-extrabold">{st?.now ?? pts.at(-1)?.score ?? "–"}</p></div>
        <div className="min-w-0 flex-1">{pts.length > 1 && <Sparkline values={pts.map((p) => p.score)} width={180} height={40} />}<p className="text-xs text-mute">{pts.length ? `from ${pts[0].score} in ${new Date(pts[0].date).toLocaleDateString("en-IN", { month: "short" })}` : "after the first assessment"}</p></div>
        <button onClick={() => setGoalOpen(true)} className="text-right">
          <p className="flex items-center justify-end gap-1 text-xs font-bold text-mute">Goal {goal?.target_end ?? "–"} <Pencil className="h-3 w-3" /></p>
          {st ? <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ color: STATUS[st.status].color, background: STATUS[st.status].bg }}>{STATUS[st.status].label}</span> : <span className="text-xs font-bold text-brand-600">Set goal</span>}
        </button>
      </section>

      {/* 3. chapters: tap opens a sheet */}
      <section>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-extrabold uppercase tracking-wide text-mute">Chapter health</h2>
          <div className="flex gap-2.5 text-[11px] font-bold text-mute">{[["Working", C.green], ["Shaky", "#f2a33a"], ["Not working", C.red], ["Not checked", "#c9ccd6"]].map(([l, c]) => <span key={l} className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} />{l}</span>)}</div></div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {chapters.map((c) => (
            <button key={c.id} onClick={() => setSheet(c)} className="min-w-0 rounded-[12px] p-2 text-left text-white active:scale-[.97]" style={{ background: col(c.health) }} title={c.title}>
              <span className="text-xs font-extrabold opacity-90">Ch {c.number}</span>
              <p className="text-xl font-extrabold leading-tight">{c.health ?? "–"}</p>
              <p className="truncate text-[11px] font-semibold opacity-90">{c.title}</p>
            </button>
          ))}
        </div>
      </section>

      <Modal open={!!sheet} onClose={() => setSheet(null)} title={sheet ? `Ch ${sheet.number} · ${sheet.title}` : ""}>
        {sheet && (<>
          <div className="flex items-center gap-3">
            <TopicBadge title={sheet.title} size={40} />
            <p className="text-sm text-mute">{sheet.vivas.length ? `${sheet.vivas.length} assessment${sheet.vivas.length > 1 ? "s" : ""} · last ${fmtDate(sheet.vivas[sheet.vivas.length - 1].created_at)}` : "Not assessed yet"}</p>
            <span className="ml-auto text-3xl font-extrabold" style={{ color: col(sheet.health) }}>{sheet.health ?? "–"}</span>
          </div>
          <div className="mt-4 space-y-2">
            {sheet.concepts.length === 0 && <p className="text-sm text-mute">Topics appear after the first assessment.</p>}
            {[...sheet.concepts].sort((a, b) => (a.health ?? 2) - (b.health ?? 2)).map((k) => (
              <div key={k.id} className="grid grid-cols-[minmax(0,1fr)_80px_32px] items-center gap-2 text-sm">
                <span className="truncate font-semibold">{k.name}</span>
                <span className="h-2 overflow-hidden rounded-full bg-[#eef0f4]"><span className="block h-full rounded-full" style={{ width: `${(k.health ?? 0) * 100}%`, background: col(k.health == null ? null : k.health * 100) }} /></span>
                <span className="text-right font-bold">{k.health == null ? "–" : Math.round(k.health * 100)}</span>
              </div>
            ))}
          </div>
          <Link href={`/assessments/new?chapter=${sheet.id}`}><Button className="mt-5 w-full">{sheet.vivas.length ? "Retest weak topics" : "Assess this chapter"}</Button></Link>
        </>)}
      </Modal>
      <Modal open={goalOpen} onClose={() => setGoalOpen(false)} title="Class goal" wide><GoalCard d={d} onGoal={setGoal} /></Modal>
    </div>
  );
}
