"use client";
import { supabase } from "./supabase";
import { loadSubjectHealth, SubjectHealth } from "./health";
import { loadGrowth, StudentGrowth } from "./growth";
import { reviewTier } from "./analytics";

export type LiveViva = {
  id: string; title: string; status: string; due_at: string | null; share_code: string | null; chapter_id: number | null; created_at: string;
  roster: string[]; submitted: string[]; inProgress: string[]; toReview: number; needsYou: number; closed: boolean;
};
export type SectionData = {
  cls: { id: string; grade: number; section: string; subject: string | null; color: string };
  subject: string; subjects: string[]; health: SubjectHealth; growth: Record<string, StudentGrowth>; vivas: LiveViva[];
};

type A = { id: string; title: string; status: string; due_at: string | null; share_code: string | null; chapter_id: number | null; subject: string | null; created_at: string;
  assessment_students: { student_id: string }[];
  attempts: { id: string; student_id: string; status: string; reviewed_at: string | null; answers: { status: string; flags: string[] }[]; attempt_summaries: { dimension_avgs: Record<string, number> | null } | null }[] };

export async function loadSection(classId: string, wanted?: string | null): Promise<SectionData | null> {
  const sb = supabase();
  const { data: cls } = await sb.from("classes").select("id, grade, section, subject, color, students(id, active)").eq("id", classId).maybeSingle();
  if (!cls) return null;
  const studentIds = ((cls.students as { id: string; active: boolean }[]) || []).filter((s) => s.active).map((s) => s.id);
  const { data: ac } = await sb.from("assessment_classes")
    .select("assessments(id, title, status, due_at, share_code, chapter_id, subject, created_at, assessment_students(student_id), attempts(id, student_id, status, reviewed_at, answers(status, flags), attempt_summaries(dimension_avgs)))")
    .eq("class_id", classId);
  const all = ((ac as unknown as { assessments: A | null }[]) || []).map((x) => x.assessments).filter((a): a is A => !!a && a.status !== "draft");
  const subjects = [...new Set([cls.subject, ...all.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((a) => a.subject)].filter((s): s is string => !!s))];
  const subject = wanted && wanted !== "" ? wanted : subjects[0] || "Science";
  const [health, growth] = await Promise.all([loadSubjectHealth(classId, subject), loadGrowth(classId, studentIds)]);
  const now = Date.now();
  const vivas: LiveViva[] = all.filter((a) => a.subject === subject).map((a) => {
    const roster = a.assessment_students.length ? a.assessment_students.map((x) => x.student_id).filter((s) => studentIds.includes(s)) : studentIds;
    const sub = a.attempts.filter((t) => t.status === "submitted");
    const tiers = sub.filter((t) => !t.reviewed_at).map((t) => reviewTier({ id: t.id, answerStatuses: t.answers.map((x) => x.status), flags: t.answers.flatMap((x) => x.flags), dims: t.attempt_summaries?.dimension_avgs }));
    return {
      id: a.id, title: a.title, status: a.status, due_at: a.due_at, share_code: a.share_code, chapter_id: a.chapter_id, created_at: a.created_at, roster,
      submitted: sub.map((t) => t.student_id), inProgress: a.attempts.filter((t) => t.status === "in_progress").map((t) => t.student_id),
      toReview: tiers.filter((x) => x === "needs_you" || x === "spot_check").length, needsYou: tiers.filter((x) => x === "needs_you").length,
      closed: a.status === "closed" || (!!a.due_at && new Date(a.due_at).getTime() < now),
    };
  }).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return { cls: { id: cls.id, grade: cls.grade, section: cls.section, subject: cls.subject, color: cls.color }, subject, subjects, health: health!, growth, vivas };
}
