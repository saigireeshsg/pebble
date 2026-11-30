"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, Check, Flag, Loader2, RefreshCw, Languages } from "lucide-react";
import { authedFetch, supabase } from "@/lib/supabase";
import { Avatar, Badge, Button, Card, Spinner, Toast } from "@/components/ui";
import { SkillRadar } from "@/components/SkillRadar";
import { DIMENSIONS, scoreColor } from "@/lib/constants";
import { AnnotatedTranscript } from "@/components/AnnotatedTranscript";
import { stars } from "@/lib/analytics";

type Score = { dimension: string; ai_score: number | null; ai_evidence: string | null; ai_reason: string | null; teacher_score: number | null };
type Ans = { id: string; status: string; audio_path: string | null; transcript: string | null; transcript_roman: string | null; translation: string | null; flags: string[]; error: string | null;
  duration_sec: number | null; takes_recorded: number; left_app_count: number; language_mix: { english_share?: number; languages?: string[] } | null;
  ai: { key_points_covered?: string[]; key_points_missed?: string[]; misconceptions_found?: string[]; bloom_reached?: string } | null;
  questions: { ord: number; text: string; image_url: string | null; bloom_level: string | null } | null; scores: Score[] };
type Att = { id: string; student_id: string; status: string; started_at: string; assessments: { ncert_chapters: { key_terms: string[] } | null } | null; reviewed_at: string | null; auto_submitted: boolean; submitted_at: string | null;
  students: { name: string; roll_no: string } | null; attempt_summaries: { overall_score: number | null; dimension_avgs: Record<string, number> | null; strengths: string[]; gaps: string[]; next_step: string | null; student_feedback: Record<string, string> | null; badges: string[] } | null };

const FLAG_LABEL: Record<string, string> = { second_voice: "Second voice heard", possibly_read_aloud: "Possibly read aloud", silent: "No speech", off_topic: "Off topic", noisy: "Noisy", left_app: "Left the app", many_takes: "Many re-records" };

export default function Review() {
  const { id, attemptId } = useParams<{ id: string; attemptId: string }>();
  const [att, setAtt] = useState<Att | null>(null);
  const [answers, setAnswers] = useState<Ans[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [prevSum, setPrevSum] = useState<{ title: string; overall: number | null; dims: Record<string, number> } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2000); };

  const load = useCallback(async () => {
    const sb = supabase();
    const [{ data: t }, { data: an }] = await Promise.all([
      sb.from("attempts").select("id, student_id, status, started_at, reviewed_at, auto_submitted, submitted_at, students(name, roll_no), attempt_summaries(*), assessments(ncert_chapters(key_terms))").eq("id", attemptId).maybeSingle(),
      sb.from("answers").select("*, questions(ord, text, image_url, bloom_level), scores(*)").eq("attempt_id", attemptId),
    ]);
    setAtt(t as unknown as Att);
    if (t) {
      const cur = t as unknown as { student_id: string; started_at: string };
      const { data: prev } = await sb.from("attempts").select("started_at, assessments(title), attempt_summaries(overall_score, dimension_avgs)")
        .eq("student_id", cur.student_id).eq("status", "submitted").lt("started_at", cur.started_at).order("started_at", { ascending: false }).limit(5);
      type P = { assessments: { title: string } | null; attempt_summaries: { overall_score: number | null; dimension_avgs: Record<string, number> | null } | null };
      const p = ((prev as unknown as P[]) || []).find((x) => x.attempt_summaries?.dimension_avgs);
      setPrevSum(p ? { title: p.assessments?.title || "Previous assessment", overall: p.attempt_summaries!.overall_score, dims: p.attempt_summaries!.dimension_avgs! } : null);
    }
    if (t) {
      const { data: prev } = await sb.from("attempts").select("started_at, assessments(title), attempt_summaries(overall_score, dimension_avgs)")
        .eq("student_id", (t as { student_id: string }).student_id).eq("status", "submitted").lt("started_at", (t as { started_at: string }).started_at).order("started_at", { ascending: false }).limit(5);
      const p = ((prev as unknown as { assessments: { title: string } | null; attempt_summaries: { overall_score: number | null; dimension_avgs: Record<string, number> | null } | null }[]) || []).find((x) => x.attempt_summaries?.dimension_avgs);
      setPrevSum(p ? { title: p.assessments?.title || "Previous assessment", overall: p.attempt_summaries!.overall_score, dims: p.attempt_summaries!.dimension_avgs! } : null);
    }
    const list = ((an as unknown as Ans[]) || []).sort((x, y) => (x.questions?.ord || 0) - (y.questions?.ord || 0));
    setAnswers(list);
    const paths = list.map((x) => x.audio_path).filter(Boolean) as string[];
    if (paths.length) {
      const { data: signed } = await sb.storage.from("answers").createSignedUrls(paths, 3600);
      setUrls(Object.fromEntries((signed || []).map((s) => [s.path, s.signedUrl])));
    }
  }, [attemptId]);
  useEffect(() => { load(); }, [load]);
  const pending = answers.some((x) => ["submitted", "processing"].includes(x.status));
  useEffect(() => { if (!pending) return; const t = setInterval(load, 6000); return () => clearInterval(t); }, [pending, load]);

  async function override(answerId: string, dim: string, v: number | null) {
    await supabase().from("scores").update({ teacher_score: v }).eq("answer_id", answerId).eq("dimension", dim);
    setAnswers((as) => as.map((x) => x.id === answerId ? { ...x, scores: x.scores.map((s) => s.dimension === dim ? { ...s, teacher_score: v } : s) } : x));
  }
  async function reprocess(answerId: string) {
    setBusy(answerId);
    const r = await authedFetch("/api/process", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answer_id: answerId }) });
    setBusy(null); flash(r.ok ? "Scored again" : "Couldn't score it. Check the AI connection."); load();
  }
  async function markReviewed() {
    setBusy("review");
    await authedFetch("/api/process", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attempt_id: attemptId }) });
    await supabase().from("attempts").update({ reviewed_at: new Date().toISOString() }).eq("id", attemptId);
    setBusy(null); flash("Marked as reviewed"); load();
  }

  if (!att) return <Spinner />;
  const sum = att.attempt_summaries;
  return (
    <div>
      <Link href={`/assessments/${id}`} className="mb-4 inline-flex items-center gap-1 font-extrabold text-brand-600"><ArrowLeft className="h-4 w-4" /> All students</Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar name={att.students?.name || "?"} size={64} />
          <div>
            <h1 className="text-2xl font-black">{att.students?.name}</h1>
            <p className="font-semibold text-ink/50">Roll {att.students?.roll_no} · {answers.filter((x) => x.audio_path).length} of {answers.length} answered{att.auto_submitted ? " · auto-submitted at due time" : ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {sum?.overall_score != null && <div className="rounded-2xl bg-brand-500 px-5 py-2 text-center text-white"><p className="text-3xl font-black">{sum.overall_score}{prevSum?.overall != null && <span className={`ml-1 text-sm ${sum.overall_score >= prevSum.overall ? "text-emerald-200" : "text-rose-200"}`}>{sum.overall_score >= prevSum.overall ? "▲" : "▼"}{Math.abs(sum.overall_score - prevSum.overall)}</span>}</p><p className="text-[10px] font-extrabold uppercase text-white/70">overall · {"★".repeat(stars(sum.overall_score))}{"☆".repeat(4 - stars(sum.overall_score))}</p></div>}
          {att.reviewed_at ? <Badge tone="green" className="h-9 px-4 text-sm"><Check className="h-4 w-4" /> Reviewed</Badge> :
            <Button variant="success" loading={busy === "review"} disabled={pending} onClick={markReviewed}><Check className="h-4 w-4" /> Accept scores</Button>}
        </div>
      </div>

      {sum?.next_step && (
        <div className="mb-5 rounded-2xl bg-brand-50 px-5 py-3 font-semibold text-ink/80"><span className="font-black text-brand-600">Pebble: </span>{sum.student_feedback?.did_well ? `${sum.student_feedback.did_well} ` : ""}{sum.next_step}</div>
      )}
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {answers.map((x) => (
            <Card key={x.id}>
              <div className="flex items-start gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-500 font-black text-white">{x.questions?.ord}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-lg font-extrabold leading-snug">{x.questions?.text}</p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {x.questions?.bloom_level && <Badge tone="sky">Target: {x.questions.bloom_level}</Badge>}
                    {x.ai?.bloom_reached && <Badge tone="brand">Reached: {x.ai.bloom_reached}</Badge>}
                    {x.flags.map((f) => <Badge key={f} tone="rose"><Flag className="h-3 w-3" /> {FLAG_LABEL[f] || f}</Badge>)}
                  </div>
                </div>
              </div>
              {x.questions?.image_url && (<img src={x.questions.image_url} alt="" className="mt-3 max-h-40 rounded-2xl" />)}

              {!x.audio_path ? <p className="mt-4 rounded-2xl bg-slate-50 p-4 font-bold text-ink/50">Not answered.</p> : (
                <>
                  <audio controls src={urls[x.audio_path] || undefined} className="mt-4 w-full" />
                  <p className="mt-1 text-xs font-bold text-ink/40">{x.duration_sec ? `${Math.round(Number(x.duration_sec))} sec` : ""} · {x.takes_recorded} take{x.takes_recorded === 1 ? "" : "s"}{x.language_mix?.languages?.length ? ` · ${x.language_mix.languages.join(", ")}` : ""}</p>
                  {["submitted", "processing"].includes(x.status) ? (
                    <p className="mt-4 flex items-center gap-2 rounded-2xl bg-brand-50 p-4 font-bold text-brand-600"><Loader2 className="h-4 w-4 animate-spin" /> AI is transcribing and scoring…</p>
                  ) : x.status === "failed" ? (
                    <div className="mt-4 flex items-center justify-between rounded-2xl bg-rose-50 p-4 font-bold text-rose-600"><span>Scoring failed{x.error ? `: ${x.error.slice(0, 80)}` : ""}</span><Button size="sm" variant="secondary" loading={busy === x.id} onClick={() => reprocess(x.id)}><RefreshCw className="h-4 w-4" /> Try again</Button></div>
                  ) : (
                    <AnswerDetail x={x} terms={att.assessments?.ncert_chapters?.key_terms || []} onOverride={override} onReprocess={() => reprocess(x.id)} busy={busy === x.id} />
                  )}
                </>
              )}
            </Card>
          ))}
        </div>

        <div className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <p className="font-extrabold">Skill profile</p>
            {sum?.dimension_avgs ? <SkillRadar series={[{ name: "This assessment", values: sum.dimension_avgs }, ...(prevSum ? [{ name: "Previous", values: prevSum.dims, dashed: true }] : [])]} height={270} /> : <p className="py-6 text-sm font-semibold text-ink/50">Appears when all answers are scored.</p>}
          </Card>
          {sum && (sum.strengths.length > 0 || sum.gaps.length > 0) && (
            <Card className="space-y-3">
              <div><p className="text-xs font-black uppercase text-emerald-600">Strengths</p>{sum.strengths.map((s) => <p key={s} className="font-semibold">• {s}</p>)}</div>
              <div><p className="text-xs font-black uppercase text-rose-500">Gaps</p>{sum.gaps.map((s) => <p key={s} className="font-semibold">• {s}</p>)}</div>
              {sum.next_step && <div className="rounded-2xl bg-amber-50 p-3"><p className="text-xs font-black uppercase text-amber-700">Next step</p><p className="font-semibold">{sum.next_step}</p></div>}
            </Card>
          )}
        </div>
      </div>
      <Toast text={toast} />
    </div>
  );
}

function AnswerDetail({ x, terms, onOverride, onReprocess, busy }: { x: Ans; terms: string[]; onOverride: (a: string, d: string, v: number | null) => void; onReprocess: () => void; busy: boolean }) {
  const [view, setView] = useState<"verbatim" | "roman" | "english">("verbatim");
  const text = view === "verbatim" ? x.transcript : view === "roman" ? x.transcript_roman : x.translation;
  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-2xl bg-brand-50/60 p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-black uppercase text-ink/40">Transcript</p>
          <div className="flex rounded-full bg-white p-0.5 text-xs font-extrabold">
            {(["verbatim", "roman", "english"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={clsx("rounded-full px-3 py-1", view === v ? "bg-brand-500 text-white" : "text-ink/50")}>{v === "verbatim" ? "As spoken" : v === "roman" ? "Roman" : <><Languages className="mr-1 inline h-3 w-3" />English</>}</button>)}
          </div>
        </div>
        {view === "verbatim" ? <AnnotatedTranscript text={text} terms={terms} /> : <p className="whitespace-pre-wrap font-semibold leading-relaxed">{text || "—"}</p>}
      </div>
      {(x.ai?.key_points_covered?.length || x.ai?.key_points_missed?.length || x.ai?.misconceptions_found?.length) ? (
        <div className="grid gap-2 sm:grid-cols-3 text-sm">
          <List title="Covered" tone="text-emerald-600" items={x.ai?.key_points_covered} />
          <List title="Missed" tone="text-amber-600" items={x.ai?.key_points_missed} />
          <List title="Misconceptions" tone="text-rose-500" items={x.ai?.misconceptions_found} />
        </div>
      ) : null}
      <div className="overflow-hidden rounded-2xl border-2 border-brand-50">
        {DIMENSIONS.map((d) => {
          const s = x.scores.find((y) => y.dimension === d.id);
          const final = s?.teacher_score ?? s?.ai_score ?? null;
          return (
            <div key={d.id} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 border-b border-brand-50 px-3 py-2.5 last:border-0">
              <p className="text-sm font-extrabold">{d.short}</p>
              <div className="min-w-0 text-sm">
                {s?.ai_evidence && <p className="truncate font-semibold italic text-ink/70" title={s.ai_evidence}>“{s.ai_evidence}”</p>}
                {s?.ai_reason && <p className="text-xs font-semibold text-ink/40">{s.ai_reason}</p>}
              </div>
              <div className="flex items-center gap-1" role="group" aria-label={`${d.short} score`}>
                {[1, 2, 3, 4].map((v) => (
                  <button key={v} onClick={() => onOverride(x.id, d.id, v === s?.ai_score ? null : v)} title={v === s?.ai_score ? "AI score" : "Set teacher score"}
                    className={clsx("h-8 w-8 rounded-lg text-sm font-black transition", final === v ? scoreColor(v) : "bg-slate-50 text-ink/30 hover:bg-brand-50",
                      s?.teacher_score != null && v === s?.teacher_score && "ring-2 ring-brand-500")}>{v}</button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-xs font-bold text-ink/40">
        <span>Tap a number to override the AI score. A purple ring marks your score.</span>
        <button onClick={onReprocess} disabled={busy} className="flex items-center gap-1 text-brand-600">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}Score again</button>
      </div>
    </div>
  );
}
function List({ title, tone, items }: { title: string; tone: string; items?: string[] }) {
  return <div className="rounded-2xl bg-white p-3 ring-1 ring-brand-50"><p className={`text-xs font-black uppercase ${tone}`}>{title}</p>{(items?.length ? items : ["—"]).map((i) => <p key={i} className="font-semibold">{i}</p>)}</div>;
}
