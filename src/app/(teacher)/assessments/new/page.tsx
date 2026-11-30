"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, Check, Loader2, Mic, RefreshCw, Send, Sparkles, Square, Trash2, Copy, Eye } from "lucide-react";
import { authedFetch, supabase } from "@/lib/supabase";
import { useTeacher } from "@/components/TeacherContext";
import { useRecorder, Waveform } from "@/components/useRecorder";
import { useLiveDictation } from "@/components/useLiveDictation";
import { StudentPreview } from "@/components/wizard/StudentPreview";
import { Button, Modal } from "@/components/ui";
import { TopicBadge } from "@/lib/icons";
import { listPairs, latestPair, pickSection } from "@/lib/pairs";
import { SUBJECTS, waShareLink, fmtDate } from "@/lib/constants";
import type { GenQ } from "@/app/api/generate/route";

type Cls = { id: string; grade: number; section: string; subject: string | null };
type Ch = { id: number; number: number | null; title: string; key_terms: string[] | null };
type Q = Omit<GenQ, "diagram_svg"> & { image_url: string | null };
const BLOOMS = ["Remember", "Understand", "Apply", "Analyse", "Evaluate", "Create"];
const QTYPES = ["Explain in own words", "Real-life application", "Diagram-based", "Compare and contrast", "Reasoning (why / what if)"];
const LEVELS = ["Easy", "Medium", "Hard"];
const STEPS = ["Class", "Chapter", "How", "Instructions", "Questions"];
const dueAt = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(21, 0, 0, 0); return d.toISOString(); };

function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return <button type="button" onClick={onClick} className={clsx("min-h-10 rounded-full border px-3.5 text-sm font-bold transition", on ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-white text-mute")}>{on && <Check className="mr-1 inline h-3.5 w-3.5" />}{children}</button>;
}
const Label = ({ children }: { children: React.ReactNode }) => <p className="mb-2 mt-5 text-sm font-extrabold first:mt-0">{children}</p>;

export default function CreateAssessment() {
  const { teacher } = useTeacher();
  const router = useRouter();
  const rec = useRecorder();
  const [step, setStep] = useState(0);
  const [classes, setClasses] = useState<Cls[]>([]);
  const [classId, setClassId] = useState("");
  const [grade, setGrade] = useState(7);
  const [subject, setSubject] = useState("Science");
  const [chapters, setChapters] = useState<Ch[]>([]);
  const [chapterId, setChapterId] = useState<number | null>(null);
  const [topicsAll, setTopicsAll] = useState<string[]>([]);
  const [topics, setTopics] = useState<string[]>([]);
  const [blooms, setBlooms] = useState(["Understand", "Apply"]);
  const [difficulty, setDifficulty] = useState("Medium");
  const [qtypes, setQtypes] = useState(["Explain in own words", "Real-life application"]);
  const [count, setCount] = useState(3);
  const [marks, setMarks] = useState(10);
  const [secs, setSecs] = useState(90);
  const [prompt, setPrompt] = useState("");
  const [hearing, setHearing] = useState(false);
  const [qs, setQs] = useState<Q[]>([]);
  const [gen, setGen] = useState<number | "all" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [edit, setEdit] = useState<number | null>(null);
  const [preview, setPreview] = useState(false);
  const [due, setDue] = useState(dueAt(1));
  const [publishing, setPublishing] = useState(false);
  const [shared, setShared] = useState<string | null>(null);

  // classes, and an optional ?chapter= prefill from Home
  useEffect(() => {
    supabase().from("classes").select("id, grade, section, subject").order("grade").then(({ data }) => {
      const c = (data as Cls[]) || []; setClasses(c);
      const pre = Number(new URLSearchParams(location.search).get("chapter")) || null;
      listPairs().then((all) => { const p = latestPair(all); const d = c.find((x) => x.id === p?.classId) || c[0];
        if (d) { setClassId(d.id); setGrade(d.grade); if (d.subject) setSubject(d.subject); } });
      if (pre) setChapterId(pre);
    });
  }, []);
  useEffect(() => {
    supabase().from("ncert_chapters").select("id, number, title, key_terms").eq("grade", grade).eq("subject", subject).order("number").then(({ data }) => setChapters((data as Ch[]) || []));
  }, [grade, subject]);
  const chapter = chapters.find((c) => c.id === chapterId) || null;
  useEffect(() => {
    if (!chapter) { setTopicsAll([]); return; }
    supabase().from("chapter_concepts").select("name").eq("chapter_id", chapter.id).order("ord").then(({ data }) => {
      const names = (data || []).map((x) => x.name as string);
      setTopicsAll(names.length ? names : chapter.key_terms || []); setTopics([]);
    });
  }, [chapter]);

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const can = [!!classId && !!subject, !!chapterId, blooms.length > 0 && qtypes.length > 0, true, qs.length > 0][step];
  const body = useMemo(() => ({ grade, subject, chapter: chapter?.title || "", topics, blooms, difficulty, qtypes, count, totalMarks: marks, prompt }), [grade, subject, chapter, topics, blooms, difficulty, qtypes, count, marks, prompt]);

  const addText = useCallback((t: string) => setPrompt((p) => (p ? p.trimEnd() + " " : "") + t), []);
  const dict = useLiveDictation(addText);
  async function speak() {
    if (dict.supported) { if (dict.on) dict.stop(); else dict.start(); return; }
    if (rec.state !== "recording") { await rec.start(); return; }
    const b = await rec.stop(); if (!b) return;
    setHearing(true);
    const fd = new FormData(); fd.append("audio", b, "brief.webm");
    const r = await authedFetch("/api/transcribe", { method: "POST", body: fd }); const d = await r.json().catch(() => ({}));
    setHearing(false); if (d.text) setPrompt((p) => (p ? p + " " : "") + d.text);
  }
  /** Plan one slot per question (topic, Bloom's level, type, marks), then write them in parallel and show each as it lands. */
  function plan() {
    const t = topics.length ? topics : topicsAll.length ? topicsAll : [chapter?.title || ""];
    const bl = [...blooms].sort((x, y) => BLOOMS.indexOf(x) - BLOOMS.indexOf(y));
    const slots = Array.from({ length: count }, (_, i) => ({ index: i, of: count, bloom: bl[Math.min(bl.length - 1, Math.floor((i * bl.length) / count))], qtype: qtypes[i % qtypes.length], topic: t[i % t.length], marks: 0 }));
    const w = slots.map((x) => 1 + BLOOMS.indexOf(x.bloom) * 0.5), W = w.reduce((p, q) => p + q, 0);
    slots.forEach((x, i) => (x.marks = Math.max(1, Math.round((w[i] / W) * marks))));
    slots[slots.length - 1].marks += marks - slots.reduce((p, x) => p + x.marks, 0);
    return slots;
  }
  async function one(extra: object) {
    const r = await authedFetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, ...extra }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.questions?.length) throw new Error(d.error || "failed");
    return d.questions[0] as Q;
  }
  async function create(index?: number) {
    setErr(null);
    if (index != null) { setGen(index); try { const q = await one({ replace: { index, current: qs.map((x) => x.text) } }); setQs((cur) => cur.map((x, i) => (i === index ? q : x))); } catch { setErr("Couldn't redo that question. Try again."); } setGen(null); return; }
    setQs([]); setStep(4); setGen("all");
    const slots = plan(); let failed = 0;
    await Promise.all(slots.map(async (sl) => {
      try { const q = await one({ slot: sl }); setQs((cur) => [...cur, { ...q, marks: sl.marks, ord: sl.index } as Q & { ord: number }].sort((x, y) => ((x as Q & { ord: number }).ord ?? 0) - ((y as Q & { ord: number }).ord ?? 0))); }
      catch { failed++; }
    }));
    setGen(null); if (failed) setErr(`${failed} question${failed > 1 ? "s" : ""} couldn't be written. Tap “Redo all” or add more.`);
  }
  const upd = (i: number, patch: Partial<Q>) => setQs(qs.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const total = qs.reduce((n, q) => n + (Number(q.marks) || 0), 0);

  async function publish() {
    setPublishing(true);
    const sb = supabase();
    let id = ""; let code = "";
    for (let i = 0; i < 5 && !id; i++) {
      code = Array.from({ length: 6 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");
      const { data } = await sb.from("assessments").insert({ teacher_id: teacher.id, title: chapter?.title || "Assessment", grade, subject, chapter_id: chapterId, topic: topics.join(", ") || chapter?.title,
        type: qtypes.join(", "), difficulty, teacher_prompt: prompt || null, status: "published", share_code: code, opens_at: new Date().toISOString(), due_at: due }).select("id").single();
      if (data) id = data.id;
    }
    if (!id) { setPublishing(false); setErr("Couldn't publish. Try again."); return; }
    await sb.from("assessment_classes").insert({ assessment_id: id, class_id: classId });
    await sb.from("questions").insert(qs.map((q, i) => ({ assessment_id: id, ord: i + 1, text: q.text.trim(), image_url: q.image_url, bloom_level: q.bloom_level, difficulty, qtype: q.qtype,
      time_limit_sec: secs, marks: q.marks, model_answer: q.model_answer, key_points: q.key_points, misconceptions: q.misconceptions,
      scoring_guide: q.rubric.map((r) => `${r.marks} mark${r.marks > 1 ? "s" : ""}: ${r.criterion}`).join("; ") })));
    if (chapterId) {
      const { data: cc } = await sb.from("course_chapters").select("status").eq("class_id", classId).eq("chapter_id", chapterId).maybeSingle();
      if (!cc || cc.status === "not_started") await sb.from("course_chapters").upsert({ class_id: classId, chapter_id: chapterId, status: "teaching" });
    }
    setPublishing(false); setShared(code);
  }
  const link = shared && typeof window !== "undefined" ? `${location.origin}/a/${shared}` : "";
  const sec = classes.find((c) => c.id === classId);

  return (
    <div className="mx-auto max-w-2xl pb-28">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={() => (step > 0 && !shared ? setStep(step - 1) : router.push("/assessments"))} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-[10px] border border-line bg-white"><ArrowLeft className="h-5 w-5" /></button>
        <div className="min-w-0 flex-1"><p className="text-xs font-bold text-mute">New assessment · step {step + 1} of 5</p><h1 className="truncate text-xl font-extrabold">{STEPS[step]}</h1></div>
      </div>
      <div className="mb-5 flex gap-1">{STEPS.map((s, i) => <span key={s} className={clsx("h-1.5 flex-1 rounded-full", i <= step ? "bg-brand-500" : "bg-brand-100")} />)}</div>

      <div className="rounded-[16px] border border-line bg-white p-4 sm:p-5">
        {step === 0 && (<>
          <Label>Board</Label>
          <div className="flex gap-2"><Chip on onClick={() => {}}>CBSE</Chip><Chip on onClick={() => {}}>NCERT</Chip></div>
          <Label>Section</Label>
          <div className="flex flex-wrap gap-2">{classes.map((c) => <Chip key={c.id} on={classId === c.id} onClick={() => { setClassId(c.id); pickSection(c.id); if (c.grade !== grade || (c.subject && c.subject !== subject)) setChapterId(null); setGrade(c.grade); if (c.subject) setSubject(c.subject); }}>{c.grade}{c.section}</Chip>)}
            {!classes.length && <Link href="/classes" className="text-sm font-bold text-brand-600">Add a section first →</Link>}</div>
          <Label>Grade</Label>
          <div className="flex gap-2">{[6, 7, 8].map((g) => <Chip key={g} on={grade === g} onClick={() => { setGrade(g); setChapterId(null); }}>Grade {g}</Chip>)}</div>
          <Label>Subject</Label>
          <div className="flex flex-wrap gap-2">{SUBJECTS.map((s) => <Chip key={s} on={subject === s} onClick={() => { setSubject(s); setChapterId(null); }}>{s}</Chip>)}</div>
        </>)}

        {step === 1 && (<>
          <Label>Chapter</Label>
          <div className="grid gap-2">{chapters.map((c) => (
            <button key={c.id} onClick={() => setChapterId(c.id)} className={clsx("flex min-h-12 items-center gap-3 rounded-[12px] border p-2.5 text-left", chapterId === c.id ? "border-brand-500 bg-brand-50" : "border-line")}>
              <TopicBadge title={c.title} subject={subject} size={32} /><span className="text-sm font-bold">{c.number}. {c.title}</span>
            </button>))}</div>
          {chapter && (<>
            <Label>Topics <span className="font-semibold text-mute">(none = whole chapter)</span></Label>
            <div className="flex flex-wrap gap-2">{topicsAll.map((t) => <Chip key={t} on={topics.includes(t)} onClick={() => toggle(topics, setTopics, t)}>{t}</Chip>)}</div>
          </>)}
        </>)}

        {step === 2 && (<>
          <Label>Bloom&apos;s levels</Label>
          <div className="flex flex-wrap gap-2">{BLOOMS.map((b) => <Chip key={b} on={blooms.includes(b)} onClick={() => toggle(blooms, setBlooms, b)}>{b}</Chip>)}</div>
          <Label>Difficulty</Label>
          <div className="flex gap-2">{LEVELS.map((l) => <Chip key={l} on={difficulty === l} onClick={() => setDifficulty(l)}>{l}</Chip>)}</div>
          <Label>Question types</Label>
          <div className="flex flex-wrap gap-2">{QTYPES.map((t) => <Chip key={t} on={qtypes.includes(t)} onClick={() => toggle(qtypes, setQtypes, t)}>{t}</Chip>)}</div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            <label className="text-sm font-extrabold">Questions<select value={count} onChange={(e) => setCount(+e.target.value)} className="mt-2 h-11 w-full rounded-[10px] border border-line px-2 font-bold">{[2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="text-sm font-extrabold">Total marks<select value={marks} onChange={(e) => setMarks(+e.target.value)} className="mt-2 h-11 w-full rounded-[10px] border border-line px-2 font-bold">{[5, 10, 15, 20, 25].map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="text-sm font-extrabold">Time / answer<select value={secs} onChange={(e) => setSecs(+e.target.value)} className="mt-2 h-11 w-full rounded-[10px] border border-line px-2 font-bold">{[60, 90, 120].map((n) => <option key={n} value={n}>{n}s</option>)}</select></label>
          </div>
        </>)}

        {step === 3 && (<>
          <Label>What kind of assessment do you want?</Label>
          <p className="-mt-1 mb-2 text-xs text-mute">Type or speak. For example: “Check if they can explain digestion with a roti example. Include one diagram of the alimentary canal.”</p>
          {rec.state === "recording" ? <div className="flex h-28 items-center rounded-[12px] bg-brand-50 px-3"><Waveform wave={rec.wave} height={50} /></div> : (
            <div className={clsx("rounded-[12px] border p-3", dict.on ? "border-[#e0484f] ring-2 ring-[#fdecec]" : "border-line")}>
              <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={5} placeholder="Your instructions (optional)" className="w-full resize-none text-[16px] outline-none" />
              {dict.live && <p className="text-[16px] italic text-mute">{dict.live}…</p>}
            </div>)}
          <button onClick={speak} disabled={hearing} className={clsx("mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[12px] text-sm font-bold", dict.on || rec.state === "recording" ? "bg-[#e0484f] text-white" : "border border-line text-brand-600")}>
            {hearing ? <><Loader2 className="h-4 w-4 animate-spin" /> Writing what you said…</> : dict.on || rec.state === "recording" ? <><Square className="h-4 w-4" /> Stop · words appear as you speak</> : <><Mic className="h-4 w-4" /> Speak your instructions</>}
          </button>
          <div className="mt-5 rounded-[12px] bg-canvas p-3 text-sm">
            <p className="font-extrabold">Summary</p>
            <p className="mt-1 text-mute">CBSE · NCERT · {sec ? `${sec.grade}${sec.section}` : ""} · Grade {grade} {subject}</p>
            <p className="text-mute">{chapter?.title}{topics.length ? ` · ${topics.join(", ")}` : " · whole chapter"}</p>
            <p className="text-mute">{blooms.join(", ")} · {difficulty} · {qtypes.join(", ")}</p>
            <p className="text-mute">{count} questions · {marks} marks · {secs}s per answer</p>
          </div>
        </>)}

        {step === 4 && (<>
          {err && <p className="mb-3 rounded-[10px] bg-[#fdecec] px-3 py-2 text-sm font-bold text-[#e0484f]">{err}</p>}
          {gen === "all" && <p className="sticky top-2 z-10 mb-3 flex items-center gap-2 rounded-full bg-brand-50 px-3 py-2 text-sm font-bold text-brand-700"><Sparkles className="h-4 w-4 animate-pulse" /> AI is writing your questions · {qs.length} of {count} ready</p>}
          <div className="space-y-4">
            {qs.map((q, i) => (
              <div key={i} className="animate-pop" data-testid="gen-q">
                {/* exactly what the student will see, editable in place */}
                <div className="rounded-[22px] bg-ink p-1.5 shadow-sm">
                  <div className="rounded-[17px] bg-canvas p-3">
                    <div className="flex items-center justify-between text-[11px] font-extrabold"><span className="text-brand-600">{chapter?.title}</span><span className="rounded-full bg-white px-2 py-0.5 text-brand-700">Question {i + 1} of {count}</span></div>
                    <div className="mt-2 rounded-[14px] bg-white p-3">
                      <textarea value={q.text} onChange={(e) => upd(i, { text: e.target.value })} rows={Math.max(2, Math.ceil(q.text.length / 38))} aria-label={`Question ${i + 1}`}
                        className="w-full resize-none rounded-[8px] text-[17px] font-extrabold leading-snug outline-none focus:bg-brand-50/40 focus:ring-2 focus:ring-brand-200" />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {q.image_url && <img src={q.image_url} alt="Diagram for this question" className="mt-2 w-full rounded-[10px] border border-line bg-white" />}
                    </div>
                    <div className="mt-2 flex flex-col items-center"><span className="grid h-11 w-11 place-items-center rounded-full bg-brand-500 text-white"><Mic className="h-5 w-5" /></span><span className="mt-0.5 text-[10px] font-bold text-mute">Tap to answer · {secs}s</span></div>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{q.bloom_level}</span>
                  <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-bold text-mute">{q.qtype}</span>
                  <label className="ml-auto flex items-center gap-1 rounded-full bg-[#e7f7ef] px-2 py-0.5 text-xs font-extrabold text-[#14a06b]"><input type="number" min={1} max={20} value={q.marks} onChange={(e) => upd(i, { marks: +e.target.value })} className="w-8 bg-transparent text-right outline-none" aria-label="Marks" /> marks</label>
                </div>
                <details className="mt-2 rounded-[12px] border border-line bg-white px-3 py-2 text-sm">
                  <summary className="cursor-pointer font-bold">Answer &amp; rubric</summary>
                  {edit === i ? <textarea value={q.model_answer} onChange={(e) => upd(i, { model_answer: e.target.value })} rows={4} className="mt-2 w-full rounded-[8px] border border-line p-2 text-[16px]" />
                    : <p className="mt-2"><b>Model answer:</b> {q.model_answer} <button onClick={() => setEdit(i)} className="font-bold text-brand-600">Edit</button></p>}
                  <ul className="mt-2 space-y-1">{q.rubric.map((r, k) => <li key={k} className="flex gap-2"><span className="shrink-0 font-extrabold text-[#14a06b]">{r.marks}m</span>{r.criterion}</li>)}</ul>
                  {q.misconceptions.length > 0 && <p className="mt-2 text-[#e0484f]"><b>Listen for:</b> {q.misconceptions.join("; ")}</p>}
                </details>
                <div className="mt-2 flex gap-2 px-1">
                  <Button size="sm" variant="secondary" loading={gen === i} onClick={() => create(i)}><RefreshCw className="h-4 w-4" /> New question</Button>
                  <Button size="sm" variant="ghost" onClick={() => setQs(qs.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /> Remove</Button>
                </div>
              </div>
            ))}
          </div>
          {qs.length > 0 && gen == null && (
            <div className="mt-5 space-y-3 border-t border-line pt-4">
              <p className="text-sm font-bold">{qs.length} questions · <span className={total === marks ? "text-[#14a06b]" : "text-[#a86a04]"}>{total} of {marks} marks</span></p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => setPreview(true)}><Eye className="h-4 w-4" /> Student preview</Button>
                <Button size="sm" variant="secondary" onClick={() => create()}><RefreshCw className="h-4 w-4" /> Redo all</Button>
                <Button size="sm" variant="ghost" onClick={() => setStep(2)}>Change settings</Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-mute">Due</span>
                {[["Tonight", 0], ["Tomorrow", 1], ["In 3 days", 3]].map(([l, n]) => { const v = dueAt(n as number); const on = new Date(due).toDateString() === new Date(v).toDateString();
                  return <Chip key={l as string} on={on} onClick={() => setDue(v)}>{l as string}</Chip>; })}
              </div>
            </div>
          )}
        </>)}
      </div>

      {/* sticky action bar, thumb-reachable on phones */}
      <div className="fixed inset-x-0 bottom-[64px] z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:bottom-0 md:left-64" style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}>
        <div className="mx-auto max-w-2xl">
          {step < 3 && <Button size="lg" className="w-full" disabled={!can} onClick={() => setStep(step + 1)}>Next</Button>}
          {step === 3 && <Button size="lg" className="w-full" disabled={!chapterId} onClick={() => create()}><Sparkles className="h-5 w-5" /> Go and create</Button>}
          {step === 4 && <Button size="lg" className="w-full" disabled={!qs.length || gen != null} loading={publishing} onClick={publish}><Send className="h-5 w-5" /> Finalise &amp; share</Button>}
        </div>
      </div>

      <Modal open={preview} onClose={() => setPreview(false)} title="What students see">
        <StudentPreview title={chapter?.title || "Assessment"} subject={subject} questions={qs.map((q, i) => ({ ord: i + 1, text: q.text, image_url: q.image_url, time_limit_sec: secs, key_points: q.key_points, misconceptions: q.misconceptions }))} secs={secs} dueLabel={fmtDate(due)} height={520} />
      </Modal>
      <Modal open={!!shared} onClose={() => router.push("/home")} title="Assessment is live 🎉">
        <p className="text-mute">Share it in the parents&apos; WhatsApp group. Students sign in with the parent&apos;s number.</p>
        <a href={waShareLink(`Dear Parents, ${sec ? `${sec.grade}${sec.section} ` : ""}${subject} voice assessment on ${chapter?.title}: your child answers ${qs.length} short questions by speaking. Please finish by ${fmtDate(due)}. Open: ${link}`)} target="_blank" rel="noreferrer"
          className="mt-4 flex h-12 items-center justify-center rounded-[10px] bg-[#25D366] font-bold text-white">Share on WhatsApp</a>
        <button onClick={() => navigator.clipboard.writeText(link)} className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-line font-bold"><Copy className="h-4 w-4" /> Copy link</button>
        <p className="mt-2 truncate text-center text-xs text-mute" data-testid="share-link">{link}</p>
      </Modal>
    </div>
  );
}
