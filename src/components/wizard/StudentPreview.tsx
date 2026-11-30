"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Mic, Pause, Play, RotateCcw, Send, Square, Volume2, X, ZoomIn } from "lucide-react";
import clsx from "clsx";
import type { Question } from "@/lib/types";

type Phase = "intro" | "think" | "record" | "review" | "done";
const THINK = 15;

/**
 * A working, tappable copy of the student's phone screen, for the teacher to try before publishing.
 * Nothing is recorded: the mic, timer and playback are simulated so the teacher feels the real pacing.
 */
export function StudentPreview({ title, subject, questions, start = 0, secs, dueLabel, onIndex, height = 560 }: {
  title: string; subject?: string; questions: Question[]; start?: number; secs?: number; dueLabel?: string; onIndex?: (i: number) => void; height?: number;
}) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [i, setI] = useState(start);
  const [t, setT] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [playing, setPlaying] = useState(false);
  const qs = questions.filter((q) => q.text.trim() || q.image_url);
  const q = qs[Math.min(i, qs.length - 1)];
  const limit = q?.time_limit_sec || secs || 90;
  const total = qs.length;

  // teacher picks another question in the list → jump straight to it
  useEffect(() => { setI(start); setPhase((p) => (p === "intro" || p === "done" ? p : "think")); setT(0); }, [start]);
  useEffect(() => {
    if (phase !== "think" && phase !== "record") return;
    const id = setInterval(() => setT((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);
  useEffect(() => { if (phase === "think" && t >= THINK) { setPhase("record"); setT(0); } if (phase === "record" && t >= limit) { setPhase("review"); } }, [t, phase, limit]);
  useEffect(() => { if (!playing) return; const id = setTimeout(() => setPlaying(false), 2500); return () => clearTimeout(id); }, [playing]);

  const go = (p: Phase) => { setPhase(p); setT(0); setPlaying(false); };
  const submit = () => { if (i + 1 >= total) go("done"); else { setI(i + 1); onIndex?.(i + 1); go("think"); } };
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const inQ = phase === "think" || phase === "record" || phase === "review";
  const mins = Math.max(1, Math.ceil(qs.reduce((n, x) => n + (x.time_limit_sec || secs || 90) + 20, 0) / 60));

  return (
    <div className="mx-auto w-[300px] rounded-[2.4rem] bg-ink p-2.5 shadow-xl" data-testid="student-preview">
      <div className="relative flex flex-col overflow-hidden rounded-[2rem] bg-canvas" style={{ height }}>
        <div className="bg-white px-4 pb-3 pt-4">
          <div className="flex items-center justify-between text-[11px] font-extrabold">
            <span className="text-brand-600">← My tasks</span>
            {inQ && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-brand-700">Question {i + 1} of {total}</span>}
          </div>
          <p className="mt-1 truncate text-sm font-extrabold">{title}</p>
          {inQ && <div className="mt-2 flex gap-1">{qs.map((_, k) => <span key={k} className={clsx("h-1.5 flex-1 rounded-full", k < i ? "bg-brand-500" : k === i ? "bg-brand-300" : "bg-brand-100")} />)}</div>}
        </div>

        {total === 0 ? <p className="m-auto px-6 text-center text-sm font-bold text-mute">Questions appear here once drafted.</p> : (
          <div className="flex flex-1 flex-col overflow-y-auto px-3.5 pb-4 pt-3 [scrollbar-width:thin]">
            {phase === "intro" && (
              <div className="space-y-3">
                <div className="rounded-[18px] bg-white p-4">
                  {subject && <p className="text-[10px] font-extrabold uppercase text-brand-500">{subject}</p>}
                  <p className="text-lg font-extrabold leading-tight">{title}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-brand-50 p-2"><p className="text-xl font-extrabold text-brand-700">{total}</p><p className="text-[10px] font-bold text-mute">questions</p></div>
                    <div className="rounded-xl bg-brand-50 p-2"><p className="text-xl font-extrabold text-brand-700">~{mins}</p><p className="text-[10px] font-bold text-mute">minutes</p></div>
                  </div>
                </div>
                <div className="space-y-1.5 rounded-[18px] bg-white p-4 text-[12px] font-bold text-ink/70">
                  <p>👂 Questions appear one at a time.</p>
                  <p>🎙️ Speak your answer. Listen and re-record before you submit.</p>
                  <p>🔒 Once you submit, you can&apos;t go back.</p>
                  <p>💬 Some Telugu or Hindi words are okay.</p>
                  {dueLabel && <p className="flex items-center gap-1 text-[#a86a04]"><Clock className="h-3.5 w-3.5" /> Submit before {dueLabel}</p>}
                </div>
                <button onClick={() => go("think")} className="h-11 w-full rounded-[12px] bg-brand-500 text-sm font-extrabold text-white">Let&apos;s start</button>
              </div>
            )}

            {inQ && q && (
              <>
                <div className="rounded-[18px] bg-white p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wide text-brand-500">Question {i + 1}</p>
                  <p className="mt-1 text-[16px] font-extrabold leading-snug">{q.text}</p>
                  {q.image_url ? (
                    <button onClick={() => setZoom(true)} className="group relative mt-2.5 block w-full" aria-label="Zoom picture">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={q.image_url} alt="Picture for this question" className="w-full rounded-[12px] border-2 border-brand-100" />
                      <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-ink"><ZoomIn className="h-3 w-3" /> Tap to zoom</span>
                    </button>
                  ) : q.image_brief ? (
                    <div className="mt-2.5 grid h-28 place-items-center rounded-[12px] border-2 border-dashed border-[#f2c14e] bg-[#fffaf0] px-3 text-center text-[11px] font-bold text-[#a86a04]">🖼️ Diagram goes here<br /><span className="font-semibold">{q.image_brief}</span></div>
                  ) : null}
                  {q.teacher_audio_url && <div className="mt-2.5 flex items-center gap-2 rounded-[12px] bg-brand-50 px-3 py-2 text-[12px] font-bold text-brand-700"><Volume2 className="h-4 w-4" /> Play teacher&apos;s voice</div>}
                </div>

                <div className="mt-auto flex flex-col items-center pt-5">
                  {phase === "think" && (<>
                    <div className="relative grid h-20 w-20 place-items-center">
                      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="#ece6ff" strokeWidth="9" /><circle cx="50" cy="50" r="44" fill="none" stroke="#7c5cff" strokeWidth="9" strokeLinecap="round" strokeDasharray={276} strokeDashoffset={276 * (t / THINK)} className="transition-all duration-1000" /></svg>
                      <span className="text-2xl font-extrabold text-brand-700">{THINK - t}</span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-extrabold text-mute">Think time · What? Why? Example?</p>
                    <button onClick={() => go("record")} className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-[12px] bg-brand-500 text-sm font-extrabold text-white"><Mic className="h-4 w-4" /> I&apos;m ready, tap to answer</button>
                  </>)}
                  {phase === "record" && (<>
                    <div className="flex h-12 w-full items-center justify-center gap-[3px] rounded-[14px] bg-white px-3">
                      {Array.from({ length: 28 }, (_, k) => <span key={k} className="w-[3px] rounded-full bg-brand-500" style={{ height: `${18 + 70 * Math.abs(Math.sin((k + t * 3) * 0.9))}%`, transition: "height .4s" }} />)}
                    </div>
                    <p className={clsx("mt-2 text-2xl font-extrabold tabular-nums", limit - t <= 10 ? "text-[#e0484f]" : "text-ink")}>{mmss(t)}<span className="text-sm text-mute"> / {mmss(limit)}</span></p>
                    <button onClick={() => go("review")} aria-label="Stop recording" className="pulse-ring mt-2 grid h-16 w-16 place-items-center rounded-full bg-[#e0484f] text-white"><Square className="h-7 w-7" fill="currentColor" /></button>
                    <p className="mt-1 text-[11px] font-extrabold text-mute">Recording… tap to stop</p>
                  </>)}
                  {phase === "review" && (
                    <div className="w-full">
                      <p className="mb-1.5 text-center text-[11px] font-extrabold text-mute">Listen to your answer</p>
                      <button onClick={() => setPlaying(!playing)} className="flex h-11 w-full items-center gap-2 rounded-full bg-white px-3">
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-500 text-white">{playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-100"><span className="block h-full bg-brand-500 transition-all duration-[2500ms] ease-linear" style={{ width: playing ? "100%" : "0%" }} /></span>
                        <span className="text-[11px] font-bold text-mute">{mmss(Math.max(t, 1))}</span>
                      </button>
                      {t < 10 && <p className="mt-2 rounded-[10px] bg-[#fff4dc] px-2 py-1.5 text-center text-[11px] font-bold text-[#a86a04]">That was short. Add a reason or an example?</p>}
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button onClick={() => go("record")} className="flex h-11 items-center justify-center gap-1 rounded-[12px] border border-line bg-white text-sm font-extrabold"><RotateCcw className="h-4 w-4" /> Re-record</button>
                        <button onClick={submit} className="flex h-11 items-center justify-center gap-1 rounded-[12px] bg-[#14a06b] text-sm font-extrabold text-white"><Send className="h-4 w-4" /> Submit</button>
                      </div>
                      <p className="mt-1.5 text-center text-[10px] font-bold text-mute">Submit is final for this question.</p>
                    </div>
                  )}
                </div>
              </>
            )}

            {phase === "done" && (
              <div className="m-auto text-center">
                <CheckCircle2 className="mx-auto h-16 w-16 text-[#14a06b]" />
                <p className="mt-2 text-lg font-extrabold">All done! 🎉</p>
                <p className="text-xs font-bold text-mute">Your teacher will listen to your answers.</p>
                <button onClick={() => { setI(0); onIndex?.(0); go("intro"); }} className="mt-4 h-10 rounded-[10px] border border-line bg-white px-4 text-sm font-bold">Try again from the start</button>
              </div>
            )}
          </div>
        )}

        {zoom && q?.image_url && (
          <div className="absolute inset-0 z-10 flex flex-col bg-black/90" onClick={() => setZoom(false)}>
            <button aria-label="Close" className="m-3 ml-auto grid h-8 w-8 place-items-center rounded-full bg-white/20 text-white"><X className="h-4 w-4" /></button>
            <div className="flex flex-1 items-center overflow-auto p-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={q.image_url} alt="" className="w-full" /></div>
            <p className="pb-4 text-center text-[11px] font-bold text-white/70">Pinch or tap anywhere to close</p>
          </div>
        )}
      </div>
    </div>
  );
}
