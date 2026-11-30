"use client";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { ArrowLeft, Flame, Star } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/lib/supabase";
import { loadGrowth, StudentGrowth, EffortRing } from "@/lib/growth";
import { TRENDS, stars } from "@/lib/analytics";
import { DIMENSIONS, fmtDate } from "@/lib/constants";
import { Avatar, Badge, Card, Empty, Spinner } from "@/components/ui";
import { SkillRadar } from "@/components/SkillRadar";
import type { Student } from "@/lib/types";

export default function StudentProfile() {
  const { id, sid } = useParams<{ id: string; sid: string }>();
  const [s, setS] = useState<(Student & { classes: { grade: number; section: string } | null }) | null>(null);
  const [g, setG] = useState<StudentGrowth | null>(null);
  useEffect(() => {
    supabase().from("students").select("*, classes(grade, section)").eq("id", sid).maybeSingle().then(({ data }) => setS(data as never));
    loadGrowth(id, [sid]).then((r) => setG(r[sid]));
  }, [id, sid]);
  if (!s || !g) return <Spinner />;
  const T = TRENDS[g.trend];
  const scored = g.vivas.filter((v) => v.status === "completed" && v.overall != null);
  const first = scored[0], last = scored.at(-1);
  const chart = g.vivas.filter((v) => v.status !== "open").map((v, i) => ({ n: `V${i + 1}`, title: v.title, score: v.overall, missed: v.status === "missed" ? 0 : null }));
  const breakdown = [
    { label: "Assessments completed", v: g.assigned ? g.completed / g.assigned : 0, text: `${g.completed} of ${g.assigned}` },
    { label: "Submitted on time", v: g.completed ? g.onTime / g.completed : 0, text: g.completed ? `${g.onTime} of ${g.completed}` : "–" },
    { label: "Speaking time used", v: g.speakingUse ?? 0, text: g.speakingUse != null ? `${Math.round(g.speakingUse * 100)}%` : "–" },
  ];

  return (
    <div className="space-y-5">
      <Link href={`/classes/${id}`} className="inline-flex items-center gap-1 font-extrabold text-brand-600"><ArrowLeft className="h-4 w-4" /> Class {s.classes?.grade}{s.classes?.section}</Link>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={s.name} size={72} />
        <div className="flex-1">
          <h1 className="text-3xl font-black">{s.name}</h1>
          <p className="font-semibold text-ink/50">Roll {s.roll_no} · {s.language} at home</p>
          <div className="mt-2 flex flex-wrap gap-2"><span className={clsx("rounded-full px-3 py-1 text-sm font-extrabold", T.tone)}>{T.emoji} {T.label}</span>{g.streak >= 2 && <Badge tone="amber"><Flame className="h-3 w-3" /> {g.streak} in a row</Badge>}</div>
          <p className="mt-1 text-sm font-semibold text-ink/50">{T.hint}</p>
        </div>
      </div>

      {g.assigned === 0 ? <Empty emoji="🎙️" title="No assessments yet" text="Effort and growth appear after this student's first assessment closes." /> : (<>
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <Card>
            <p className="font-black">Effort</p>
            <div className="mt-3 flex items-center gap-4"><EffortRing value={g.effort} size={84} /><p className="text-sm font-semibold text-ink/60">Turning up, on time, and using the time to really explain.</p></div>
            <div className="mt-4 space-y-3">{breakdown.map((b) => (
              <div key={b.label}><div className="flex justify-between text-sm font-bold"><span>{b.label}</span><span>{b.text}</span></div>
                <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-brand-50"><div className="h-full rounded-full bg-brand-500" style={{ width: `${b.v * 100}%` }} /></div></div>
            ))}</div>
          </Card>
          <Card>
            <div className="flex items-center justify-between"><p className="font-black">Score over time</p>{g.growth != null && <span className={clsx("font-black", g.growth >= 0 ? "text-emerald-600" : "text-rose-500")}>{g.growth >= 0 ? "+" : ""}{g.growth} since first viva</span>}</div>
            <div className="mt-2 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chart} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke="#f1eefc" vertical={false} />
                  <XAxis dataKey="n" tick={{ fontSize: 12, fontWeight: 700, fill: "#2b2550" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => (v == null ? "missed" : v)} labelFormatter={(_, p) => p?.[0]?.payload?.title || ""} />
                  <Line type="monotone" dataKey="score" stroke="#7650f7" strokeWidth={3} dot={{ r: 5, fill: "#7650f7" }} connectNulls />
                  <Line dataKey="missed" stroke="none" dot={{ r: 5, fill: "#f43f5e" }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs font-bold text-ink/40">Red dots are missed vivas.</p>
          </Card>
        </div>

        {first && last && (
          <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
            <Card><p className="font-black">Skills: first vs latest</p><SkillRadar series={[{ name: "Latest", values: last.dims || {} }, ...(first !== last ? [{ name: "First", values: first.dims || {}, dashed: true }] : [])]} height={260} /></Card>
            <Card>
              <p className="font-black">What changed</p>
              <div className="mt-3 space-y-2">{DIMENSIONS.map((d) => {
                const a = first.dims?.[d.id], b = last.dims?.[d.id]; const delta = a != null && b != null && first !== last ? b - a : null;
                return (
                  <div key={d.id} className="grid grid-cols-[120px_1fr_60px] items-center gap-3">
                    <span className="text-sm font-extrabold">{d.short}</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-brand-50"><div className="h-full rounded-full bg-brand-500" style={{ width: `${((b || 0) / 4) * 100}%` }} /></div>
                    <span className={clsx("text-right text-sm font-black", delta == null ? "text-ink/30" : delta > 0.05 ? "text-emerald-600" : delta < -0.05 ? "text-rose-500" : "text-ink/40")}>{delta == null ? (b?.toFixed(1) ?? "–") : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}`}</span>
                  </div>);
              })}</div>
            </Card>
          </div>
        )}

        <Card className="p-0">
          <p className="px-5 pt-5 font-black">Assessment history</p>
          <div className="mt-2 divide-y divide-brand-50">
            {[...g.vivas].reverse().map((v) => {
              const row = (
                <div className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1"><p className="truncate font-extrabold">{v.title}</p><p className="text-xs font-bold text-ink/50">{fmtDate(v.date)} · {v.answered}/{v.questions} answered{v.speakingUse != null ? ` · used ${Math.round(v.speakingUse * 100)}% of speaking time` : ""}</p></div>
                  {v.status === "missed" ? <Badge tone="rose">Missed</Badge> : v.status === "open" ? <Badge tone="sky">Open</Badge> : (<>
                    {!v.onTime && <Badge tone="amber">Auto-submitted</Badge>}
                    <div className="flex">{[1, 2, 3, 4].map((i) => <Star key={i} className={clsx("h-4 w-4", i <= stars(v.overall) ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-200")} />)}</div>
                    <span className="w-8 text-right font-black">{v.overall ?? "–"}</span></>)}
                </div>);
              return v.attempt_id && v.status === "completed" ? <Link key={v.assessment_id} href={`/assessments/${v.assessment_id}/review/${v.attempt_id}`} className="block hover:bg-brand-50/50">{row}</Link> : <div key={v.assessment_id}>{row}</div>;
            })}
          </div>
        </Card>
      </>)}
    </div>
  );
}
