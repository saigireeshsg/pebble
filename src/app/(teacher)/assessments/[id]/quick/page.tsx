"use client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, ChevronLeft, ChevronRight, ImagePlus, Loader2, Mic, Plus, RefreshCw, Send, Sparkles, Square, Trash2, Volume2, X, Copy, Settings2, Users } from "lucide-react";
import { authedFetch, supabase } from "@/lib/supabase";
import { useTeacher } from "@/components/TeacherContext";
import { loadSubjectHealth, syncChapter, ConceptStat, healthColor } from "@/lib/health";
import { useRecorder, Waveform } from "@/components/useRecorder";
import { Avatar, Button, Card, Modal, Spinner } from "@/components/ui";
import { TopicBadge } from "@/lib/icons";
import { fmtDate, waShareLink } from "@/lib/constants";
import type { Question } from "@/lib/types";

type A = { id: string; title: string; grade: number; subject: string; chapter_id: number | null; topic: string | null; status: string; share_code: string | null; due_at: string | null;
  assessment_classes: { class_id: string; classes: { grade: number; section: string } | null }[]; assessment_students: { students: { name: string } | null }[] };
type Ch = { id: number; number: number | null; part: number | null; title: string };

const dueAt = (days: number) => { const x = new Date(); x.setDate(x.getDate() + days); x.setHours(21, 0, 0, 0); return x.toISOString(); };

import { StudentPreview } from "@/components/wizard/StudentPreview";
export default function QuickCreate() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { teacher } = useTeacher();
  const [a, setA] = useState<A | null>(null);
  const [view, setView] = useState<"student" | "edit">("student");
  const [chapters, setChapters] = useState<Ch[]>([]);
  const [concepts, setConcepts] = useState<ConceptStat[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [count, setCount] = useState(3);
  const [diagram, setDiagram] = useState(false);
  const [extra, setExtra] = useState("");
  const [qs, setQs] = useState<Question[]>([]);
  const [cur, setCur] = useState(0);
  const [gen, setGen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [due, setDue] = useState<string>(dueAt(1));
  const [secs, setSecs] = useState(90);
  const [publishing, setPublishing] = useState(false);
  const [shared, setShared] = useState<string | null>(null);
  const auto = useRef(false);
  const rec = useRecorder({ limitSec: 60 });

  const loadConcepts = useCallback(async (as: A, chapterId: number | null, preferTopic: boolean) => {
    if (!chapterId) { setConcepts([]); setPicked([]); return; }
    const classId = as.assessment_classes[0]?.class_id;
    let stats: ConceptStat[] = [];
    if (classId) {
      const h = await loadSubjectHealth(classId, as.subject);
      stats = h?.chapters.find((c) => c.id === chapterId)?.concepts || [];
    }
    if (!stats.length) {
      const fetchC = async () => (await supabase().from("chapter_concepts").select("id, name, description, ord").eq("chapter_id", chapterId).order("ord")).data || [];
      let data = await fetchC();
      if (!data.length && classId) { setNote("Mapping this chapter's concepts…"); await syncChapter(classId, chapterId); data = await fetchC(); setNote(null); }
      stats = data.map((c) => ({ ...c, assessed: 0, secure: 0, partial: 0, stuck: 0, health: null, byStudent: {}, notes: [] }));
    }
    setConcepts(stats);
    const fromTopic = preferTopic && as.topic ? stats.filter((c) => as.topic!.split(",").map((s) => s.trim().toLowerCase()).includes(c.name.toLowerCase())).map((c) => c.id) : [];
    const weak = stats.filter((c) => c.health == null || c.health < 0.45).slice(0, 3).map((c) => c.id);
    setPicked(fromTopic.length ? fromTopic : weak.length ? weak : stats.slice(0, 3).map((c) => c.id));
  }, []);

  useEffect(() => {
    (async () => {
      const sb = supabase();
      const { data } = await sb.from("assessments").select("id, title, grade, subject, chapter_id, topic, status, share_code, due_at, assessment_classes(class_id, classes(grade, section)), assessment_students(students(name))").eq("id", id).maybeSingle();
      if (!data) { router.replace("/home"); return; }
      const as = data as unknown as A;
      if (as.status !== "draft") { router.replace(`/assessments/${id}`); return; }
      setA(as);
      const { data: q } = await sb.from("questions").select("*").eq("assessment_id", id).order("ord");
      setQs((q as Question[]) || []);
      if (as.grade && as.subject) {
        const { data: chs } = await sb.from("ncert_chapters").select("id, number, part, title").eq("grade", as.grade).eq("subject", as.subject).order("part", { nullsFirst: true }).order("number");
        setChapters((chs as Ch[]) || []);
      }
      await loadConcepts(as, as.chapter_id, true);
    })();
  }, [id, router, loadConcepts]);

  const generate = useCallback(async (opts?: { extraText?: string }) => {
    if (!a) return;
    setGen(true); setNote(null);
    const chosen = concepts.filter((c) => picked.includes(c.id));
    const chapter = chapters.find((c) => c.id === a.chapter_id)?.title;
    const wrong = chosen.flatMap((c) => c.notes).slice(0, 4);
    const ask = `Create exactly ${count} viva questions for Grade ${a.grade} ${a.subject}${chapter ? `, NCERT chapter "${chapter}"` : ""}.` +
      (chosen.length ? ` Check these concepts: ${chosen.map((c) => `${c.name}${c.description ? ` (${c.description})` : ""}`).join("; ")}.` : "") +
      (wrong.length ? ` Students showed these wrong ideas: ${wrong.join("; ")}.` : "") +
      (diagram ? " Make the first question about a diagram." : "") + (opts?.extraText ?? extra ? ` Also: ${opts?.extraText ?? extra}.` : "") +
      ` Answer time about ${secs} seconds each. Climb from understand to apply. Create them now without asking questions.`;
    try {
      const res = await authedFetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "teacher", text: ask }], brief: {}, questions: [], context: { grade: a.grade, subject: a.subject, chapter_id: a.chapter_id, chapter } }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error === "ai_not_configured" ? "AI isn't connected." : d.error);
      if (Array.isArray(d.questions) && d.questions.length) {
        setQs(d.questions.slice(0, count).map((q: Question & { image_brief?: string }, i: number) => ({ ord: i + 1, text: q.text, bloom_level: q.bloom_level, skill: q.skill, difficulty: q.difficulty,
          time_limit_sec: secs, key_points: q.key_points || [], misconceptions: q.misconceptions || [], scoring_guide: q.scoring_guide || null, image_brief: q.image_brief || null, image_url: null })));
        setCur(0);
      } else setNote(d.reply || "Try again with a little more detail.");
    } catch (e) { setNote((e as Error).message); } finally { setGen(false); }
  }, [a, concepts, picked, chapters, count, diagram, extra, secs]);

  useEffect(() => {
    if (auto.current || !a || !a.chapter_id || !concepts.length || qs.length) return;
    auto.current = true; generate();
  }, [a, concepts, qs.length, generate]);

  async function speakExtra() {
    if (rec.state !== "recording") { await rec.start(); return; }
    const b = await rec.stop(); if (!b) return;
    const fd = new FormData(); fd.append("audio", b, "x.webm");
    const r = await authedFetch("/api/transcribe", { method: "POST", body: fd }); const d = await r.json().catch(() => ({}));
    rec.reset();
    if (d.text) { setExtra(d.text); generate({ extraText: d.text }); }
  }

  async function onImage(f: File) {
    const path = `${teacher.id}/${crypto.randomUUID()}.${f.name.split(".").pop() || "jpg"}`;
    const { error } = await supabase().storage.from("question-media").upload(path, f, { contentType: f.type });
    if (!error) setQs(qs.map((q, i) => i === cur ? { ...q, image_url: supabase().storage.from("question-media").getPublicUrl(path).data.publicUrl } : q));
  }

  async function publish() {
    if (!a || !qs.some((q) => q.text.trim())) return;
    setPublishing(true);
    const sb = supabase();
    const chapter = chapters.find((c) => c.id === a.chapter_id);
    const chosen = concepts.filter((c) => picked.includes(c.id)).map((c) => c.name);
    await sb.from("questions").delete().eq("assessment_id", a.id);
    await sb.from("questions").insert(qs.filter((q) => q.text.trim()).map((q, i) => ({ assessment_id: a.id, ord: i + 1, text: q.text.trim(), image_url: q.image_url || null, bloom_level: q.bloom_level || null,
      skill: q.skill || null, difficulty: q.difficulty || null, time_limit_sec: secs, key_points: q.key_points || [], misconceptions: q.misconceptions || [], scoring_guide: q.scoring_guide || null })));
    let code = "";
    for (let i = 0; i < 5; i++) {
      code = Array.from({ length: 6 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");
      const title = a.title && !a.title.startsWith("Untitled") ? a.title : chapter?.title || "Assessment";
      const { error } = await sb.from("assessments").update({ title, topic: chosen.join(", ") || a.topic, type: diagram ? "Describe image or diagram" : "Explain concept", status: "published", share_code: code, opens_at: new Date().toISOString(), due_at: due }).eq("id", a.id);
      if (!error) break;
    }
    if (a.chapter_id) for (const ac of a.assessment_classes) {
      const { data: cc } = await sb.from("course_chapters").select("status").eq("class_id", ac.class_id).eq("chapter_id", a.chapter_id).maybeSingle();
      if (!cc || cc.status === "not_started") await sb.from("course_chapters").upsert({ class_id: ac.class_id, chapter_id: a.chapter_id, status: "teaching" });
    }
    setPublishing(false); setShared(code);
  }

  if (!a) return <Spinner />;
  const sec = a.assessment_classes.map((x) => x.classes ? `${x.classes.grade}${x.classes.section}` : "").join(", ");
  const chapter = chapters.find((c) => c.id === a.chapter_id);
  const q = qs[cur];
  const link = shared ? `${typeof window !== "undefined" ? window.location.origin : ""}/a/${shared}` : "";
  const totalMin = Math.ceil((qs.length * (secs + 20)) / 60);
  const backTo = "/home";

  return (
    <div className="pb-28">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href={backTo} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-[10px] border border-line bg-white text-mute"><ArrowLeft className="h-5 w-5" /></Link>
          <div><p className="text-xs font-bold uppercase tracking-wide text-mute">New assessment · {sec} · {a.subject}</p><h1 className="text-xl font-extrabold">{a.title && !a.title.startsWith("Untitled") ? a.title : chapter?.title || "New assessment"}</h1></div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <Card>
            <p className="text-xs font-extrabold uppercase tracking-wide text-mute">1 · What to check</p>
            <div className="mt-3 flex items-center gap-3">
              {chapter && <TopicBadge title={chapter.title} subject={a.subject} size={44} />}
              <select value={a.chapter_id ?? ""} onChange={async (e) => { const cid = Number(e.target.value) || null; const n = { ...a, chapter_id: cid, title: "Untitled assessment" }; setA(n); await supabase().from("assessments").update({ chapter_id: cid }).eq("id", a.id); loadConcepts(n, cid, false); }}
                className="h-11 flex-1 rounded-[10px] border border-line bg-white px-3 font-bold outline-none focus:border-brand-500">
                <option value="">Choose chapter</option>{chapters.map((c) => <option key={c.id} value={c.id}>{c.part ? `P${c.part} · ` : ""}{c.number ? `${c.number}. ` : ""}{c.title}</option>)}
              </select>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-mute">Questions</span>
              {[3, 4, 5].map((n) => <button key={n} onClick={() => setCount(n)} className={clsx("h-9 w-10 rounded-[9px] text-sm font-extrabold", count === n ? "bg-ink text-white" : "border border-line")}>{n}</button>)}
              <button onClick={() => setDiagram(!diagram)} className={clsx("ml-2 h-9 rounded-[9px] px-3 text-sm font-bold", diagram ? "bg-ink text-white" : "border border-line text-mute")}>🖼️ Diagram question</button>
            </div>
            <div className="mt-4 flex items-center gap-2">
              {rec.state === "recording" ? <div className="flex h-11 flex-1 items-center rounded-[10px] bg-brand-50 px-3"><Waveform wave={rec.wave} height={30} /></div>
                : <input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Anything else? e.g. use cricket examples" className="h-11 flex-1 rounded-[10px] border border-line px-3 outline-none focus:border-brand-500" />}
              <button onClick={speakExtra} aria-label="Speak" className={clsx("grid h-11 w-11 place-items-center rounded-[10px]", rec.state === "recording" ? "bg-[#e0484f] text-white" : "border border-line text-brand-600")}>{rec.state === "recording" ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}</button>
              <Button onClick={() => generate()} loading={gen} disabled={!a.chapter_id && !extra.trim()}>{qs.length ? <><RefreshCw className="h-4 w-4" /> Regenerate</> : <><Sparkles className="h-4 w-4" /> Create</>}</Button>
            </div>
            {note && <p className="mt-3 rounded-[10px] bg-canvas px-3 py-2 text-sm text-mute">{note}</p>}
          </Card>

          <Card>
            <p className="text-xs font-extrabold uppercase tracking-wide text-mute">2 · Questions</p>
            {gen && !qs.length ? <p className="mt-4 flex items-center gap-2 font-bold text-brand-600"><Loader2 className="h-4 w-4 animate-spin" /> Drafting {count} questions…</p> : qs.length === 0 ? <p className="mt-3 text-sm text-mute">Your questions will appear here and in the phone preview.</p> : (
              <ol className="mt-3 space-y-2">
                {qs.map((x, i) => (
                  <li key={i} onClick={() => setCur(i)} className={clsx("flex cursor-pointer items-start gap-3 rounded-[12px] border p-3", cur === i ? "border-brand-500 bg-brand-50/50" : "border-line hover:bg-canvas")}>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-extrabold text-white">{i + 1}</span>
                    <p className="flex-1 text-sm font-semibold leading-snug">{x.text || <span className="text-mute">Empty question</span>}</p>
                    {x.bloom_level && <span className="shrink-0 rounded-full bg-canvas px-2 py-0.5 text-[11px] font-bold text-mute">{x.bloom_level}</span>}
                  </li>
                ))}
              </ol>
            )}
            {qs.length > 0 && qs.length < 8 && <button onClick={() => { setQs([...qs, { ord: qs.length + 1, text: "", time_limit_sec: secs, key_points: [], misconceptions: [] }]); setCur(qs.length); }} className="mt-2 flex items-center gap-1 text-sm font-bold text-brand-600"><Plus className="h-4 w-4" /> Add a question</button>}
          </Card>
        </div>

        {/* phone preview, edit in place */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="mx-auto mb-3 flex w-fit rounded-[10px] border border-line bg-white p-1 text-sm font-bold">
            {([["student", "▶ Try as student"], ["edit", "✏️ Edit text"]] as const).map(([k, l]) => <button key={k} onClick={() => setView(k)} className={clsx("h-8 rounded-[8px] px-3", view === k ? "bg-ink text-white" : "text-mute")}>{l}</button>)}
          </div>
          {view === "student" ? (
            <StudentPreview title={chapter?.title || a.title} subject={a.subject} questions={qs.map((x) => ({ ...x, time_limit_sec: secs }))} start={cur} secs={secs} dueLabel={fmtDate(due)} onIndex={setCur} height={540} />
          ) : (<>
          <div className="mx-auto w-[300px] rounded-[2.4rem] bg-ink p-2.5 shadow-xl">
            <div className="flex h-[540px] flex-col overflow-hidden rounded-[2rem] bg-canvas">
              <div className="bg-white px-4 pb-3 pt-5"><p className="truncate text-sm font-extrabold">{chapter?.title || a.title}</p><div className="mt-2 flex gap-1">{(qs.length ? qs : [null]).map((_, i) => <span key={i} className={clsx("h-1.5 flex-1 rounded-full", i <= cur ? "bg-brand-500" : "bg-brand-100")} />)}</div></div>
              <div className="flex-1 overflow-y-auto p-4">
                <p className="text-[11px] font-extrabold uppercase text-brand-500">Question {cur + 1}{qs.length ? ` of ${qs.length}` : ""}</p>
                {q ? <textarea value={q.text} onChange={(e) => setQs(qs.map((x, i) => i === cur ? { ...x, text: e.target.value } : x))} rows={6} placeholder="Type the question"
                  className="mt-1 w-full resize-none rounded-[10px] bg-transparent text-[17px] font-bold leading-snug outline-none focus:bg-white focus:ring-2 focus:ring-brand-200" />
                  : <p className="mt-1 text-[17px] font-bold text-mute">{gen ? "Drafting…" : "Questions appear here"}</p>}
                {q?.image_url && <div className="relative mt-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={q.image_url} alt="" className="w-full rounded-[10px]" /><button aria-label="Remove image" onClick={() => setQs(qs.map((x, i) => i === cur ? { ...x, image_url: null } : x))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white"><X className="h-3.5 w-3.5" /></button></div>}
                {q && !q.image_url && q.image_brief && <p className="mt-2 rounded-[10px] bg-[#fff4dc] px-2 py-1.5 text-[11px] font-bold text-[#a86a04]">🖼️ Add: {q.image_brief}</p>}
                <p className="mt-3 text-[11px] text-mute">Some Telugu or Hindi words are okay.</p>
              </div>
              <div className="flex flex-col items-center gap-1 pb-5 pt-2"><div className="grid h-16 w-16 place-items-center rounded-full bg-brand-500 text-white"><Mic className="h-7 w-7" /></div><p className="text-[11px] font-bold text-mute">Tap to answer · {secs}s</p></div>
            </div>
          </div>
          </>)}
          <p className="mt-2 text-center text-xs text-mute">{view === "student" ? "This is exactly what students see. Tap through it: the mic is simulated." : "Type straight into the question. Use the buttons below to add a picture."}</p>
          {q && (
            <div className="mt-3 flex items-center justify-center gap-1.5">
              <button aria-label="Previous" disabled={cur === 0} onClick={() => setCur(cur - 1)} className="grid h-9 w-9 place-items-center rounded-[9px] border border-line bg-white disabled:opacity-30"><ChevronLeft className="h-4 w-4" /></button>
              <label className="grid h-9 w-9 cursor-pointer place-items-center rounded-[9px] border border-line bg-white" title="Add image"><ImagePlus className="h-4 w-4" /><input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onImage(e.target.files[0])} /></label>
              <button aria-label="Delete question" onClick={() => { const n = qs.filter((_, i) => i !== cur); setQs(n); setCur(Math.max(0, cur - 1)); }} className="grid h-9 w-9 place-items-center rounded-[9px] border border-line bg-white text-[#e0484f]"><Trash2 className="h-4 w-4" /></button>
              <button aria-label="Next" disabled={cur >= qs.length - 1} onClick={() => setCur(cur + 1)} className="grid h-9 w-9 place-items-center rounded-[9px] border border-line bg-white disabled:opacity-30"><ChevronRight className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      </div>

      {/* bottom bar */}
      <div className="fixed inset-x-0 bottom-[72px] z-30 border-t border-line bg-white/95 backdrop-blur md:bottom-0 md:left-64">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <span className="text-sm font-bold text-mute">Due</span>
          {[["Tonight", 0], ["Tomorrow", 1], ["In 3 days", 3]].map(([l, n]) => { const v = dueAt(n as number); const on = new Date(due).toDateString() === new Date(v).toDateString();
            return <button key={l as string} onClick={() => setDue(v)} className={clsx("h-9 rounded-[9px] px-3 text-sm font-bold", on ? "bg-ink text-white" : "border border-line")}>{l as string}</button>; })}
          <span className="ml-2 text-sm font-bold text-mute">Time</span>
          {[60, 90, 120].map((s) => <button key={s} onClick={() => setSecs(s)} className={clsx("h-9 rounded-[9px] px-3 text-sm font-bold", secs === s ? "bg-ink text-white" : "border border-line")}>{s}s</button>)}
          <span className="hidden text-xs text-mute sm:inline">{fmtDate(due)} · ~{totalMin} min</span>
          <Button className="ml-auto" size="lg" loading={publishing} disabled={!qs.some((x) => x.text.trim()) || gen} onClick={publish}><Send className="h-5 w-5" /> Publish & share</Button>
        </div>
      </div>

      <Modal open={!!shared} onClose={() => router.push(backTo)} title="Assessment is live 🎉">
        <p className="text-mute">Send it to the parents&apos; WhatsApp group. Students log in with the parent&apos;s number.</p>
        <a href={waShareLink(`Dear Parents, ${sec} ${a.subject} voice assessment${chapter ? ` on ${chapter.title}` : ""}: your child answers ${qs.length} short questions by speaking (~${totalMin} min). Please finish by ${fmtDate(due)}. Open: ${link}`)} target="_blank" rel="noreferrer"
          className="mt-4 flex h-12 items-center justify-center gap-2 rounded-[10px] bg-[#25D366] font-bold text-white"><Volume2 className="h-5 w-5" /> Share on WhatsApp</a>
        <button onClick={() => navigator.clipboard.writeText(link)} className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-line font-bold"><Copy className="h-4 w-4" /> Copy link</button>
        <p className="mt-2 truncate text-center text-xs text-mute" data-testid="share-link">{link}</p>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => router.push(backTo)}>Back to {sec}</Button>
      </Modal>
    </div>
  );
}
