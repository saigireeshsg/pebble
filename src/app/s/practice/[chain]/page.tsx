"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Mic, Square, RotateCcw, ArrowRight, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getStudent } from "@/lib/student";
import { useRecorder, Waveform } from "@/components/useRecorder";
import { HealthRing } from "@/components/HealthRing";
import { Tag } from "@/components/Overview";
import { Button } from "@/components/ui";

type Q = { ord: number; text: string; key_points: string[] | null; time_limit_sec: number };
type R = { transcript: string; score: number; good: string[]; improve: string[] };

export default function Practice() {
  const { chain } = useParams<{ chain: string }>();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [qs, setQs] = useState<Q[]>([]);
  const [i, setI] = useState(0);
  const [res, setRes] = useState<R | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const q = qs[i];
  const rec = useRecorder({ limitSec: q?.time_limit_sec || 90 });
  useEffect(() => {
    const sb = supabase();
    sb.from("viva_bank_chains").select("title, subject").eq("id", chain).maybeSingle().then(({ data }) => { setTitle(data?.title || "Practice"); setSubject(data?.subject || ""); });
    sb.from("viva_bank_questions").select("ord, text, key_points, time_limit_sec").eq("chain_id", chain).order("ord").then(({ data }) => setQs((data as Q[]) || []));
  }, [chain]);

  async function check() {
    if (!rec.blob || !q) return;
    setBusy(true); setErr(null);
    const f = new FormData();
    f.append("token", getStudent()?.token || ""); f.append("question", q.text); f.append("points", (q.key_points || []).join("; ")); f.append("audio", rec.blob, "answer.webm"); f.append("chain", chain); f.append("subject", subject);
    const r = await fetch("/api/practice", { method: "POST", body: f }); const d = await r.json().catch(() => ({}));
    setBusy(false); if (!r.ok) { setErr("Couldn't check that. Try again."); return; } setRes(d);
  }
  const next = () => { rec.reset(); setRes(null); setI(i + 1); };

  return (
    <div className="mx-auto min-h-screen max-w-md px-5 py-6">
      <Link href="/s" className="text-sm font-extrabold text-brand-600">← Back</Link>
      <p className="mt-2 text-lg font-extrabold">{title}</p>
      <p className="text-xs font-bold text-mute">Practice · counts toward your goal · question {Math.min(i + 1, qs.length)} of {qs.length}</p>
      {!q ? (qs.length ? <div className="mt-16 text-center"><p className="text-2xl font-extrabold">Practice done 🎉</p><Link href="/s"><Button className="mt-4">Back</Button></Link></div> : <Loader2 className="mx-auto mt-16 h-6 w-6 animate-spin" />) : (
        <div className="mt-4 space-y-4">
          <div className="rounded-[18px] bg-white p-5"><p className="text-xl font-extrabold leading-snug">{q.text}</p></div>
          {!res && (
            <div className="flex flex-col items-center gap-3 pt-4">
              {rec.state === "recording" && <div className="w-full rounded-[14px] bg-white px-3 py-2"><Waveform wave={rec.wave} height={40} /></div>}
              {rec.state === "recording" ? <button onClick={() => rec.stop()} aria-label="Stop" className="grid h-20 w-20 place-items-center rounded-full bg-[#e0484f] text-white"><Square className="h-8 w-8" fill="currentColor" /></button>
                : rec.blob ? (<>
                  {rec.url && <audio controls src={rec.url} className="w-full" />}
                  <div className="grid w-full grid-cols-2 gap-2"><Button variant="secondary" onClick={() => rec.start()}><RotateCcw className="h-4 w-4" /> Again</Button><Button loading={busy} onClick={check}>Check my answer</Button></div>
                </>) : <button onClick={() => rec.start()} aria-label="Record" className="grid h-20 w-20 place-items-center rounded-full bg-brand-500 text-white"><Mic className="h-9 w-9" /></button>}
              <p className="text-xs font-bold text-mute">{rec.state === "recording" ? `${Math.floor(rec.elapsed)}s · tap to stop` : rec.blob ? "" : "Tap and speak your answer"}</p>
              {err && <p className="text-sm font-bold text-[#e0484f]">{err}</p>}
            </div>
          )}
          {res && (
            <div className="space-y-3 rounded-[18px] bg-white p-5">
              <div className="flex items-center gap-4"><HealthRing value={res.score} size={70} stroke={8} /><p className="text-lg font-extrabold">{res.score >= 75 ? "Great answer!" : res.score >= 50 ? "Good, almost there" : "Keep going"}</p></div>
              <p className="rounded-[12px] bg-canvas px-3 py-2 text-sm">“{res.transcript}”</p>
              <div className="flex flex-wrap gap-1.5">{res.good.map((g) => <Tag key={g} tone="green">✓ {g}</Tag>)}{res.improve.map((g) => <Tag key={g} tone="amber">+ {g}</Tag>)}</div>
              <div className="grid grid-cols-2 gap-2 pt-1"><Button variant="secondary" onClick={() => { rec.reset(); setRes(null); }}><RotateCcw className="h-4 w-4" /> Try again</Button><Button onClick={next}>Next <ArrowRight className="h-4 w-4" /></Button></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
