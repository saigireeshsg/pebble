"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { Mic, Square, RotateCcw, ArrowRight, Loader2, Lightbulb, Eye, Lock, Timer } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getStudent } from "@/lib/student";
import { useRecorder, Waveform } from "@/components/useRecorder";
import { useLiveDictation } from "@/components/useLiveDictation";
import { HealthRing } from "@/components/HealthRing";
import { Tag } from "@/components/Overview";
import { Button } from "@/components/ui";
import { Coin } from "@/components/Coin";
import { CLUE_COST, FULL, worth } from "@/lib/coins";

type Q = { ord: number; text: string; key_points: string[] | null; time_limit_sec: number };
type R = { transcript: string; score: number; good: string[]; improve: string[]; model_answer: string; coins: number };
type Done = { ord: number; coins: number; revealed: boolean; score: number | null };

export default function Practice() {
  const { chain } = useParams<{ chain: string }>();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [qs, setQs] = useState<Q[]>([]);
  const [done, setDone] = useState<Record<number, Done>>({});
  const [i, setI] = useState(0);
  const [res, setRes] = useState<R | null>(null);
  const [solution, setSolution] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [wallet, setWallet] = useState(0);
  const [clues, setClues] = useState(0);
  const [used, setUsed] = useState(0);
  const [heard, setHeard] = useState("");
  const [shownAt, setShownAt] = useState(0);
  const [sec, setSec] = useState(0);
  const [frozen, setFrozen] = useState<number | null>(null);
  const q = qs[i];
  const rec = useRecorder({ limitSec: q?.time_limit_sec || 90 });
  const dict = useLiveDictation(useCallback((t: string) => setHeard((h) => (h ? h + " " : "") + t), []));
  const dictStop = dict.stop;
  useEffect(() => { if (rec.state !== "recording") dictStop(); }, [rec.state, dictStop]);

  useEffect(() => {
    const sb = supabase(); const tok = getStudent()?.token;
    sb.from("viva_bank_chains").select("title, subject").eq("id", chain).maybeSingle().then(({ data }) => { setTitle(data?.title || "Practice"); setSubject(data?.subject || ""); });
    Promise.all([sb.from("viva_bank_questions").select("ord, text, key_points, time_limit_sec").eq("chain_id", chain).order("ord"), tok ? sb.rpc("student_practice", { p_token: tok }) : Promise.resolve({ data: null })]).then(([{ data: qq }, { data: pr }]) => {
      const d: Record<number, Done> = {};
      for (const x of (pr?.done || []) as (Done & { chain: string })[]) if (x.chain === chain) d[x.ord] = x;
      const list = (qq as Q[]) || []; setQs(list); setDone(d); setWallet(Number(pr?.coins || 0));
      const firstOpen = list.findIndex((x) => !d[x.ord]); setI(firstOpen < 0 ? list.length : firstOpen); setShownAt(Date.now());
    });
  }, [chain]);
  // the clock: the question loses value the longer it takes
  useEffect(() => {
    if (!q || res || solution || frozen != null) return;
    const t = setInterval(() => setSec(Math.floor((Date.now() - shownAt) / 1000)), 500);
    return () => clearInterval(t);
  }, [q, res, solution, frozen, shownAt]);

  const kp = q?.key_points || [];
  const tips = [kp.map((k) => k.split(/[,:;(]/)[0].split(" ").slice(0, 3).join(" ")).join(" · "), kp[0], kp[1]].filter(Boolean) as string[];
  const now = frozen ?? sec;
  const value = Math.max(0, worth(now) - clues * CLUE_COST);
  const tok = getStudent()?.token || "";

  async function start() { setHeard(""); await rec.start(); if (dict.supported) dict.start(); }
  function stop() { setFrozen(sec); rec.stop(); dict.stop(); }
  async function check() {
    if (!rec.blob || !q) return;
    setBusy(true); setErr(null);
    const f = new FormData();
    f.append("token", tok); f.append("question", q.text); f.append("points", kp.join("; ")); f.append("audio", rec.blob, "answer.webm");
    f.append("chain", chain); f.append("subject", subject); f.append("clues", String(clues)); f.append("ord", String(q.ord)); f.append("seconds", String(frozen ?? sec));
    const r = await fetch("/api/practice", { method: "POST", body: f }); const d = await r.json().catch(() => ({}));
    setBusy(false); if (!r.ok) { setErr(d.error?.includes("key not set") ? d.error : "Couldn't check that. Try again."); return; }
    setRes(d); setUsed(clues); setClues(0); setWallet((w) => w + (d.coins || 0)); setDone((x) => ({ ...x, [q.ord]: { ord: q.ord, coins: d.coins, revealed: false, score: d.score } }));
  }
  async function reveal() {
    if (!q || !confirm("See the solution? You'll get 0 coins for this question and can't earn coins on it again.")) return;
    await supabase().rpc("student_reveal", { p_token: tok, p_chain: chain, p_ord: q.ord, p_subject: subject });
    setSolution(true); setDone((x) => ({ ...x, [q.ord]: { ord: q.ord, coins: 0, revealed: true, score: null } }));
  }
  function next() {
    rec.reset(); setRes(null); setSolution(false); setClues(0); setUsed(0); setHeard(""); setFrozen(null); setSec(0); setShownAt(Date.now());
    const n = qs.findIndex((x, k) => k > i && !done[x.ord]); setI(n < 0 ? qs.length : n);
  }
  const earnedHere = Object.values(done).reduce((n, d) => n + (d.coins || 0), 0);

  return (
    <div className="mx-auto min-h-screen max-w-md px-4 py-5">
      <div className="flex items-center justify-between">
        <Link href="/s?tab=practice" className="text-sm font-extrabold text-brand-600">← Practice</Link>
        <span className="flex items-center gap-1.5 rounded-full bg-[#fff4cc] px-3 py-1 text-sm font-extrabold text-[#8a5a00]" data-testid="wallet"><Coin /> {wallet - clues * CLUE_COST}</span>
      </div>
      <p className="mt-2 text-lg font-extrabold leading-tight">{title}</p>
      {/* progress dots: green = coins earned, grey = solution seen */}
      <div className="mt-2 flex gap-1.5">{qs.map((x, k) => { const d = done[x.ord]; return <span key={x.ord} className={clsx("h-2 flex-1 rounded-full", k === i && !d ? "bg-brand-500" : d ? (d.revealed ? "bg-[#c9ccd6]" : "bg-[#14a06b]") : "bg-brand-100")} />; })}</div>

      {!q ? (qs.length ? (
        <div className="mt-12 text-center">
          <p className="text-2xl font-extrabold">Set complete 🎉</p>
          <p className="mt-1 flex items-center justify-center gap-1 font-bold text-[#8a5a00]">+{earnedHere} <Coin /> from this set</p>
          <Link href="/s?tab=practice"><Button className="mt-5">Pick the next set</Button></Link>
        </div>) : <Loader2 className="mx-auto mt-16 h-6 w-6 animate-spin" />) : (
        <div className="mt-4 space-y-3">
          {/* live value of this question */}
          {!res && !solution && (
            <div className="flex items-center gap-3 rounded-[14px] bg-ink px-4 py-3 text-white" data-testid="worth">
              <Timer className="h-5 w-5 opacity-70" />
              <div className="min-w-0 flex-1"><p className="text-xs font-bold opacity-70">{now < 30 ? `Full coins for ${30 - now}s more` : "Losing 1 coin every 10s"}</p>
                <div className="mt-1 h-1.5 rounded-full bg-white/15"><div className="h-full rounded-full bg-[#ffd43b] transition-all" style={{ width: `${(value / FULL) * 100}%` }} /></div></div>
              <span className="flex items-center gap-1 text-2xl font-extrabold text-[#ffd43b]">{value}<Coin size={20} /></span>
            </div>
          )}

          <div className="rounded-[18px] bg-white p-4"><p className="text-[11px] font-extrabold uppercase text-brand-600">Question {i + 1} of {qs.length}</p><p className="mt-1 text-xl font-extrabold leading-snug">{q.text}</p></div>

          {!res && !solution && (<>
            {(clues > 0) && <div className="space-y-1 rounded-[14px] bg-[#fffaf0] p-3">{tips.slice(0, clues).map((c, k) => <p key={k} className="text-sm font-bold text-[#8a5a00]">💡 {c}</p>)}</div>}
            <div className="grid grid-cols-2 gap-2">
              <button disabled={clues >= tips.length || value < CLUE_COST || rec.state === "recording" || !!rec.blob} onClick={() => setClues(clues + 1)}
                className="flex h-12 items-center justify-center gap-1.5 rounded-[12px] border border-[#f2c14e] bg-[#fffaf0] text-sm font-bold text-[#8a5a00] disabled:opacity-40"><Lightbulb className="h-4 w-4" /> Tip · −{CLUE_COST} <Coin size={14} /></button>
              <button disabled={rec.state === "recording"} onClick={reveal} className="flex h-12 items-center justify-center gap-1.5 rounded-[12px] border border-line bg-white text-sm font-bold text-mute disabled:opacity-40"><Eye className="h-4 w-4" /> Solution · 0 <Coin size={14} /></button>
            </div>

            <div className="flex flex-col items-center gap-3 pt-1">
              {rec.state === "recording" && <div className="w-full rounded-[14px] bg-white px-3 py-2"><Waveform wave={rec.wave} height={34} /></div>}
              {(rec.state === "recording" || heard) && <p className="w-full rounded-[14px] bg-white px-3 py-2 text-[15px]" data-testid="live-words">{heard}{dict.live && <span className="text-mute"> {dict.live}</span>}{!heard && !dict.live && <span className="text-mute">{dict.supported ? "Your words appear here as you speak…" : "Recording…"}</span>}</p>}
              {rec.state === "recording" ? <button onClick={stop} aria-label="Stop" className="grid h-20 w-20 place-items-center rounded-full bg-[#e0484f] text-white"><Square className="h-8 w-8" fill="currentColor" /></button>
                : rec.blob ? (<>
                  {rec.url && <audio controls src={rec.url} className="w-full" />}
                  <div className="grid w-full grid-cols-2 gap-2"><Button variant="secondary" onClick={() => { setFrozen(null); start(); }}><RotateCcw className="h-4 w-4" /> Again</Button><Button loading={busy} onClick={check}>Submit for {value} <Coin size={16} /></Button></div>
                </>) : <button onClick={start} aria-label="Record" className="grid h-20 w-20 place-items-center rounded-full bg-brand-500 text-white shadow-[0_5px_0_0_var(--color-brand-700)]"><Mic className="h-9 w-9" /></button>}
              <p className="text-xs font-bold text-mute">{rec.state === "recording" ? `${Math.floor(rec.elapsed)}s · tap to stop` : rec.blob ? "Listen, then submit" : "Tap and speak your answer"}</p>
              {err && <p className="text-sm font-bold text-[#e0484f]">{err}</p>}
            </div>
          </>)}

          {res && (
            <div className="flex items-center gap-4 rounded-[18px] bg-white p-4" data-testid="coins-earned">
              <HealthRing value={res.score} size={60} stroke={7} />
              <div className="min-w-0 flex-1"><p className="flex items-center gap-1.5 text-2xl font-extrabold text-[#8a5a00]">+{res.coins} <Coin size={24} /></p>
                <p className="text-xs font-bold text-mute">{worth(frozen ?? sec)} worth × {res.score}% right{used ? ` − ${used * CLUE_COST} for tips` : ""}</p></div>
            </div>
          )}
          {res && <div className="rounded-[18px] bg-white p-4"><p className="text-xs font-extrabold uppercase text-mute">You said</p><p className="mt-1 text-sm">“{res.transcript}”</p>
            <div className="mt-2 flex flex-wrap gap-1.5">{res.good.map((g) => <Tag key={g} tone="green">✓ {g}</Tag>)}{res.improve.map((g) => <Tag key={g} tone="amber">+ {g}</Tag>)}</div></div>}
          {(res || solution) && (
            <div className="rounded-[18px] bg-[#e7f7ef] p-4" data-testid="solution">
              <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#14a06b]">{solution && <Lock className="h-3.5 w-3.5" />}Solution{solution ? " · no coins for this one" : ""}</p>
              {res?.model_answer && <p className="mt-1 text-sm">{res.model_answer}</p>}
              <ul className="mt-2 space-y-0.5 text-sm">{kp.map((k) => <li key={k}>✓ {k}</li>)}</ul>
              <p className="mt-2 text-[11px] font-bold text-[#14a06b]">Saved to My notes</p>
            </div>
          )}
          {(res || solution) && <Button className="w-full" size="lg" onClick={next}>Next question <ArrowRight className="h-4 w-4" /></Button>}
        </div>
      )}
    </div>
  );
}
