"use client";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Mic, Square, RotateCcw, Send, Volume2, Loader2, CheckCircle2, Clock, MicOff } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getStudent, setStudent } from "@/lib/student";
import { useRecorder, Waveform } from "@/components/useRecorder";
import { useLiveDictation } from "@/components/useLiveDictation";
import { Button } from "@/components/ui";

type Intro = { ok: boolean; assessment_id: string; title: string; subject: string; topic: string; state: string; questions: number; total_seconds: number; due_at: string | null; done_count: number; error?: string };
type Q = { done: false; attempt_id: string; answer_id: string; ord: number; total: number; position: number; text: string; image_url: string | null; teacher_audio_url: string | null; time_limit_sec: number; due_at: string | null };
type Next = Q | { done: true; reason: string };
type Phase = "loading" | "intro" | "miccheck" | "think" | "record" | "review" | "sending" | "done" | "closed" | "error";

function beep() {
  try { const ac = new AudioContext(); const o = ac.createOscillator(); const g = ac.createGain(); o.frequency.value = 880; g.gain.value = 0.08; o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.18); setTimeout(() => ac.close(), 400); } catch { /* ignore */ }
}

export default function Viva() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [intro, setIntro] = useState<Intro | null>(null);
  const [q, setQ] = useState<Q | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [doneReason, setDoneReason] = useState<string>("");
  const [think, setThink] = useState(15);
  const [takes, setTakes] = useState(0);
  const [leftApp, setLeftApp] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [quiet, setQuiet] = useState(false);
  const [check, setCheck] = useState<{ peak: number; noise: number; done: boolean }>({ peak: 0, noise: 0, done: false });
  const beeped = useRef(false);
  const token = useRef<string>("");
  const rec = useRecorder({ limitSec: q?.time_limit_sec || 90 });
  const [heard, setHeard] = useState("");
  const addHeard = useCallback((t: string) => setHeard((h) => (h ? h + " " : "") + t), []);
  const dict = useLiveDictation(addHeard);
  const dictStop = dict.stop;
  useEffect(() => { if (rec.state !== "recording") dictStop(); }, [rec.state, dictStop]);
  const mic = useRecorder({ limitSec: 5 });

  const loadNext = useCallback(async (aid: string) => {
    const { data, error } = await supabase().rpc("student_next", { p_token: token.current, p_assessment_id: aid });
    if (error) { setPhase("error"); setErr(error.message); return; }
    const n = data as Next;
    if (n.done) { setDoneReason(n.reason); setPhase(n.reason === "closed" || n.reason === "upcoming" ? "closed" : "done"); return; }
    setQ(n); setTakes(0); setLeftApp(0); setThink(15); beeped.current = false; rec.reset(); setPhase("think");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const s = getStudent();
    if (!s) { router.replace(`/a/${code}`); return; }
    token.current = s.token;
    supabase().rpc("student_open", { p_token: s.token, p_code: code }).then(({ data, error }) => {
      if (error) { setStudent(null); router.replace(`/a/${code}`); return; }
      const i = data as Intro;
      if (!i.ok) { router.replace(`/a/${code}`); return; }
      setIntro(i);
      setPhase(i.state === "submitted" ? "done" : i.state === "closed" || i.state === "upcoming" ? "closed" : "intro");
      if (i.state === "submitted") setDoneReason("submitted");
      if (i.state === "upcoming") setDoneReason("upcoming");
    });
  }, [code, router]);

  // think countdown
  useEffect(() => {
    if (phase !== "think") return;
    if (think <= 0) { startRecording(); return; }
    const t = setTimeout(() => setThink(think - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, think]); // eslint-disable-line react-hooks/exhaustive-deps

  // count leaving the app while a question is open
  useEffect(() => {
    const h = () => { if (document.hidden && ["think", "record", "review"].includes(phase)) setLeftApp((n) => n + 1); };
    document.addEventListener("visibilitychange", h);
    return () => document.removeEventListener("visibilitychange", h);
  }, [phase]);

  // recording: 10-second warning beep, silence hint, auto stop at limit
  useEffect(() => {
    if (rec.state === "stopped" && phase === "record") setPhase("review");
  }, [rec.state, phase]);
  useEffect(() => {
    if (phase !== "record" || !q) return;
    const left = q.time_limit_sec - rec.elapsed;
    if (left <= 10 && !beeped.current) { beeped.current = true; beep(); }
    if (rec.elapsed > 5 && rec.elapsed < 6) setQuiet(Math.max(...rec.wave.slice(-50), 0) < 0.06);
  }, [rec.elapsed, phase, q, rec.wave]);

  // auto-submit at the due time
  useEffect(() => {
    if (!q?.due_at || !["think", "record", "review"].includes(phase)) return;
    const ms = new Date(q.due_at).getTime() - Date.now();
    if (ms > 2147483647) return;
    const t = setTimeout(async () => {
      const b = rec.state === "recording" ? await rec.stop() : rec.blob;
      await submit(b, true);
    }, Math.max(0, ms));
    return () => clearTimeout(t);
  }, [q, phase, rec.state, rec.blob]); // eslint-disable-line react-hooks/exhaustive-deps

  async function startRecording() {
    setQuiet(false); setErr(null);
    setPhase("record");
    setTakes((t) => t + 1);
    setHeard("");
    await rec.start();
    if (dict.supported) dict.start(); // words appear as the student speaks; the recording is still what gets scored
  }

  async function submit(blob: Blob | null, auto = false) {
    if (!q) return;
    setPhase("sending"); setErr(null);
    const fd = new FormData();
    fd.append("token", token.current); fd.append("answer_id", q.answer_id); fd.append("attempt_id", q.attempt_id);
    fd.append("duration", String(Math.round(rec.elapsed))); fd.append("takes", String(Math.max(takes, 1))); fd.append("left_app", String(leftApp));
    if (blob) fd.append("audio", blob, `answer.${blob.type.includes("mp4") ? "m4a" : "webm"}`);
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch("/api/student/answer", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "upload failed");
        const n = data as Next;
        if (n.done) { setDoneReason(auto ? "auto_submitted" : n.reason); setPhase("done"); }
        else { setQ(n); setTakes(0); setLeftApp(0); setThink(15); beeped.current = false; rec.reset(); setPhase("think"); }
        return;
      } catch (e) {
        if (attempt === 2) { setErr(navigator.onLine ? `Couldn't send your answer (${(e as Error).message}).` : "You're offline. Your answer is saved here; tap Submit again when you're back online."); setPhase("review"); }
        else await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      }
    }
  }

  async function runMicCheck() {
    setCheck({ peak: 0, noise: 0, done: false });
    await mic.start();
  }
  useEffect(() => {
    if (mic.state !== "recording") return;
    setCheck((c) => ({ ...c, peak: Math.max(c.peak, mic.level), noise: mic.elapsed < 0.8 ? Math.max(c.noise, mic.level) : c.noise }));
  }, [mic.level, mic.elapsed, mic.state]);
  useEffect(() => { if (mic.state === "stopped") setCheck((c) => ({ ...c, done: true })); }, [mic.state]);

  const pct = q ? (q.position - 1) / q.total : 0;
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col">
      <header className="sticky top-0 z-10 bg-canvas/95 px-5 pb-3 pt-5 backdrop-blur">
        <div className="flex items-center justify-between">
          <Link href="/s" className="text-sm font-extrabold text-brand-600">← My tasks</Link>
          {q && ["think", "record", "review", "sending"].includes(phase) && <span className="rounded-full bg-white px-3 py-1 text-sm font-black text-brand-700">Question {q.position} of {q.total}</span>}
        </div>
        {intro && <p className="mt-2 truncate text-lg font-black">{intro.title}</p>}
        {q && ["think", "record", "review", "sending"].includes(phase) && <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-100"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct * 100}%` }} /></div>}
      </header>

      <main className="flex flex-1 flex-col px-5 pb-8">
        {phase === "loading" && <div className="mt-24 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand-500" /></div>}

        {phase === "intro" && intro && (
          <div className="animate-pop mt-4 space-y-4">
            <div className="rounded-3xl bg-white p-5">
              <p className="text-sm font-extrabold uppercase text-brand-500">{intro.subject}</p>
              <p className="mt-1 text-2xl font-black">{intro.topic || intro.title}</p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                <div className="rounded-2xl bg-brand-50 p-3"><p className="text-2xl font-black text-brand-700">{intro.questions}</p><p className="text-xs font-bold text-ink/50">questions</p></div>
                <div className="rounded-2xl bg-brand-50 p-3"><p className="text-2xl font-black text-brand-700">~{Math.ceil((intro.total_seconds + intro.questions * 20) / 60)}</p><p className="text-xs font-bold text-ink/50">minutes</p></div>
              </div>
            </div>
            <div className="space-y-2 rounded-3xl bg-white p-5 text-[15px] font-bold text-ink/70">
              <p>👂 Questions appear one at a time.</p>
              <p>🎙️ Speak your answer. You can listen and re-record before you submit.</p>
              <p>🔒 Once you submit an answer, you can&apos;t go back.</p>
              <p>💬 Some Telugu or Hindi words are okay.</p>
              {intro.due_at && <p className="flex items-center gap-1 text-amber-700"><Clock className="h-4 w-4" /> Submit before {new Date(intro.due_at).toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit" })}. It sends automatically at that time.</p>}
            </div>
            <Button size="lg" className="w-full" onClick={() => setPhase("miccheck")}>{intro.state === "in_progress" ? "Continue" : "Let's start"}</Button>
          </div>
        )}

        {phase === "miccheck" && (
          <div className="animate-pop mt-6 flex flex-col items-center text-center">
            <p className="text-2xl font-black">Quick mic check</p>
            <p className="mt-1 font-bold text-ink/50">Tap the mic and say: <span className="text-brand-600">&quot;I&apos;m ready!&quot;</span></p>
            <button onClick={runMicCheck} disabled={mic.state === "recording"} aria-label="Start mic check"
              className={clsx("mt-8 grid h-32 w-32 place-items-center rounded-full bg-brand-500 text-white shadow-[0_6px_0_0_var(--color-brand-700)]", mic.state === "recording" && "pulse-ring")}>
              <Mic className="h-14 w-14" />
            </button>
            <div className="mt-6 h-4 w-56 overflow-hidden rounded-full bg-brand-100"><div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${Math.min(100, mic.level * 100)}%` }} /></div>
            {mic.error && <MicHelp />}
            {check.done && (
              check.peak < 0.08 ? (
                <div className="mt-6 rounded-2xl bg-amber-50 p-4 font-bold text-amber-800">I couldn&apos;t hear you. Hold the phone closer and try again.<div className="mt-3 flex justify-center gap-2"><Button size="sm" onClick={runMicCheck}>Try again</Button><Button size="sm" variant="ghost" onClick={() => loadNext(intro!.assessment_id)}>Continue anyway</Button></div></div>
              ) : check.noise > 0.3 ? (
                <div className="mt-6 rounded-2xl bg-amber-50 p-4 font-bold text-amber-800">It&apos;s a bit noisy. Move somewhere quieter or hold the phone closer.<div className="mt-3 flex justify-center gap-2"><Button size="sm" onClick={runMicCheck}>Retry</Button><Button size="sm" variant="ghost" onClick={() => loadNext(intro!.assessment_id)}>Continue anyway</Button></div></div>
              ) : (
                <div className="mt-6 w-full"><p className="font-black text-emerald-600">🎉 Sounds great!</p><Button size="lg" className="mt-4 w-full" onClick={() => loadNext(intro!.assessment_id)}>Show the first question</Button></div>
              )
            )}
          </div>
        )}

        {q && ["think", "record", "review", "sending"].includes(phase) && (
          <div className="mt-2 flex flex-1 flex-col">
            <div className="animate-pop rounded-3xl bg-white p-5">
              <p className="text-xs font-black uppercase tracking-wide text-brand-500">Question {q.position}</p>
              <p className="mt-1 text-[22px] font-extrabold leading-snug">{q.text}</p>
              {q.image_url && (<img src={q.image_url} alt="Picture for this question" className="mt-3 w-full rounded-2xl border-2 border-brand-100" />)}
              {q.teacher_audio_url && <TeacherVoice src={q.teacher_audio_url} />}
            </div>

            <div className="mt-auto flex flex-col items-center pt-8">
              {phase === "think" && (
                <>
                  <div className="relative grid h-32 w-32 place-items-center">
                    <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="#e9e3ff" strokeWidth="8" /><circle cx="50" cy="50" r="45" fill="none" stroke="#7650f7" strokeWidth="8" strokeLinecap="round" strokeDasharray={283} strokeDashoffset={283 * (1 - think / 15)} className="transition-all duration-1000" /></svg>
                    <span className="text-4xl font-black text-brand-700">{think}</span>
                  </div>
                  <p className="mt-3 font-extrabold text-ink/60">Think time · What? Why? Example?</p>
                  <Button size="lg" className="mt-5 w-full" onClick={startRecording}><Mic className="h-5 w-5" /> I&apos;m ready, start recording</Button>
                </>
              )}
              {(phase === "record" || phase === "review") && (heard || dict.live || phase === "record") && (
                <p className="mb-3 w-full rounded-2xl bg-white px-4 py-3 text-[16px] leading-relaxed" data-testid="live-words">
                  {heard}{dict.live && <span className="text-ink/40"> {dict.live}</span>}
                  {!heard && !dict.live && <span className="text-ink/40">{dict.supported ? "Your words will appear here as you speak…" : "Recording…"}</span>}
                </p>
              )}
              {phase === "record" && (
                <>
                  <div className="w-full rounded-3xl bg-white px-4 py-3"><Waveform wave={rec.wave} /></div>
                  <p className={clsx("mt-3 text-3xl font-black tabular-nums", q.time_limit_sec - rec.elapsed <= 10 ? "text-rose-500" : "text-ink")}>
                    {Math.floor(rec.elapsed / 60)}:{String(Math.floor(rec.elapsed % 60)).padStart(2, "0")}<span className="text-lg text-ink/30"> / {Math.floor(q.time_limit_sec / 60)}:{String(q.time_limit_sec % 60).padStart(2, "0")}</span>
                  </p>
                  {q.time_limit_sec - rec.elapsed <= 10 && <p className="font-extrabold text-rose-500">10 seconds left</p>}
                  {quiet && <p className="mt-1 rounded-full bg-amber-100 px-4 py-1 text-sm font-extrabold text-amber-800">I can&apos;t hear you yet. Start speaking when ready.</p>}
                  <button onClick={() => { rec.stop(); dict.stop(); }} aria-label="Stop recording" className="pulse-ring mt-5 grid h-24 w-24 place-items-center rounded-full bg-rose-500 text-white shadow-[0_6px_0_0_#be123c]"><Square className="h-10 w-10" fill="currentColor" /></button>
                  <p className="mt-2 text-sm font-extrabold text-ink/50">Tap to stop</p>
                  {rec.error && <MicHelp />}
                </>
              )}
              {(phase === "review" || phase === "sending") && (
                <div className="w-full">
                  <p className="mb-2 text-center font-extrabold text-ink/60">Listen to your answer</p>
                  {rec.url && <audio controls src={rec.url} className="w-full" />}
                  {rec.elapsed < 10 && phase === "review" && <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-2 text-center text-sm font-bold text-amber-800">That was short. Add a reason or an example?</p>}
                  {err && <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-2 text-center text-sm font-bold text-rose-600">{err}</p>}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <Button size="lg" variant="secondary" disabled={phase === "sending"} onClick={startRecording}><RotateCcw className="h-5 w-5" /> Re-record</Button>
                    <Button size="lg" variant="success" loading={phase === "sending"} onClick={() => submit(rec.blob)}><Send className="h-5 w-5" /> Submit</Button>
                  </div>
                  <p className="mt-3 text-center text-xs font-bold text-ink/40">Submit is final for this question.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {phase === "done" && (
          <div className="animate-pop mt-16 text-center">
            <CheckCircle2 className="mx-auto h-24 w-24 text-emerald-500" />
            <p className="mt-4 text-3xl font-black">{doneReason === "auto_submitted" ? "Time's up!" : "All done!"}</p>
            <p className="mt-2 font-bold text-ink/60">{doneReason === "auto_submitted" ? "Your answers were submitted automatically." : "Your answers are with your teacher."} Great effort! 🌟</p>
            <Link href="/s"><Button size="lg" className="mt-8 w-full">Back to my tasks</Button></Link>
          </div>
        )}
        {phase === "closed" && (
          <div className="animate-pop mt-16 text-center">
            <p className="text-6xl">{doneReason === "upcoming" ? "⏳" : "🔒"}</p>
            <p className="mt-4 text-2xl font-black">{doneReason === "upcoming" ? "This viva hasn't opened yet" : "This viva is closed"}</p>
            <Link href="/s"><Button size="lg" variant="secondary" className="mt-8 w-full">Back to my tasks</Button></Link>
          </div>
        )}
        {phase === "error" && <p className="mt-16 rounded-2xl bg-rose-50 p-4 text-center font-bold text-rose-600">Something went wrong: {err}</p>}
      </main>
    </div>
  );
}

function TeacherVoice({ src }: { src: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  return (
    <button onClick={() => { const a = ref.current!; if (playing) { a.pause(); } else { a.currentTime = 0; a.play(); } }} className="mt-3 flex items-center gap-2 rounded-2xl bg-brand-50 px-4 py-2.5 font-extrabold text-brand-700">
      <Volume2 className="h-5 w-5" /> {playing ? "Playing…" : "Play teacher's voice"}
      <audio ref={ref} src={src} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
    </button>
  );
}
function MicHelp() {
  return (
    <div className="mt-6 w-full rounded-2xl bg-rose-50 p-4 text-left text-sm font-bold text-rose-700">
      <p className="flex items-center gap-2 text-base"><MicOff className="h-5 w-5" /> The microphone is blocked</p>
      <ol className="mt-2 list-decimal space-y-1 pl-5"><li>Tap the 🔒 lock icon next to the web address.</li><li>Tap <b>Permissions</b> → <b>Microphone</b> → <b>Allow</b>.</li><li>Reload this page.</li></ol>
    </div>
  );
}
