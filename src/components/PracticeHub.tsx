"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { ChevronRight, Trophy, BookOpen } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { TopicBadge } from "@/lib/icons";
import { Coin } from "./Coin";
import { FULL } from "@/lib/coins";

type Chain = { id: string; title: string; subject: string; chapter_title: string; viva_bank_questions: { ord: number; text: string; key_points: string[] | null }[] };
type Done = { chain: string; ord: number; coins: number; revealed: boolean; score: number | null };
type P = { coins: number; done: Done[]; board: { name: string; me: boolean; coins: number }[] };

/** Practice home: subject switch, class board, what to do next, sets with progress, and notes unlocked so far. */
export function PracticeHub({ token, grade }: { token: string; grade: number }) {
  const [chains, setChains] = useState<Chain[]>([]);
  const [p, setP] = useState<P | null>(null);
  const [subject, setSubject] = useState<string>("");
  const [view, setView] = useState<"sets" | "notes">("sets");
  const [board, setBoard] = useState(false);
  useEffect(() => {
    const sb = supabase();
    Promise.all([
      sb.from("viva_bank_chains").select("id, title, subject, chapter_title, viva_bank_questions(ord, text, key_points)").eq("grade", grade).order("chapter_title"),
      sb.rpc("student_practice", { p_token: token }),
    ]).then(([{ data: c }, { data: pr }]) => {
      const list = (c as Chain[]) || []; setChains(list); setP(pr as P);
      setSubject((s) => s || list.find((x) => x.subject === "Science")?.subject || list[0]?.subject || "");
    });
  }, [token, grade]);

  const doneMap = useMemo(() => { const m: Record<string, Done> = {}; for (const d of p?.done || []) m[`${d.chain}#${d.ord}`] = d; return m; }, [p]);
  const subjects = [...new Set(chains.map((c) => c.subject))];
  const mine = chains.filter((c) => c.subject === subject);
  const stat = (c: Chain) => { const qs = c.viva_bank_questions; const d = qs.map((q) => doneMap[`${c.id}#${q.ord}`]).filter(Boolean) as Done[];
    return { total: qs.length, done: d.length, coins: d.reduce((n, x) => n + x.coins, 0), left: (qs.length - d.length) * FULL }; };
  const subj = mine.reduce((a, c) => { const s = stat(c); return { total: a.total + s.total, done: a.done + s.done, coins: a.coins + s.coins }; }, { total: 0, done: 0, coins: 0 });
  const next = mine.find((c) => { const s = stat(c); return s.done > 0 && s.done < s.total; }) || mine.find((c) => stat(c).done === 0);
  const rank = (p?.board || []).findIndex((b) => b.me);
  const ahead = rank > 0 ? p!.board[rank - 1] : null;
  const me = rank >= 0 ? p!.board[rank] : null;

  if (!p) return <div className="h-40 animate-pulse rounded-[16px] bg-white" />;
  return (
    <div className="space-y-3">
      {/* wallet + where I stand this week */}
      <button onClick={() => setBoard(!board)} className="w-full rounded-[16px] bg-gradient-to-br from-[#ffe58f] to-[#ffd43b] p-4 text-left" data-testid="coin-total">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-2xl font-extrabold text-[#6b4500]"><Coin size={28} /> {p.coins}</span>
          {me && <span className="flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-sm font-extrabold text-[#6b4500]"><Trophy className="h-4 w-4" /> #{rank + 1} this week</span>}
        </div>
        <p className="mt-1 text-sm font-bold text-[#6b4500]">{ahead ? `${ahead.coins - me!.coins + 1} coins to pass ${ahead.name}` : me ? "You're top of your class this week! 🏆" : "Earn coins by answering out loud"}</p>
        {board && <ol className="mt-3 space-y-1 rounded-[12px] bg-white/70 p-2">{p.board.slice(0, 8).map((b, k) => (
          <li key={k} className={clsx("flex items-center gap-2 rounded-[8px] px-2 py-1 text-sm", b.me && "bg-white font-extrabold")}><span className="w-5 text-mute">{k + 1}</span><span className="flex-1">{b.me ? "You" : b.name}</span><span className="flex items-center gap-1 font-bold">{b.coins}<Coin size={14} /></span></li>))}</ol>}
        {!board && <p className="mt-1 text-xs font-bold text-[#6b4500]/70">Tap for the class board</p>}
      </button>

      {/* subject switch */}
      <div className="flex gap-1.5 overflow-x-auto">{subjects.map((s) => <button key={s} onClick={() => setSubject(s)} className={clsx("h-10 shrink-0 rounded-full px-4 text-sm font-bold", subject === s ? "bg-ink text-white" : "border border-line bg-white text-mute")}>{s}</button>)}</div>

      {/* subject breakup */}
      <div className="grid grid-cols-3 gap-2 text-center">
        {[[`${subj.done}/${subj.total}`, "questions done"], [String(subj.coins), "coins earned"], [String((subj.total - subj.done) * FULL), "coins to win"]].map(([v, l]) => (
          <div key={l} className="rounded-[12px] border border-line bg-white p-2"><p className="text-lg font-extrabold">{v}</p><p className="text-[11px] font-bold text-mute">{l}</p></div>))}
      </div>

      {next && (
        <Link href={`/s/practice/${next.id}`} className="block rounded-[16px] bg-brand-500 p-4 text-white shadow-[0_4px_0_0_var(--color-brand-700)]" data-testid="practice-next">
          <p className="text-xs font-extrabold uppercase text-white/80">Do next</p>
          <p className="mt-0.5 text-lg font-extrabold leading-tight">{next.title}</p>
          <p className="flex items-center gap-1 text-sm text-white/90">{next.chapter_title} · up to {stat(next).left} <Coin size={14} /></p>
        </Link>
      )}

      <div className="grid grid-cols-2 rounded-[12px] border border-line bg-white p-1 text-sm font-bold">
        {(["sets", "notes"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={clsx("h-9 rounded-[9px]", view === v ? "bg-ink text-white" : "text-mute")}>{v === "sets" ? "Chapters" : "My notes"}</button>)}
      </div>

      {view === "sets" ? mine.map((c) => { const s = stat(c); return (
        <Link key={c.id} href={`/s/practice/${c.id}`} className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-3">
          <TopicBadge title={c.chapter_title} subject={c.subject} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{c.title}</p>
            <p className="truncate text-xs text-mute">{c.chapter_title}</p>
            <div className="mt-1.5 flex gap-1">{c.viva_bank_questions.sort((a, b) => a.ord - b.ord).map((q) => { const d = doneMap[`${c.id}#${q.ord}`]; return <span key={q.ord} className={clsx("h-1.5 w-6 rounded-full", d ? (d.revealed ? "bg-[#c9ccd6]" : "bg-[#14a06b]") : "bg-brand-100")} />; })}</div>
          </div>
          {s.done === s.total ? <span className="rounded-full bg-[#e7f7ef] px-2 py-0.5 text-xs font-extrabold text-[#14a06b]">Done · {s.coins}<Coin size={12} /></span>
            : <span className="flex items-center gap-0.5 text-xs font-extrabold text-[#8a5a00]">{s.coins > 0 && `${s.coins}/`}{s.coins + s.left}<Coin size={14} /><ChevronRight className="h-4 w-4 text-mute" /></span>}
        </Link>); })
      : (() => {
        const notes = mine.flatMap((c) => c.viva_bank_questions.filter((q) => doneMap[`${c.id}#${q.ord}`]).map((q) => ({ c, q })));
        if (!notes.length) return <p className="rounded-[14px] border border-dashed border-line bg-white p-4 text-sm text-mute"><BookOpen className="mr-1 inline h-4 w-4" /> Answer a question or open its solution, and its notes land here to revise.</p>;
        return notes.map(({ c, q }) => (
          <details key={c.id + q.ord} className="rounded-[14px] border border-line bg-white p-3">
            <summary className="cursor-pointer text-sm font-bold">{q.text}</summary>
            <p className="mt-1 text-[11px] font-bold text-mute">{c.chapter_title}</p>
            <ul className="mt-2 space-y-1 text-sm">{(q.key_points || []).map((k) => <li key={k}>✓ {k}</li>)}</ul>
          </details>));
      })()}
    </div>
  );
}
