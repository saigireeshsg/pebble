"use client";
import { supabase } from "./supabase";
import { effortScore, growth, trendOf, Trend } from "./analytics";

export type VivaRow = {
  assessment_id: string; title: string; date: string; status: "completed" | "missed" | "open"; attempt_id?: string;
  overall: number | null; dims: Record<string, number> | null; onTime: boolean; speakingUse: number | null; answered: number; questions: number;
};
export type StudentGrowth = {
  student_id: string; assigned: number; completed: number; onTime: number; speakingUse: number | null;
  effort: number | null; growth: number | null; trend: Trend; scores: number[]; vivas: VivaRow[]; streak: number;
};

type A = { id: string; title: string; status: string; due_at: string | null; created_at: string; questions: { id: string; time_limit_sec: number }[]; assessment_students: { student_id: string }[] };
type T = { id: string; student_id: string; assessment_id: string; status: string; auto_submitted: boolean; started_at: string;
  answers: { duration_sec: number | null; audio_path: string | null; question_id: string }[]; attempt_summaries: { overall_score: number | null; dimension_avgs: Record<string, number> | null } | null };

export async function loadGrowth(classId: string, studentIds: string[]): Promise<Record<string, StudentGrowth>> {
  const sb = supabase();
  const { data: ac } = await sb.from("assessment_classes").select("assessments(id, title, status, due_at, created_at, questions(id, time_limit_sec), assessment_students(student_id))").eq("class_id", classId);
  const assessments = ((ac as unknown as { assessments: A | null }[]) || []).map((x) => x.assessments).filter((x): x is A => !!x && x.status !== "draft");
  const { data: at } = studentIds.length ? await sb.from("attempts")
    .select("id, student_id, assessment_id, status, auto_submitted, started_at, answers(duration_sec, audio_path, question_id), attempt_summaries(overall_score, dimension_avgs)")
    .in("student_id", studentIds) : { data: [] };
  const attempts = (at as unknown as T[]) || [];
  const now = Date.now();
  const out: Record<string, StudentGrowth> = {};
  for (const sid of studentIds) {
    const vivas: VivaRow[] = [];
    for (const a of assessments) {
      if (a.assessment_students.length && !a.assessment_students.some((x) => x.student_id === sid)) continue;
      const t = attempts.find((x) => x.student_id === sid && x.assessment_id === a.id);
      const limits = Object.fromEntries(a.questions.map((q) => [q.id, q.time_limit_sec]));
      const withAudio = t?.answers.filter((x) => x.audio_path) || [];
      const done = t?.status === "submitted" && withAudio.length > 0;
      const closed = a.status === "closed" || (!!a.due_at && new Date(a.due_at).getTime() < now);
      if (!done && !closed) { vivas.push({ assessment_id: a.id, title: a.title, date: a.due_at || a.created_at, status: "open", attempt_id: t?.id, overall: null, dims: null, onTime: false, speakingUse: null, answered: withAudio.length, questions: a.questions.length }); continue; }
      const use = withAudio.length ? withAudio.reduce((s, x) => s + Math.min(1, Number(x.duration_sec || 0) / (limits[x.question_id] || 90)), 0) / withAudio.length : null;
      vivas.push({
        assessment_id: a.id, title: a.title, date: t?.started_at || a.due_at || a.created_at, status: done ? "completed" : "missed", attempt_id: t?.id,
        overall: t?.attempt_summaries?.overall_score ?? null, dims: t?.attempt_summaries?.dimension_avgs ?? null,
        onTime: done && !t!.auto_submitted, speakingUse: use, answered: withAudio.length, questions: a.questions.length,
      });
    }
    vivas.sort((x, y) => new Date(x.date).getTime() - new Date(y.date).getTime());
    const counted = vivas.filter((v) => v.status !== "open");
    const completed = counted.filter((v) => v.status === "completed");
    const uses = completed.map((v) => v.speakingUse).filter((x): x is number => x != null);
    const speakingUse = uses.length ? uses.reduce((s, x) => s + x, 0) / uses.length : null;
    const scores = completed.map((v) => v.overall).filter((x): x is number => x != null);
    const input = { assigned: counted.length, completed: completed.length, onTime: completed.filter((v) => v.onTime).length, speakingUse, scores };
    const eff = effortScore(input);
    const g = growth(scores);
    let streak = 0;
    for (let i = counted.length - 1; i >= 0 && counted[i].status === "completed"; i--) streak++;
    out[sid] = { student_id: sid, ...input, effort: eff, growth: g, trend: trendOf(eff, g, completed.length), vivas, streak };
  }
  return out;
}

export function Sparkline({ values, width = 90, height = 28 }: { values: number[]; width?: number; height?: number }) {
  if (values.length < 2) return <span className="text-xs font-bold text-ink/30">{values.length ? values[0] : "–"}</span>;
  const min = Math.min(...values, 0), max = Math.max(...values, 100);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * (width - 4) + 2},${height - 2 - ((v - min) / (max - min || 1)) * (height - 4)}`);
  const up = values[values.length - 1] >= values[0];
  return (
    <svg width={width} height={height} aria-label={`Scores: ${values.join(", ")}`}>
      <polyline points={pts.join(" ")} fill="none" stroke={up ? "#10b981" : "#f43f5e"} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts.at(-1)!.split(",")[0]} cy={pts.at(-1)!.split(",")[1]} r={3.5} fill={up ? "#10b981" : "#f43f5e"} />
    </svg>
  );
}

export function EffortRing({ value, size = 44 }: { value: number | null; size?: number }) {
  const r = size / 2 - 4, c = 2 * Math.PI * r, v = value ?? 0;
  const color = value == null ? "#e2e8f0" : v >= 70 ? "#10b981" : v >= 50 ? "#f59e0b" : "#f43f5e";
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1eefc" strokeWidth={5} /><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} /></svg>
      <span className="absolute text-xs font-black">{value ?? "–"}</span>
    </div>
  );
}
