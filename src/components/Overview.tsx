"use client";
import Link from "next/link";
import clsx from "clsx";
import { TrendingDown, TrendingUp, ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { ChapterHealth, SubjectHealth } from "@/lib/health";
import { healthColor } from "@/lib/health";
import type { StudentGrowth } from "@/lib/growth";
import { Sparkline } from "@/lib/growth";
import type { LiveViva } from "@/lib/section";
import { TRENDS, Trend } from "@/lib/analytics";
import { HealthRing } from "./HealthRing";
import { Avatar } from "./ui";
import { TopicBadge } from "@/lib/icons";
import { fmtDate } from "@/lib/constants";

export const C = { green: "#14a06b", greenBg: "#e7f7ef", red: "#e0484f", redBg: "#fdecec", amber: "#a86a04", amberBg: "#fff4dc", brand: "#7c5cff", brandBg: "#f2efff", grey: "#5b6b86", greyBg: "#eef1f6" };

export function Stat({ big, label, color }: { big: React.ReactNode; label: string; color?: string }) {
  return <div className="rounded-[12px] border border-line bg-white px-4 py-3"><p className="text-2xl font-extrabold" style={{ color }}>{big}</p><p className="text-xs font-bold text-mute">{label}</p></div>;
}

export function Tag({ children, tone = "grey", title }: { children: React.ReactNode; tone?: "green" | "red" | "amber" | "brand" | "grey"; title?: string }) {
  const col = { green: [C.green, C.greenBg], red: [C.red, C.redBg], amber: [C.amber, C.amberBg], brand: [C.brand, C.brandBg], grey: [C.grey, C.greyBg] }[tone];
  return <span title={title} className="inline-flex max-w-full rounded-full px-2.5 py-1 text-xs font-bold" style={{ color: col[0], background: col[1] }}><span className="truncate">{children}</span></span>;
}

export type Mover = { id: string; name: string; g: StudentGrowth; delta: number | null };
export function movers(students: { id: string; name: string }[], growth: Record<string, StudentGrowth>) {
  const all = students.map((s) => ({ ...s, g: growth[s.id], delta: growth[s.id]?.growth ?? null })).filter((m) => m.g);
  const up = all.filter((m) => (m.delta ?? 0) >= 5 || m.g.trend === "rising").sort((a, b) => (b.delta ?? 0) - (a.delta ?? 0));
  const down = all.filter((m) => !up.includes(m) && ((m.delta ?? 0) <= -5 || m.g.trend === "at_risk" || m.g.trend === "trying")).sort((a, b) => (a.delta ?? 0) - (b.delta ?? 0));
  return { up, down, all };
}

/** Two boards: consistently improving, consistently falling behind. */
export function MoversBoard({ students, growth, onStudent }: { students: { id: string; name: string }[]; growth: Record<string, StudentGrowth>; onStudent?: (id: string) => void }) {
  const { up, down } = movers(students, growth);
  return <div className="grid gap-3 md:grid-cols-2"><MoverCol list={up} good onStudent={onStudent} /><MoverCol list={down} good={false} onStudent={onStudent} /></div>;
}
function MoverCol({ list, good, onStudent }: { list: Mover[]; good: boolean; onStudent?: (id: string) => void }) {
  return (
    <div className="rounded-[14px] border border-line bg-white p-4">
      <p className="flex items-center gap-1.5 text-sm font-extrabold" style={{ color: good ? C.green : C.red }}>{good ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}{good ? "Consistently improving" : "Falling behind"} <span className="ml-auto text-xl">{list.length}</span></p>
      <div className="mt-2 space-y-1">
        {list.length === 0 && <p className="py-3 text-sm text-mute">{good ? "Needs two assessments to show a rise." : "No one slipping. 🎉"}</p>}
        {list.slice(0, 6).map((m) => (
          <button key={m.id} onClick={() => onStudent?.(m.id)} className="flex w-full items-center gap-3 rounded-[10px] px-1 py-1.5 text-left hover:bg-canvas">
            <Avatar name={m.name} size={34} mood={good ? 1 : -1} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{m.name}</p><p className="text-[11px] font-bold text-mute">{m.g.completed}/{m.g.assigned} done{m.g.streak > 1 ? ` · 🔥${m.g.streak}` : ""}</p></div>
            {m.g.scores.length > 1 && <Sparkline values={m.g.scores} width={64} height={22} />}
            <span className="w-12 text-right text-sm font-extrabold" style={{ color: good ? C.green : C.red }}>{m.delta == null ? (m.g.trend === "at_risk" ? "low" : "–") : `${m.delta > 0 ? "+" : ""}${m.delta}`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const ORDER: Trend[] = ["rising", "steady", "irregular", "trying", "at_risk", "new"];
/** Every student in the section, sorted into effort × growth groups. */
export function ClassifiedStudents({ students, growth, onStudent }: { students: { id: string; name: string }[]; growth: Record<string, StudentGrowth>; onStudent?: (id: string) => void }) {
  const by = Object.fromEntries(ORDER.map((t) => [t, students.filter((s) => (growth[s.id]?.trend || "new") === t)])) as Record<Trend, typeof students>;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {ORDER.filter((t) => by[t].length).map((t) => (
        <div key={t} className="rounded-[14px] border border-line bg-white p-4">
          <div className="flex items-center justify-between"><span className={clsx("rounded-full px-2.5 py-1 text-xs font-bold", TRENDS[t].tone)}>{TRENDS[t].emoji} {TRENDS[t].label}</span><span className="text-xl font-extrabold">{by[t].length}</span></div>
          <div className="mt-3 flex flex-wrap gap-2">
            {by[t].map((s) => { const g = growth[s.id]; const last = g?.scores.at(-1);
              return (
                <button key={s.id} onClick={() => onStudent?.(s.id)} className="flex w-[64px] flex-col items-center gap-0.5 rounded-[10px] py-1 hover:bg-canvas" title={s.name}>
                  <Avatar name={s.name} size={40} mood={t === "at_risk" || t === "trying" ? -1 : t === "new" ? 0 : 1} />
                  <span className="w-full truncate text-center text-[11px] font-bold">{s.name.split(" ")[0]}</span>
                  {last != null && <span className="text-[10px] font-extrabold text-mute">{last}</span>}
                </button>); })}
          </div>
        </div>
      ))}
    </div>
  );
}

export type TestBrief = { avg: number | null; scored: number; good: string[]; bad: string[]; low: string[] };
export async function loadTestBriefs(ids: string[]): Promise<Record<string, TestBrief>> {
  if (!ids.length) return {};
  const sb = supabase();
  const [{ data: at }, { data: ii }] = await Promise.all([
    sb.from("attempts").select("assessment_id, student_id, status, attempt_summaries(overall_score)").in("assessment_id", ids),
    sb.from("assessment_insights").select("assessment_id, data").in("assessment_id", ids),
  ]);
  const out: Record<string, TestBrief> = {};
  for (const id of ids) {
    const sc = ((at as unknown as { assessment_id: string; student_id: string; status: string; attempt_summaries: { overall_score: number | null } | null }[]) || [])
      .filter((t) => t.assessment_id === id && t.status === "submitted" && t.attempt_summaries?.overall_score != null);
    const ideas = ((ii || []).find((x) => x.assessment_id === id)?.data as { ideas?: { kind: string; title: string }[] } | undefined)?.ideas || [];
    out[id] = {
      avg: sc.length ? Math.round(sc.reduce((s, t) => s + t.attempt_summaries!.overall_score!, 0) / sc.length) : null, scored: sc.length,
      good: ideas.filter((i) => i.kind === "strength").map((i) => i.title), bad: ideas.filter((i) => i.kind !== "strength").map((i) => i.title),
      low: sc.filter((t) => t.attempt_summaries!.overall_score! < 50).map((t) => t.student_id),
    };
  }
  return out;
}

/** Assessment card: chapter icon, status, submitted ring, average, top tags. */
export function TestCard({ v, brief, chapter }: { v: LiveViva; brief?: TestBrief; chapter?: string }) {
  const pct = v.roster.length ? v.submitted.length / v.roster.length : 0;
  return (
    <Link href={`/assessments/${v.id}`} className="block min-w-0 rounded-[14px] border border-line bg-white p-4 transition hover:border-brand-300">
      <div className="flex items-start gap-3">
        <TopicBadge title={chapter || v.title} size={40} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold">{v.title}</p>
          <p className="text-xs font-bold text-mute">{fmtDate(v.created_at)} · {v.closed ? "Closed" : "Live"}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-mute" />
      </div>
      <div className="mt-3 flex items-center gap-4">
        <HealthRing value={Math.round(pct * 100)} size={52} stroke={6} sub={`${v.submitted.length}/${v.roster.length}`} />
        <div><p className="text-2xl font-extrabold" style={{ color: brief?.avg == null ? undefined : brief.avg >= 70 ? C.green : brief.avg >= 45 ? C.amber : C.red }}>{brief?.avg ?? "–"}</p><p className="text-[11px] font-bold text-mute">class avg</p></div>
        {brief && brief.low.length > 0 && <div className="ml-auto text-right"><p className="text-2xl font-extrabold" style={{ color: C.red }}>{brief.low.length}</p><p className="text-[11px] font-bold text-mute">below 50</p></div>}
      </div>
      {brief && (brief.good.length > 0 || brief.bad.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-1.5">{brief.good.slice(0, 1).map((t) => <Tag key={t} tone="green">✓ {t}</Tag>)}{brief.bad.slice(0, 2).map((t) => <Tag key={t} tone="red">✗ {t}</Tag>)}</div>
      )}
    </Link>
  );
}
