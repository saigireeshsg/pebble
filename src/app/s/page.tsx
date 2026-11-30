"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { ChevronRight, LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { getStudent, setStudent, StudentSession } from "@/lib/student";
import { StudentLogin } from "@/components/StudentLogin";
import { Logo } from "@/components/Logo";
import { Avatar } from "@/components/ui";
import { Tag } from "@/components/Overview";
import { TopicBadge } from "@/lib/icons";
import { fmtDate } from "@/lib/constants";
import { MyGoal } from "@/components/MyGoal";
import { Coin } from "@/components/Coin";

type Task = { assessment_id: string; code: string; title: string; subject: string; due_at: string | null; questions: number; state: string; released: boolean };
type Chain = { id: string; title: string; subject: string; chapter_title: string };

export default function StudentHome() {
  const [s, setS] = useState<StudentSession | null | undefined>(undefined);
  const [home, setHome] = useState<{ student: { name: string; class_label: string }; tasks: Task[] } | null>(null);
  const [chains, setChains] = useState<Chain[]>([]);
  const [earned, setEarned] = useState<{ total: number; by: Record<string, number> }>({ total: 0, by: {} });
  const [tab, setTab] = useState<"assigned" | "practice">("assigned");
  const [all, setAll] = useState(false);
  const load = useCallback(async () => {
    const cur = getStudent(); setS(cur); if (!cur) return;
    const sb = supabase();
    const { data, error } = await sb.rpc("student_home", { p_token: cur.token });
    if (error) { setStudent(null); setS(null); return; }
    setHome(data);
    const grade = parseInt(data.student.class_label, 10);
    const { data: c } = await sb.from("viva_bank_chains").select("id, title, subject, chapter_title").eq("grade", grade).order("subject");
    setChains((c as Chain[]) || []);
    const { data: pr } = await sb.rpc("student_progress", { p_token: cur.token });
    const by: Record<string, number> = {};
    for (const x of (pr?.practice || []) as { chain: string | null; coins: number }[]) if (x.chain) by[x.chain] = (by[x.chain] || 0) + (x.coins || 0);
    setEarned({ total: Number(pr?.coins || 0), by });
  }, []);
  useEffect(() => { load(); }, [load]);

  if (s === undefined) return null;
  if (!s) return <div className="min-h-screen px-5 py-6"><div className="mb-8 flex justify-center"><Logo small /></div><StudentLogin onDone={load} /></div>;
  const open = (t: Task) => t.state === "not_started" || t.state === "in_progress";
  // due work first, then the newest results
  const tasks = [...(home?.tasks || [])].reverse().sort((a, b) => Number(open(b)) - Number(open(a)));
  return (
    <div className="mx-auto min-h-screen max-w-md px-5 py-6">
      <div className="flex items-center justify-between"><Logo small /><button onClick={() => { setStudent(null); setS(null); setHome(null); }} className="flex items-center gap-1 text-sm font-bold text-mute"><LogOut className="h-4 w-4" /> Switch</button></div>
      <div className="mt-5 flex items-center gap-3"><Avatar name={s.name} size={52} /><div><p className="text-xl font-extrabold">Hi {s.name.split(" ")[0]}</p><p className="text-sm font-bold text-mute">Class {home?.student.class_label}</p></div></div>
      {/* the one thing to do now */}
      {tasks.filter(open).slice(0, 1).map((t) => (
        <Link key={t.assessment_id} href={`/s/viva/${t.code}`} className="mt-5 block rounded-[18px] bg-brand-500 p-4 text-white shadow-[0_4px_0_0_var(--color-brand-700)] active:translate-y-0.5" data-testid="due-card">
          <p className="text-xs font-extrabold uppercase tracking-wide text-white/80">Do this now · due {fmtDate(t.due_at)}</p>
          <p className="mt-1 text-xl font-extrabold leading-tight">{t.title}</p>
          <p className="mt-1 text-sm text-white/85">{t.questions} questions · answer by speaking</p>
          <span className="mt-3 flex h-12 items-center justify-center rounded-[12px] bg-white text-base font-extrabold text-brand-700">{t.state === "in_progress" ? "Continue" : "Start"}</span>
        </Link>
      ))}
      <MyGoal token={s.token} onPractice={() => setTab("practice")} />
      <div className="mt-5 grid grid-cols-2 rounded-[12px] border border-line bg-white p-1">
        {(["assigned", "practice"] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={clsx("h-11 rounded-[9px] text-sm font-bold", tab === t ? "bg-ink text-white" : "text-mute")}>{t === "assigned" ? "My tests" : "Practice"}</button>)}
      </div>
      <div className="mt-4 space-y-2">
        {tab === "assigned" && (!home ? <div className="h-20 animate-pulse rounded-[14px] bg-white" /> : tasks.length === 0 ? <p className="rounded-[14px] bg-white p-5 text-center text-sm text-mute">Nothing assigned yet.</p> : (all ? tasks : tasks.slice(0, 4)).map((t) => {
          const open = t.state === "not_started" || t.state === "in_progress";
          const href = open ? `/s/viva/${t.code}` : t.released ? `/s/result/${t.assessment_id}` : null;
          const body = (
            <div className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-3.5">
              <TopicBadge title={t.title} subject={t.subject} size={42} />
              <div className="min-w-0 flex-1"><p className="truncate font-bold">{t.title}</p>
                <div className="mt-1">{open ? <Tag tone="amber">Due {fmtDate(t.due_at)}</Tag> : t.released ? <Tag tone="green">Results ready</Tag> : t.state === "submitted" ? <Tag tone="brand">Submitted</Tag> : t.state === "upcoming" ? <Tag>Opens soon</Tag> : <Tag>Closed</Tag>}</div></div>
              {href && <ChevronRight className="h-5 w-5 text-mute" />}
            </div>);
          return href ? <Link key={t.assessment_id} href={href}>{body}</Link> : <div key={t.assessment_id}>{body}</div>;
        }))}
        {tab === "assigned" && !all && tasks.length > 4 && <button onClick={() => setAll(true)} className="h-11 w-full rounded-[12px] border border-line bg-white text-sm font-bold text-brand-600">Show all {tasks.length} tests</button>}
        {tab === "practice" && <div className="flex items-center justify-between rounded-[14px] bg-[#fff4cc] px-4 py-3" data-testid="coin-total"><span className="text-sm font-bold text-[#8a5a00]">My coins · earn up to 10 per answer</span><span className="flex items-center gap-1.5 text-xl font-extrabold text-[#8a5a00]"><Coin size={22} /> {earned.total}</span></div>}
        {tab === "practice" && (chains.length === 0 ? <p className="rounded-[14px] bg-white p-5 text-center text-sm text-mute">No practice sets yet.</p> : chains.map((c) => (
          <Link key={c.id} href={`/s/practice/${c.id}`} className="flex items-center gap-3 rounded-[14px] border border-line bg-white p-3.5">
            <TopicBadge title={c.chapter_title} subject={c.subject} size={42} />
            <div className="min-w-0 flex-1"><p className="truncate font-bold">{c.title}</p><p className="truncate text-xs font-bold text-mute">{c.subject} · {c.chapter_title}</p></div>
            {earned.by[c.id] != null ? <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#fff4cc] px-2 py-0.5 text-xs font-extrabold text-[#8a5a00]">+{earned.by[c.id]} <Coin size={14} /></span> : <ChevronRight className="h-5 w-5 text-mute" />}
          </Link>)))}
      </div>
    </div>
  );
}
