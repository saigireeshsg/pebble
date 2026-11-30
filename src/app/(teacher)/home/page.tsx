"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Megaphone, Plus } from "lucide-react";
import { useTeacher } from "@/components/TeacherContext";
import { listPairs, latestPair } from "@/lib/pairs";
import { loadSection, SectionData } from "@/lib/section";
import { createCheck, ChapterHealth } from "@/lib/health";
import { HealthRing } from "@/components/HealthRing";
import { GoalCard } from "@/components/GoalCard";
import { Button, Empty } from "@/components/ui";
import { TopicBadge } from "@/lib/icons";
import { fmtDate, waShareLink } from "@/lib/constants";
import { C, TestBrief, TestCard, loadTestBriefs } from "@/components/Overview";

const col = (h: number | null) => (h == null ? C.grey : h >= 75 ? C.green : h >= 45 ? "#f2a33a" : C.red);

export default function Home() {
  const { teacher } = useTeacher();
  const router = useRouter();
  const [d, setD] = useState<SectionData | null | undefined>(undefined);
  const [briefs, setBriefs] = useState<Record<string, TestBrief>>({});
  const [pick, setPick] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    listPairs().then(async (all) => {
      const p = latestPair(all); if (!p) { setD(null); return; }
      const x = await loadSection(p.classId, p.subject || null); setD(x);
      if (x) setBriefs(await loadTestBriefs(x.vivas.slice(0, 12).map((v) => v.id)));
    });
  }, []);

  if (d === undefined) return <div className="h-64 animate-pulse rounded-[14px] bg-white" />;
  if (!d) return <Empty emoji="🏫" title="Add your section" text="Create your section and add students with a parent's mobile number." action={<Link href="/classes"><Button>Add section</Button></Link>} />;

  const chapters = [...d.health.chapters].sort((a, b) => (a.part ?? 0) - (b.part ?? 0) || (a.number ?? 0) - (b.number ?? 0));
  const tested = chapters.filter((c) => c.vivas.length > 0);
  const ch = chapters.find((c) => c.id === pick) || chapters.find((c) => c.status === "teaching") || tested[0] || null;
  const live = d.vivas.filter((v) => !v.closed);
  const recent = d.vivas.filter((v) => v.closed).slice(0, 3);
  const nudge = live.find((v) => v.submitted.length < v.roster.length);
  async function testChapter(c: ChapterHealth) {
    setBusy(true);
    const lag = c.concepts.filter((k) => k.health == null || k.health < 0.6).slice(0, 4).map((k) => k.name);
    try { router.push(`/assessments/${await createCheck({ classId: d!.cls.id, grade: d!.cls.grade, subject: d!.subject, chapterId: c.id, chapterTitle: c.title, title: c.title, topic: lag.join(", "), prompt: "" })}/quick`); } catch { setBusy(false); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-mute">Hello, {(teacher.name || "").split(" ")[0] || "teacher"}</p><h1 className="text-2xl font-extrabold">{d.cls.grade}{d.cls.section} · {d.subject}</h1></div>
        <Link href="/assessments/new"><Button><Plus className="h-4 w-4" /> New assessment</Button></Link>
      </div>

      {nudge && (
        <div className="flex flex-wrap items-center gap-3 rounded-[14px] p-3.5" style={{ background: C.amberBg }}>
          <Megaphone className="h-5 w-5" style={{ color: C.amber }} />
          <p className="min-w-0 flex-1 text-sm font-bold">{nudge.roster.length - nudge.submitted.length} of {nudge.roster.length} haven&apos;t submitted “{nudge.title}”</p>
          <a href={waShareLink(`Reminder: please finish the ${d.subject} assessment "${nudge.title}". Open: ${typeof window !== "undefined" ? location.origin : ""}/a/${nudge.share_code}`)} target="_blank" rel="noreferrer"><Button size="sm" variant="secondary">Remind on WhatsApp</Button></a>
        </div>
      )}

      {/* chapter health: every chapter at a glance */}
      <section className="rounded-[14px] border border-line bg-white p-4">
        <div className="flex flex-wrap items-center gap-4">
          <HealthRing value={d.health.health} size={64} stroke={7} />
          <div className="min-w-0 flex-1"><p className="font-extrabold">Chapter health</p><p className="text-xs text-mute">{tested.length} of {chapters.length} chapters assessed · tap a chapter</p></div>
          <div className="flex gap-3 text-[11px] font-bold text-mute">{[["Strong", C.green], ["Getting there", "#f2a33a"], ["Weak", C.red], ["Not assessed", "#d6d9e0"]].map(([l, c]) => <span key={l} className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: c }} />{l}</span>)}</div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {chapters.map((c) => (
            <button key={c.id} onClick={() => setPick(c.id)} className={clsx("min-w-0 rounded-[10px] border p-2.5 text-left transition", ch?.id === c.id ? "border-brand-500 ring-2 ring-brand-100" : "border-line hover:border-brand-300")}>
              <div className="flex items-center gap-1.5"><TopicBadge title={c.title} size={22} /><span className="text-[11px] font-bold text-mute">Ch {c.number ?? "–"}</span><span className="ml-auto text-sm font-extrabold" style={{ color: c.health == null ? "#a0a3ad" : col(c.health) }}>{c.health ?? "–"}</span></div>
              <p className="mt-1 truncate text-xs font-bold">{c.title}</p>
              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-[#eef0f4]"><span className="block h-full rounded-full" style={{ width: `${c.health ?? 0}%`, background: col(c.health) }} /></span>
              <p className="mt-1 text-[10px] font-bold text-mute">{c.vivas.length ? `${c.vivas.length} assessment${c.vivas.length > 1 ? "s" : ""}` : c.status === "teaching" ? "Teaching · not assessed" : "Not assessed"}</p>
            </button>
          ))}
        </div>
        {ch && (
          <div className="mt-4 rounded-[12px] bg-canvas p-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="min-w-0 flex-1 truncate text-sm font-extrabold">{ch.title}</p>
              <Button size="sm" loading={busy} onClick={() => testChapter(ch)}>{ch.vivas.length ? "Test the weak spots" : "Assess this chapter"}</Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ch.concepts.length === 0 && <span className="text-xs text-mute">Concepts appear after the first assessment on this chapter.</span>}
              {ch.concepts.map((k) => <span key={k.id} className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ color: k.health == null ? C.grey : col(Math.round(k.health * 100)), background: k.health == null ? C.greyBg : k.health >= 0.75 ? C.greenBg : k.health >= 0.45 ? C.amberBg : C.redBg }}>{k.name}</span>)}
            </div>
            {ch.vivas.length > 0 && <p className="mt-2 text-[11px] text-mute">Last assessed {fmtDate(ch.vivas[ch.vivas.length - 1].created_at)}</p>}
          </div>
        )}
      </section>

      {/* live + recent */}
      <section>
        <div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold">Live now <span className="text-mute">· {live.length}</span></h2><Link href="/assessments" className="text-sm font-bold text-brand-600">All assessments →</Link></div>
        {live.length === 0 ? <p className="rounded-[14px] border border-dashed border-line bg-white p-4 text-sm text-mute">Nothing live. Pick a chapter above and assess it.</p> :
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{live.map((v) => <TestCard key={v.id} v={v} brief={briefs[v.id]} chapter={chapters.find((c) => c.id === v.chapter_id)?.title} />)}</div>}
      </section>
      {recent.length > 0 && (
        <section>
          <h2 className="mb-2 font-extrabold">Recent results</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{recent.map((v) => <TestCard key={v.id} v={v} brief={briefs[v.id]} chapter={chapters.find((c) => c.id === v.chapter_id)?.title} />)}</div>
        </section>
      )}

      <GoalCard d={d} compact />
    </div>
  );
}
