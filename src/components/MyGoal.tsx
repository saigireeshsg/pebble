"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Goal, GoalChart, Pt, STATUS, standing } from "@/lib/goals";

type P = { goals: Goal[]; tests: (Pt & { subject: string; dims?: Record<string, number> | null })[]; practice: (Pt & { subject: string | null; dims: Record<string, number> | null })[] };
const SKILL: Record<string, string> = { clarity: "Structure", reasoning: "Reasoning", knowledge: "Right ideas", fluency: "Flow" };
const KID = { reached: "You reached your goal! 🎉", on_track: "You're on track. Keep going!", behind: "A little behind. 2 practices this week will help!" };

/** The student's own goal: baseline → now → goal, practice this week, and which skills are growing. */
export function MyGoal({ token, onPractice }: { token: string; onPractice?: () => void }) {
  const [p, setP] = useState<P | null>(null);
  const [now] = useState(() => Date.now());
  useEffect(() => { supabase().rpc("student_progress", { p_token: token }).then(({ data }) => setP(data)); }, [token]);
  if (!p) return null;
  if (!p.goals.length) return <NextStep p={p} go={onPractice} />;
  const subj = p.tests.at(-1)?.subject || p.goals[0].subject;
  const g = p.goals.find((x) => x.subject === subj) || p.goals[0];
  const tests = p.tests.filter((x) => x.subject === g.subject);
  const prac = p.practice.filter((x) => !x.subject || x.subject === g.subject);
  const st = standing(g, tests.length ? tests : prac);
  const week = prac.filter((x) => new Date(x.date).getTime() > now - 7 * 864e5).length;
  const avg = (rows: typeof prac, k: string) => { const v = rows.map((r) => r.dims?.[k]).filter((n): n is number => typeof n === "number"); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const early = prac.slice(0, 3), late = prac.slice(-3);
  const skills = prac.length >= 4 ? Object.keys(SKILL).map((k) => ({ k, a: avg(early, k), b: avg(late, k) })).filter((x) => x.a != null && x.b != null) : [];
  const pebbles = tests.length + prac.length;
  const pct = (v: number) => `${Math.max(0, Math.min(100, v))}%`;
  return (
    <><NextStep p={p} go={onPractice} /><section className="mt-3 rounded-[18px] border border-line bg-white p-4" data-testid="my-goal">
      <div className="flex items-center justify-between"><p className="font-extrabold">My goal · {g.subject}</p>{st && <span className="rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ color: STATUS[st.status].color, background: STATUS[st.status].bg }}>{STATUS[st.status].label}</span>}</div>
      {st ? (<>
        <div className="relative mt-5 h-3 rounded-full bg-[#eef0f4]">
          <span className="absolute inset-y-0 left-0 rounded-full bg-brand-500" style={{ width: pct(st.now) }} />
          <span className="absolute -top-1 h-5 w-0.5 bg-ink/40" style={{ left: pct(st?.goal.target_mid ?? g.target_mid) }} title="Midline" />
          <span className="absolute -top-1.5 h-6 w-1 rounded bg-[#14a06b]" style={{ left: pct(st?.target ?? g.target_end) }} title="Goal" />
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] font-bold text-mute"><span>Started {st.baseline}</span><span>Now <b className="text-ink">{st.now}</b></span><span>My goal {st.target}</span></div>
        <p className="mt-2 text-sm font-bold">{KID[st.status]}</p>
      </>) : <p className="mt-2 text-sm text-mute">Finish your first test or practice to see your start line.</p>}
      <div className="mt-4 flex items-center gap-2">
        <span className="text-xs font-bold text-mute">Practice this week</span>
        <span className="flex gap-1">{Array.from({ length: g.weekly_practice }, (_, i) => <span key={i} className="h-3.5 w-3.5 rounded-full" style={{ background: i < week ? "#f2a33a" : "#eef0f4" }} />)}</span>
        <span className="ml-auto text-xs font-extrabold">{week}/{g.weekly_practice}</span>
      </div>
      {skills.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{skills.map((x) => { const up = x.b! - x.a! >= 0.3; return <span key={x.k} className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ color: up ? "#14a06b" : "#5b6b86", background: up ? "#e7f7ef" : "#eef1f6" }}>{SKILL[x.k]} {up ? "↑" : "·"} {x.a!.toFixed(1)}→{x.b!.toFixed(1)}</span>; })}</div>}
      {(tests.length > 0 || prac.length > 0) && <div className="mt-3"><GoalChart g={st?.goal ?? g} pts={tests} pts2={prac} label="Tests" label2="Practice" height={150} /></div>}
      <div className="mt-3 flex items-center gap-1.5 border-t border-line pt-3"><span className="text-xs font-bold text-mute">My pebbles</span>
        <span className="flex flex-wrap gap-0.5">{Array.from({ length: Math.min(pebbles, 20) }, (_, i) => <span key={i} className="h-3 w-4 rounded-[50%]" style={{ background: ["#7c5cff", "#b9a6ff", "#f2a33a", "#14a06b"][i % 4] }} />)}</span><span className="ml-auto text-xs font-extrabold">{pebbles}</span></div>
    </section></>
  );
}

const TIPS: Record<string, [string, string]> = {
  clarity: ["Structure", "Answer in 3 steps: your point → because → an example."],
  reasoning: ["Reasoning", "Add “because” and one real-life example to every answer."],
  knowledge: ["Right ideas", "Say the key words of the chapter out loud once, then try a practice."],
  fluency: ["Flow", "Say it once in your head first. Short pauses are fine."],
  confidence: ["Confidence", "Speak for at least 40 seconds. Keep going after a mistake."],
  communication: ["Clear words", "Explain it like you are teaching a younger friend."],
  comprehension: ["Answering the question", "Listen for the question word: what, why or how, and answer that."],
};
/** One thing to do next: the student's weakest skill across recent tests and practice, with a concrete tip. */
function NextStep({ p, go }: { p: P; go?: () => void }) {
  const rows = [...p.tests.map((t) => t.dims), ...p.practice.map((x) => x.dims)].filter(Boolean).slice(-6) as Record<string, number>[];
  if (!rows.length) return (
    <section className="mt-5 rounded-[18px] p-4" style={{ background: "#f2efff" }}>
      <p className="text-sm font-extrabold text-brand-700">Start here</p><p className="mt-1 text-sm">Do one practice. Speak for about 40 seconds and give one example.</p>
    </section>);
  const avg: Record<string, number> = {};
  for (const k of Object.keys(TIPS)) { const v = rows.map((r) => r[k]).filter((n) => typeof n === "number"); if (v.length) avg[k] = v.reduce((a, b) => a + b, 0) / v.length; }
  const [weak] = Object.entries(avg).sort((a, b) => a[1] - b[1]);
  const [strong] = Object.entries(avg).sort((a, b) => b[1] - a[1]);
  if (!weak) return null;
  return (
    <section className="mt-5 rounded-[18px] p-4" style={{ background: "#f2efff" }} data-testid="next-step">
      <p className="text-xs font-extrabold uppercase text-brand-700">To get better</p>
      <p className="mt-1 font-extrabold">Work on {TIPS[weak[0]][0].toLowerCase()}</p>
      <p className="mt-1 text-sm">{TIPS[weak[0]][1]}</p>
      <div className="mt-3 flex items-center gap-2">
        {strong && strong[0] !== weak[0] && <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#14a06b]">Your strength: {TIPS[strong[0]][0]}</span>}
        <button onClick={go} className="ml-auto rounded-[10px] bg-brand-500 px-3 py-2 text-sm font-bold text-white">Practice now</button>
      </div>
    </section>
  );
}
