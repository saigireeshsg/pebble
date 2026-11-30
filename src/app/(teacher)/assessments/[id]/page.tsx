"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, Copy, Lock, Check, X, ExternalLink, Eye, ListChecks, Play, Pause } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Avatar, Button, Spinner, Toast } from "@/components/ui";
import { DIMENSIONS, fmtDate, waShareLink } from "@/lib/constants";
import { TopicBadge } from "@/lib/icons";
import { HealthRing } from "@/components/HealthRing";
import { SkillRadar } from "@/components/SkillRadar";
import { StudentPreview } from "@/components/wizard/StudentPreview";
import { C, Tag } from "@/components/Overview";
import type { Assessment } from "@/lib/types";

type Stu = { id: string; name: string };
type AI = { misconceptions_found?: string[]; key_points_missed?: string[]; key_points_covered?: string[]; bloom_reached?: string; scores?: { dimension: string; score: number }[] };
type Ans = { id: string; status: string; flags: string[]; duration_sec: number | null; audio_path: string | null; transcript: string | null; ai: AI | null; question_id: string };
type Att = { id: string; student_id: string; status: string; reviewed_at: string | null; answers: Ans[]; attempt_summaries: { overall_score: number | null; dimension_avgs: Record<string, number> | null } | null };
type Q = { id: string; ord: number; text: string; bloom_level: string | null; skill: string | null; time_limit_sec: number; teacher_audio_url: string | null; image_url: string | null; key_points: string[] | null; misconceptions: string[] | null; scoring_guide: string | null; marks: number | null; model_answer: string | null };

const ASPECT: Record<string, string> = { knowledge: "Accuracy", reasoning: "Reasoning", comprehension: "On the question", clarity: "Structure", communication: "Clear, not vague", fluency: "Flow", confidence: "Confidence" };
const PURPOSE: Record<string, string> = { Remember: "Recall the facts", Understand: "Explain in own words", Apply: "Use it in a new situation", Analyse: "Break down and compare", Analyze: "Break down and compare", Evaluate: "Judge and justify", Create: "Design something new" };
const ansScore = (x?: Ans) => { const sc = x?.ai?.scores?.map((s) => s.score).filter((n) => typeof n === "number") || []; return sc.length ? Math.round((sc.reduce((a, b) => a + b, 0) / sc.length) * 25) : null; };
const tone = (v: number | null | undefined) => (v == null ? { c: C.grey, bg: C.greyBg } : v >= 75 ? { c: C.green, bg: C.greenBg } : v >= 50 ? { c: "#2f6fdf", bg: "#e6f0ff" } : v >= 25 ? { c: C.amber, bg: C.amberBg } : { c: C.red, bg: C.redBg });

export default function Results() {
  const { id } = useParams<{ id: string }>();
  const [a, setA] = useState<(Assessment & { ncert_chapters: { title: string } | null }) | null>(null);
  const [qs, setQs] = useState<Q[]>([]);
  const [students, setStudents] = useState<Stu[]>([]);
  const [label, setLabel] = useState("");
  const [atts, setAtts] = useState<Att[]>([]);
  const [side, setSide] = useState<{ mode: "preview" | "rubric"; i: number } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const sb = supabase();
    await sb.rpc("teacher_refresh_assessment", { p_assessment: id });
    const [{ data: as }, { data: qq }, { data: ac }, { data: at }] = await Promise.all([
      sb.from("assessments").select("*, ncert_chapters(title)").eq("id", id).maybeSingle(),
      sb.from("questions").select("id, ord, text, bloom_level, skill, time_limit_sec, teacher_audio_url, image_url, key_points, misconceptions, scoring_guide, marks, model_answer").eq("assessment_id", id).order("ord"),
      sb.from("assessment_classes").select("classes(grade, section, students(id, name, active))").eq("assessment_id", id),
      sb.from("attempts").select("id, student_id, status, reviewed_at, answers(id, status, flags, duration_sec, audio_path, transcript, ai, question_id), attempt_summaries(overall_score, dimension_avgs)").eq("assessment_id", id),
    ]);
    type AC = { classes: { grade: number; section: string; students: (Stu & { active: boolean })[] } | null };
    const acs = (ac as unknown as AC[]) || [];
    setA(as as never); setQs((qq as Q[]) || []); setAtts((at as unknown as Att[]) || []);
    setLabel(acs.map((x) => (x.classes ? `${x.classes.grade}${x.classes.section}` : "")).join(", "));
    setStudents(acs.flatMap((x) => (x.classes?.students || []).filter((s) => s.active)).sort((p, q) => p.name.localeCompare(q.name)));
  }, [id]);
  useEffect(() => { load(); }, [load]);
  const live = atts.some((t) => t.status === "in_progress" || t.answers.some((x) => ["submitted", "processing"].includes(x.status)));
  useEffect(() => { if (!live) return; const t = setInterval(load, 8000); return () => clearInterval(t); }, [live, load]);

  const byStudent = useMemo(() => Object.fromEntries(atts.map((t) => [t.student_id, t])), [atts]);
  if (!a) return <Spinner />;

  const nameOf = (sid: string) => students.find((s) => s.id === sid)?.name || "Student";
  const totalMarks = qs.reduce((n, q) => n + (q.marks || 0), 0);
  const done = students.filter((s) => byStudent[s.id]?.status === "submitted");
  const scored = done.filter((s) => byStudent[s.id].attempt_summaries?.overall_score != null);
  const avg = scored.length ? Math.round(scored.reduce((n, s) => n + byStudent[s.id].attempt_summaries!.overall_score!, 0) / scored.length) : null;
  const closed = a.status === "closed" || (!!a.due_at && new Date(a.due_at) < new Date());
  const link = typeof window !== "undefined" ? `${window.location.origin}/a/${a.share_code}` : "";
  // common errors across the class, each tied to the students who made it
  const errs = new Map<string, { kind: "red" | "amber"; ids: Set<string> }>();
  for (const s of done) for (const x of byStudent[s.id].answers) {
    for (const m of x.ai?.misconceptions_found || []) { const e = errs.get(m) || { kind: "red" as const, ids: new Set<string>() }; e.ids.add(s.id); errs.set(m, e); }
    for (const m of x.ai?.key_points_missed || []) { const e = errs.get(m) || { kind: "amber" as const, ids: new Set<string>() }; e.ids.add(s.id); errs.set(m, e); }
  }
  const errList = [...errs.entries()].sort((p, q) => (p[1].kind === q[1].kind ? q[1].ids.size - p[1].ids.size : p[1].kind === "red" ? -1 : 1)).slice(0, 10);
  const hit = err ? errs.get(err)?.ids : null;
  const dim = (sid: string, k: string) => byStudent[sid]?.attempt_summaries?.dimension_avgs?.[k] ?? null;

  async function release() { await supabase().from("assessments").update({ results_released_at: new Date().toISOString() }).eq("id", id); setToast("Results released"); load(); }
  async function closeNow() { if (!confirm("Close now? Students can no longer answer.")) return; await supabase().from("assessments").update({ status: "closed", due_at: new Date().toISOString() }).eq("id", id); load(); }

  return (
    <div className="space-y-5 pb-10">
      <div>
        <Link href="/assessments" className="inline-flex items-center gap-1 text-sm font-bold text-mute"><ArrowLeft className="h-4 w-4" /> Assessments</Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <TopicBadge title={a.ncert_chapters?.title || a.title} subject={a.subject} size={48} />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold leading-tight">{a.title}</h1>
            <div className="mt-1.5 flex flex-wrap gap-1.5"><Tag tone={closed ? "grey" : "green"}>{closed ? "Closed" : "● Live"}</Tag><Tag tone="brand">{label} · {a.subject}</Tag><Tag>Given {fmtDate(a.opens_at || a.created_at)}</Tag><Tag>Due {fmtDate(a.due_at)}</Tag></div>
          </div>
          {!closed && <Button size="sm" variant="secondary" onClick={() => { navigator.clipboard.writeText(link); setToast("Link copied"); }}><Copy className="h-4 w-4" /> Link</Button>}
          {!closed && <Button size="sm" variant="ghost" onClick={closeNow}><Lock className="h-4 w-4" /> Close</Button>}
          {!a.results_released_at && <Button size="sm" variant="success" disabled={!scored.length} onClick={release}><Check className="h-4 w-4" /> Release results</Button>}
        </div>
      </div>

      {/* the test: two ways to look at it, in a side panel */}
      <section className="flex flex-wrap items-center gap-2 rounded-[14px] border border-line bg-white p-3">
        <span className="px-1 text-sm font-extrabold">{qs.length} questions</span>
        {qs.map((q, i) => <button key={q.id} onClick={() => setSide({ mode: side?.mode || "rubric", i })} className="h-9 rounded-[9px] border border-line px-3 text-sm font-bold hover:border-brand-300">Q{q.ord}</button>)}
        <span className="ml-auto flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => setSide({ mode: "preview", i: 0 })}><Eye className="h-4 w-4" /> Student view</Button>
          <Button size="sm" variant="secondary" onClick={() => setSide({ mode: "rubric", i: 0 })}><ListChecks className="h-4 w-4" /> Questions & rubric</Button>
        </span>
      </section>

      {/* results first: who submitted, their marks, and listen right here */}
      <section className="overflow-hidden rounded-[14px] border border-line bg-white">
        <div className="flex items-center gap-3 border-b border-line p-3.5">
          <HealthRing value={students.length ? Math.round((done.length / students.length) * 100) : 0} size={48} stroke={5} sub={`${done.length}/${students.length}`} />
          <div className="min-w-0 flex-1"><p className="font-extrabold">Submitted · {done.length}</p><p className="text-xs text-mute">Class average <b style={{ color: tone(avg).c }}>{avg ?? "–"}</b>{totalMarks ? ` · out of ${totalMarks} marks` : ""} · tap a name for details</p></div>
        </div>
        {done.length === 0 && <p className="p-4 text-sm text-mute">No one has submitted yet.</p>}
        <ul className="divide-y divide-line">
          {[...done].sort((x, y) => (byStudent[x.id].attempt_summaries?.overall_score ?? 999) - (byStudent[y.id].attempt_summaries?.overall_score ?? 999)).map((s) => {
            const t = byStudent[s.id]; const v = t.attempt_summaries?.overall_score ?? null; const tn = tone(v);
            const paths = t.answers.filter((x) => x.audio_path && !x.audio_path.startsWith("demo/")).sort((x, y) => (qs.find((q) => q.id === x.question_id)?.ord ?? 0) - (qs.find((q) => q.id === y.question_id)?.ord ?? 0)).map((x) => x.audio_path!);
            return (
              <li key={s.id} className={clsx("flex items-center gap-2.5 px-3.5 py-2.5", hit && !hit.has(s.id) && "opacity-30")}>
                <button onClick={() => setOpen(s.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                  <Avatar name={s.name} size={32} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{s.name}</span>
                    <span className="flex gap-1 pt-0.5">{qs.map((q) => { const sc = ansScore(t.answers.find((x) => x.question_id === q.id)); return <span key={q.id} title={`Q${q.ord}: ${sc ?? "–"}`} className="h-1.5 w-5 rounded-full" style={{ background: sc == null ? "#e5e7eb" : tone(sc).c }} />; })}</span></span>
                </button>
                <span className="w-14 text-right"><span className="block text-base font-extrabold" style={{ color: tn.c }}>{v ?? "…"}</span>{v != null && totalMarks > 0 && <span className="block text-[10px] font-bold text-mute">{Math.round((v / 100) * totalMarks)}/{totalMarks}</span>}</span>
                <PlayAll paths={paths} onNoAudio={() => setOpen(s.id)} />
              </li>); })}
        </ul>
        {students.length > done.length && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line bg-canvas/60 px-3.5 py-2.5">
            <span className="text-xs font-bold text-mute">Not yet · {students.length - done.length}</span>
            <span className="flex flex-wrap -space-x-1.5">{students.filter((s) => !done.includes(s)).slice(0, 14).map((s) => <span key={s.id} title={s.name} className="rounded-full ring-2 ring-white"><Avatar name={s.name} size={24} mood={0} /></span>)}</span>
            {!closed && <a href={waShareLink(`Reminder: please finish the ${a.subject || ""} assessment "${a.title}". Open: ${link}`)} target="_blank" rel="noreferrer" className="ml-auto text-xs font-bold text-[#a86a04]">Remind on WhatsApp</a>}
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* who needs you: four boxes, no overlapping dots */}
        <section className="rounded-[14px] border border-line bg-white p-4">
          <p className="font-extrabold">Who needs you</p>
          <p className="text-xs text-mute">Grouped by right ideas (accuracy) and how smoothly they spoke (flow)</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {([["Needs help", "low accuracy · low flow", C.red, C.redBg, (x: number, y: number) => x < 2.5 && y < 2.5],
               ["Knows it, can't say it", "good ideas · halting", C.amber, C.amberBg, (x: number, y: number) => x >= 2.5 && y < 2.5],
               ["Fluent, wrong idea", "speaks well · wrong ideas", "#2f6fdf", "#e6f0ff", (x: number, y: number) => x < 2.5 && y >= 2.5],
               ["Secure", "right ideas · clear", C.green, C.greenBg, (x: number, y: number) => x >= 2.5 && y >= 2.5]] as const).map(([l, sub, c, bg, f]) => {
              const list = scored.filter((s) => f(dim(s.id, "knowledge") ?? 1, dim(s.id, "fluency") ?? 1));
              return (
                <div key={l} className="min-w-0 rounded-[12px] p-2.5" style={{ background: bg }}>
                  <p className="flex items-center justify-between text-xs font-extrabold" style={{ color: c }}>{l}<span className="text-base">{list.length}</span></p>
                  <p className="text-[10px] font-semibold" style={{ color: c, opacity: 0.8 }}>{sub}</p>
                  <div className="mt-2 flex flex-wrap gap-1">{list.map((s) => (
                    <button key={s.id} onClick={() => setOpen(s.id)} className={clsx("flex max-w-full items-center gap-1 rounded-full bg-white py-0.5 pl-0.5 pr-2 text-[11px] font-bold", hit && !hit.has(s.id) && "opacity-30")}>
                      <Avatar name={s.name} size={20} /><span className="truncate">{s.name.split(" ")[0]}</span></button>))}</div>
                </div>); })}
          </div>
        </section>

        {/* common errors: tap to see who */}
        <section className="rounded-[14px] border border-line bg-white p-4">
          <p className="font-extrabold">Common errors</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {errList.length === 0 ? <p className="text-sm text-mute">{scored.length ? "No common errors." : "Shows once answers are scored."}</p> : errList.map(([k, v]) => (
              <button key={k} onClick={() => setErr(err === k ? null : k)} className={clsx("max-w-full rounded-full ring-2", err === k ? "ring-ink" : "ring-transparent")}><Tag tone={v.kind}>{v.kind === "red" ? "✗" : "○"} {k} · {v.ids.size}</Tag></button>
            ))}
          </div>
          {hit && <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">{[...hit].map((sid) => <button key={sid} onClick={() => setOpen(sid)} className="flex items-center gap-1.5 rounded-full border border-line py-0.5 pl-0.5 pr-2.5 text-xs font-bold"><Avatar name={nameOf(sid)} size={24} mood={-1} />{nameOf(sid).split(" ")[0]}</button>)}</div>}
        </section>
      </div>

      {side && qs[side.i] && <TestPanel a={a} qs={qs} side={side} setSide={setSide} />}
      {open && byStudent[open] && <StudentPanel att={byStudent[open]} name={nameOf(open)} qs={qs} delta={null} assessmentId={id} onClose={() => setOpen(null)} />}
      <Toast text={toast} />
    </div>
  );
}

/** Side panel for the test itself: what students saw, or the question with its rubric. */
function TestPanel({ a, qs, side, setSide }: { a: Assessment & { ncert_chapters: { title: string } | null }; qs: Q[]; side: { mode: "preview" | "rubric"; i: number }; setSide: (s: { mode: "preview" | "rubric"; i: number } | null) => void }) {
  const q = qs[side.i];
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30" onClick={() => setSide(null)}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[440px] flex-col overflow-y-auto bg-white shadow-2xl" data-testid="test-panel">
        <div className="flex items-center gap-2 border-b border-line p-3">
          {([["preview", "Student view"], ["rubric", "Questions & rubric"]] as const).map(([m, l]) => <button key={m} onClick={() => setSide({ ...side, mode: m })} className={clsx("h-9 rounded-[9px] px-3 text-sm font-bold", side.mode === m ? "bg-ink text-white" : "text-mute")}>{l}</button>)}
          <button onClick={() => setSide(null)} aria-label="Close" className="ml-auto grid h-9 w-9 place-items-center rounded-[10px] bg-canvas"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex gap-1.5 border-b border-line p-3">{qs.map((y, i) => <button key={y.id} onClick={() => setSide({ ...side, i })} className={clsx("h-8 rounded-[8px] px-3 text-sm font-bold", i === side.i ? "bg-brand-500 text-white" : "border border-line")}>Q{y.ord}</button>)}</div>
        {side.mode === "preview" ? (
          <div className="p-4"><StudentPreview title={a.ncert_chapters?.title || a.title} subject={a.subject || undefined} questions={qs.map((x) => ({ ...x, key_points: x.key_points || [], misconceptions: x.misconceptions || [] }))} start={side.i} onIndex={(i) => setSide({ ...side, i })} height={560} /></div>
        ) : (
          <div className="space-y-4 p-4">
            <p className="text-lg font-bold leading-snug">{q.text}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {q.image_url && <img src={q.image_url} alt="" className="w-full rounded-[10px] border border-line" />}
            <div className="flex flex-wrap gap-1.5"><Tag tone="brand">🎯 {q.skill || PURPOSE[q.bloom_level || ""] || "Check understanding"}</Tag>{q.bloom_level && <Tag>Bloom · {q.bloom_level}</Tag>}<Tag>⏱ {q.time_limit_sec}s</Tag></div>
            {q.model_answer && <div><p className="mb-1.5 text-xs font-extrabold uppercase text-mute">Model answer · {q.marks} marks</p><p className="text-sm">{q.model_answer}</p></div>}
            {q.scoring_guide && <div><p className="mb-1.5 text-xs font-extrabold uppercase text-mute">Rubric</p><ul className="space-y-1 text-sm">{q.scoring_guide.split("; ").map((r) => <li key={r}>{r}</li>)}</ul></div>}
            {!!q.key_points?.length && <div><p className="mb-1.5 text-xs font-extrabold uppercase text-mute">A strong answer covers</p><div className="flex flex-wrap gap-1.5">{q.key_points.map((k) => <Tag key={k} tone="green">✓ {k}</Tag>)}</div></div>}
            {!!q.misconceptions?.length && <div><p className="mb-1.5 text-xs font-extrabold uppercase text-mute">Listen for</p><div className="flex flex-wrap gap-1.5">{q.misconceptions.map((k) => <Tag key={k} tone="red">✗ {k}</Tag>)}</div></div>}
            <div><p className="mb-1.5 text-xs font-extrabold uppercase text-mute">Scored on, 1–4 each</p><div className="flex flex-wrap gap-1.5">{DIMENSIONS.map((d) => <Tag key={d.id}>{ASPECT[d.id]}</Tag>)}</div></div>
          </div>
        )}
      </aside>
    </div>
  );
}

/** Right-side panel: the recording, the words, and the scores as pictures. */
function StudentPanel({ att, name, qs, focus, delta, assessmentId, onClose }: { att: Att; name: string; qs: Q[]; focus?: string; delta: number | null; assessmentId: string; onClose: () => void }) {
  const [qid, setQid] = useState(focus || qs[0]?.id);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const x = att.answers.find((y) => y.question_id === qid);
  const q = qs.find((y) => y.id === qid);
  const overall = att.attempt_summaries?.overall_score ?? null;
  useEffect(() => {
    const paths = att.answers.map((y) => y.audio_path).filter((p): p is string => !!p);
    if (!paths.length) return;
    supabase().storage.from("answers").createSignedUrls(paths, 3600).then(({ data }) => { setUrls(Object.fromEntries((data || []).filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]))); setLoaded(true); });
  }, [att]);
  const url = x?.audio_path ? urls[x.audio_path] : undefined;
  const dims = Object.fromEntries((x?.ai?.scores || []).map((s) => [s.dimension, s.score]));
  const v = ansScore(x); const t = tone(v);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[460px] flex-col overflow-y-auto bg-white shadow-2xl" data-testid="student-panel">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <Avatar name={name} size={48} mood={delta != null && delta <= -5 ? -1 : 1} />
          <div className="min-w-0 flex-1"><p className="truncate text-lg font-extrabold">{name}</p>{delta != null && <p className="text-xs font-extrabold" style={{ color: delta >= 0 ? C.green : C.red }}>{delta > 0 ? "▲ +" : delta < 0 ? "▼ " : ""}{delta} since last time</p>}</div>
          <HealthRing value={overall} size={56} stroke={6} />
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-[10px] bg-canvas"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-4">
          <SkillRadar series={[{ name: "Overall", values: att.attempt_summaries?.dimension_avgs || {} }]} height={210} labels={ASPECT} />
          <div className="mt-2 flex gap-1.5 overflow-x-auto">
            {qs.map((y) => { const a = att.answers.find((z) => z.question_id === y.id); const s = ansScore(a); const tt = tone(s); return (
              <button key={y.id} onClick={() => setQid(y.id)} className={clsx("flex shrink-0 flex-col items-center rounded-[10px] border px-3 py-1.5", qid === y.id ? "border-brand-500 bg-brand-50" : "border-line")}>
                <span className="text-[11px] font-bold text-mute">Q{y.ord}</span><span className="text-sm font-extrabold" style={{ color: tt.c }}>{s ?? "–"}</span>
              </button>); })}
          </div>
        </div>
        {q && (
          <div className="space-y-3 border-t border-line p-4">
            <div className="flex items-start gap-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-500 text-xs font-extrabold text-white">{q.ord}</span><p className="text-sm font-bold leading-snug">{q.text}</p><span className="ml-auto rounded-[8px] px-2 py-0.5 text-sm font-extrabold" style={{ color: t.c, background: t.bg }}>{v ?? "–"}</span></div>
            {url ? <audio key={url} controls src={url} className="w-full" /> : <p className="rounded-[10px] bg-canvas px-3 py-2 text-xs font-bold text-mute">{x?.audio_path && !loaded ? "Loading recording…" : "No recording saved for this answer"}</p>}
            {x?.transcript && <p className="rounded-[12px] bg-canvas px-3 py-2.5 text-[15px] leading-relaxed">“{x.transcript}”</p>}
            <div className="space-y-1.5">
              {DIMENSIONS.map((d) => { const s = dims[d.id]; const tt = tone(s == null ? null : s * 25); return (
                <div key={d.id} className="grid grid-cols-[112px_minmax(0,1fr)] items-center gap-2">
                  <span className="text-xs font-bold">{ASPECT[d.id]}</span>
                  <span className="flex gap-1">{[1, 2, 3, 4].map((n) => <span key={n} className="h-2.5 flex-1 rounded-full" style={{ background: s != null && n <= s ? tt.c : "#eef0f4" }} />)}</span>
                </div>); })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {x?.ai?.bloom_reached && <Tag tone="brand">Reached {x.ai.bloom_reached}</Tag>}
              {(x?.ai?.key_points_covered || []).map((k) => <Tag key={k} tone="green">✓ {k}</Tag>)}
              {(x?.ai?.misconceptions_found || []).map((k) => <Tag key={k} tone="red">✗ {k}</Tag>)}
              {(x?.ai?.key_points_missed || []).map((k) => <Tag key={k} tone="amber">○ {k}</Tag>)}
              {(x?.flags || []).filter((f) => f !== "noisy").map((f) => <Tag key={f}>⚑ {f.replace(/_/g, " ")}</Tag>)}
              {x?.duration_sec != null && <Tag>⏱ {Math.round(Number(x.duration_sec))}s / {q.time_limit_sec}s</Tag>}
            </div>
          </div>
        )}
        <div className="mt-auto border-t border-line p-4"><Link href={`/assessments/${assessmentId}/review/${att.id}`}><Button variant="secondary" className="w-full"><ExternalLink className="h-4 w-4" /> Adjust scores</Button></Link></div>
      </aside>
    </div>
  );
}

/** Plays a student's answers one after another, right in the list. */
function PlayAll({ paths, onNoAudio }: { paths: string[]; onNoAudio: () => void }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [urls, setUrls] = useState<string[] | null>(null);
  const [k, setK] = useState(0);
  const [on, setOn] = useState(false);
  async function toggle() {
    if (!paths.length) { onNoAudio(); return; }
    if (on) { ref.current?.pause(); return; }
    let u = urls;
    if (!u) { const { data } = await supabase().storage.from("answers").createSignedUrls(paths, 3600); u = (data || []).map((d) => d.signedUrl).filter(Boolean) as string[]; setUrls(u); }
    if (!u.length || !ref.current) { onNoAudio(); return; }
    ref.current.src = u[k] || u[0]; ref.current.play();
  }
  return (
    <button onClick={toggle} aria-label={paths.length ? "Play answers" : "Read answers"} className={clsx("flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold", paths.length ? "bg-brand-500 text-white" : "bg-canvas text-mute")}>
      {paths.length ? (on ? <><Pause className="h-3.5 w-3.5" /> Q{k + 1}</> : <><Play className="h-3.5 w-3.5" /> Play</>) : "Read"}
      <audio ref={ref} onPlay={() => setOn(true)} onPause={() => setOn(false)} onEnded={() => { if (urls && k + 1 < urls.length) { setK(k + 1); ref.current!.src = urls[k + 1]; ref.current!.play(); } else { setOn(false); setK(0); } }} />
    </button>
  );
}
