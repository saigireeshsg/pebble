"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getStudent } from "@/lib/student";
import { HealthRing } from "@/components/HealthRing";
import { Tag } from "@/components/Overview";
import { DIMENSIONS } from "@/lib/constants";

type R = { released: boolean; title?: string; overall?: number | null; dims?: Record<string, number> | null; next_step?: string | null;
  answers?: { ord: number; text: string; scores: { dimension: string; score: number }[] | null; covered: string[] | null; missed: string[] | null }[] };
const ASPECT: Record<string, string> = { knowledge: "Accuracy", reasoning: "Reasoning", comprehension: "On the question", clarity: "Structure", communication: "Clear words", fluency: "Flow", confidence: "Confidence" };

export default function Result() {
  const { id } = useParams<{ id: string }>();
  const [r, setR] = useState<R | null>(null);
  useEffect(() => { supabase().rpc("student_result", { p_token: getStudent()?.token, p_assessment_id: id }).then(({ data }) => setR(data || { released: false })); }, [id]);
  return (
    <div className="mx-auto min-h-screen max-w-md space-y-4 px-5 py-6">
      <Link href="/s" className="text-sm font-extrabold text-brand-600">← Back</Link>
      {!r ? null : !r.released ? <p className="rounded-[14px] bg-white p-5 text-center text-sm text-mute">Your teacher hasn&apos;t shared results yet.</p> : (<>
        <div className="flex items-center gap-4 rounded-[14px] bg-white p-4"><HealthRing value={r.overall ?? null} size={76} stroke={8} /><div><p className="text-lg font-extrabold">{r.title}</p></div></div>
        <div className="space-y-1.5 rounded-[14px] bg-white p-4">
          {DIMENSIONS.map((d) => { const v = r.dims?.[d.id]; return (
            <div key={d.id} className="grid grid-cols-[110px_1fr] items-center gap-2"><span className="text-xs font-bold">{ASPECT[d.id]}</span>
              <span className="flex gap-1">{[1, 2, 3, 4].map((n) => <span key={n} className="h-2.5 flex-1 rounded-full" style={{ background: v != null && n <= Math.round(v) ? "#7c5cff" : "#eef0f4" }} />)}</span></div>); })}
        </div>
        {(r.answers || []).map((a) => { const sc = a.scores?.length ? Math.round((a.scores.reduce((n, x) => n + x.score, 0) / a.scores.length) * 25) : null; return (
          <div key={a.ord} className="rounded-[14px] bg-white p-4">
            <div className="flex items-start gap-2"><span className="text-xs font-extrabold text-brand-600">Q{a.ord}</span><p className="flex-1 text-sm font-bold">{a.text}</p><span className="text-sm font-extrabold">{sc ?? "–"}</span></div>
            <div className="mt-2 flex flex-wrap gap-1.5">{(a.covered || []).map((k) => <Tag key={k} tone="green">✓ {k}</Tag>)}{(a.missed || []).map((k) => <Tag key={k} tone="amber">+ {k}</Tag>)}</div>
          </div>); })}
      </>)}
    </div>
  );
}
