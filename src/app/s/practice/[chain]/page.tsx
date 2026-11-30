"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Mic, Square, RotateCcw, ArrowRight, Loader2, Lightbulb } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getStudent } from "@/lib/student";
import { useRecorder, Waveform } from "@/components/useRecorder";
import { useLiveDictation } from "@/components/useLiveDictation";
import { HealthRing } from "@/components/HealthRing";
import { Tag } from "@/components/Overview";
import { Button } from "@/components/ui";
import { Coin } from "@/components/Coin";

type Q = { ord: number; text: string; key_points: string[] | null; time_limit_sec: number };
type R = { transcript: string; score: number; good: string[]; improve: string[]; model_answer: string; coins: number };
const CLUE_COST = 2;


export default function Practice() {
  const { chain } = useParams<{ chain: string }>();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [qs, setQs] = useState<Q[]>([]);
  const [i, setI] = useState(0);
  const [res, setRes] = useState<R | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [wallet, setWallet] = useState(0);
  const [clues, setClues] = useState(0);
  const [used, setUsed] = useState(0);
  const [heard, setHeard] = useState("");
  const q = qs[i];
  const rec = useRecorder({ limitSec: q?.time_limit_sec || 90 });
  const dict = useLiveDictation(useCallback((t: string) => setHeard((h) => (h ? h + " " : "") + t), []));
  const dictStop = dict.stop;
  useEffect(() => { if (rec.state !== "recording") dictStop(); }, [rec.state, dictStop]);

  useEffect(() => {
    const sb = supabase();
    sb.from("viva_bank_chains").select("title, subject").eq("id", chain).maybeSingle().then(({ data }) => { setTitle(data?.title || "Practice"); setSubject(data?.subject || ""); });
    sb.from("viva_bank_questions").select("ord, text, key_points, time_limit_sec").eq("chain_id", chain).order("ord").then(({ data }) => setQs((data as Q[]) || []));
    const t = getStudent()?.token; if (t) sb.rpc("student_progress", { p_token: t }).then(({ data }) => setWallet(Number(data?.coins || 0)));
  }, [chain]);

  // clue 1: the key words; clue 2: the first full point; clue 3: the second point
  const kp = q?.key_points || [];
  const clueText = [kp.map((k) => k.split(/[,:;(]/)[0].split(" ").slice(0, 3).join(" ")).join(" · "), kp[0], kp[1]].filter(Boolean) as string[];
  async function start() { setHeard(""); await rec.start(); if (dict.supported) dict.start(); }
  function stop() { rec.stop(); dict.stop(); }
  async function check() {
    if (!rec.blob || !q) return;
    setBusy(true); setErr(null);
    const f = new FormData();
    f.append("token", getStudent()?.token || ""); f.append("question", q.text); f.append("points", kp.join("; ")); f.append("audio", rec.blob, "answer.webm");
    f.append("chain", chain); f.append("subject", subject); f.append("clues", String(clues));
    const r = await fetch("/api/practice", { method: "POST", body: f }); const d = await r.json().catch(() => ({}));
    setBusy(false); if (!r.ok) { setErr(d.error?.includes("key not set") ? d.error : "Couldn't check that. Try again."); return; }
    setRes(d); setUsed(clues); setClues(0); setWallet((w) => w + (d.coins || 0));
  }
  const next = () => { rec.reset(); setRes(null); setClues(0); setUsed(0); setHeard(""); setI(i + 1); };
  const left = wallet - clues * CLUE_COST;

  return (
    <div className="mx-auto min-h-screen max-w-md px-5 py-6">
      <div className="flex items-center justify-between">
        <Link href="/s" className="text-sm font-extrabold text-brand-600">← Back</Link>
        <span className="flex items-center gap-1.5 rounded-full bg-[#fff4cc] px-3 py-1 text-sm font-extrabold text-[#8a5a00]" data-testid="wallet"><Coin /> {left}</span>
      </div>
      <p className="mt-2 text-lg font-extrabold">{title}</p>
      <p className="text-xs font-bold text-mute">Practice · question {Math.min(i + 1, qs.length)} of {qs.length} · up to 10 coins each</p>
      {!q ? (qs.length ? <div className="mt-16 text-center"><p className="text-2xl font-extrabold">Practice done 🎉</p><p className="mt-1 flex items-center justify-center gap-1 font-bold text-[#8a5a00]"><Coin /> {wallet} coins</p><Link href="/s"><Button className="mt-4">Back</Button></Link></div> : <Loader2 className="mx-auto mt-16 h-6 w-6 animate-spin" />) : (
        <div className="mt-4 space-y-4">
          <div className="rounded-[18px] bg-white p-5"><p className="text-xl font-extrabold leading-snug">{q.text}</p></div>

          {!res && (<>
            {/* clues cost coins and reduce what this answer can earn */}
            <div className="rounded-[14px] border border-dashed border-[#f2c14e] bg-[#fffaf0] p-3">
              {clues === 0 ? <p className="text-sm text-[#8a5a00]">Stuck? Buy a clue.</p> : clueText.slice(0, clues).map((c, k) => <p key={k} className="text-sm font-bold text-[#8a5a00]">💡 {c}</p>)}
              {clues < clueText.length && <button disabled={left < CLUE_COST || rec.state === "recording"} onClick={() => setClues(clues + 1)} className="mt-2 flex h-10 items-center gap-1.5 rounded-[10px] bg-white px-3 text-sm font-bold text-[#8a5a00] ring-1 ring-[#f2c14e] disabled:opacity-40">
                <Lightbulb className="h-4 w-4" /> Clue {clues + 1} · −{CLUE_COST} <Coin size={14} /></button>}
            </div>

            <div className="flex flex-col items-center gap-3 pt-2">
              {rec.state === "recording" && <div className="w-full rounded-[14px] bg-white px-3 py-2"><Waveform wave={rec.wave} height={36} /></div>}
              {(rec.state === "recording" || heard) && <p className="w-full rounded-[14px] bg-white px-3 py-2 text-[15px]" data-testid="live-words">{heard}{dict.live && <span className="text-mute"> {dict.live}</span>}{!heard && !dict.live && <span className="text-mute">{dict.supported ? "Your words appear here as you speak…" : "Recording…"}</span>}</p>}
              {rec.state === "recording" ? <button onClick={stop} aria-label="Stop" className="grid h-20 w-20 place-items-center rounded-full bg-[#e0484f] text-white"><Square className="h-8 w-8" fill="currentColor" /></button>
                : rec.blob ? (<>
                  {rec.url && <audio controls src={rec.url} className="w-full" />}
                  <div className="grid w-full grid-cols-2 gap-2"><Button variant="secondary" onClick={start}><RotateCcw className="h-4 w-4" /> Again</Button><Button loading={busy} onClick={check}>Check my answer</Button></div>
                </>) : <button onClick={start} aria-label="Record" className="grid h-20 w-20 place-items-center rounded-full bg-brand-500 text-white"><Mic className="h-9 w-9" /></button>}
              <p className="text-xs font-bold text-mute">{rec.state === "recording" ? `${Math.floor(rec.elapsed)}s · tap to stop` : rec.blob ? "" : "Tap and speak your answer"}</p>
              {err && <p className="text-sm font-bold text-[#e0484f]">{err}</p>}
            </div>
          </>)}

          {res && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 rounded-[18px] bg-white p-4" data-testid="coins-earned">
                <HealthRing value={res.score} size={64} stroke={7} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-2xl font-extrabold text-[#8a5a00]">+{res.coins} <Coin size={24} /></p>
                  <p className="text-xs font-bold text-mute">{Math.round(res.score / 10)} for accuracy{used ? ` − ${used * CLUE_COST} for ${used} clue${used > 1 ? "s" : ""}` : ""}</p>
                </div>
              </div>
              <div className="rounded-[18px] bg-white p-4">
                <p className="text-xs font-extrabold uppercase text-mute">You said</p>
                <p className="mt-1 text-sm">“{res.transcript}”</p>
                <div className="mt-2 flex flex-wrap gap-1.5">{res.good.map((g) => <Tag key={g} tone="green">✓ {g}</Tag>)}{res.improve.map((g) => <Tag key={g} tone="amber">+ {g}</Tag>)}</div>
              </div>
              <div className="rounded-[18px] bg-[#e7f7ef] p-4">
                <p className="text-xs font-extrabold uppercase text-[#14a06b]">The right answer</p>
                <p className="mt-1 text-sm">{res.model_answer}</p>
                {kp.length > 0 && <ul className="mt-2 space-y-0.5 text-sm">{kp.map((k) => <li key={k}>✓ {k}</li>)}</ul>}
              </div>
              <div className="grid grid-cols-2 gap-2"><Button variant="secondary" onClick={() => { rec.reset(); setRes(null); setClues(0); setHeard(""); }}><RotateCcw className="h-4 w-4" /> Try again</Button><Button onClick={next}>Next <ArrowRight className="h-4 w-4" /></Button></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
