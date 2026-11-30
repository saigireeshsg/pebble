"use client";
import { supabase } from "./supabase";

/** Every (section, subject) the teacher works with: the class's own subject plus subjects of its vivas. */
export async function listPairs() {
  const { data } = await supabase().from("classes").select("id, grade, section, subject, color, students(count), assessment_classes(assessments(subject, status, created_at))").order("grade").order("section");
  type C = { id: string; grade: number; section: string; subject: string | null; color: string; students: { count: number }[]; assessment_classes: { assessments: { subject: string | null; status: string; created_at: string } | null }[] };
  const out: { classId: string; grade: number; section: string; subject: string; students: number; last: string; n: number }[] = [];
  for (const c of (data as unknown as C[]) || []) {
    const subs = new Set<string>();
    if (c.subject) subs.add(c.subject);
    for (const ac of c.assessment_classes.sort((a, b) => (b.assessments?.created_at || "").localeCompare(a.assessments?.created_at || "")))
      if (ac.assessments?.subject && ac.assessments.status !== "draft") subs.add(ac.assessments.subject);
    if (!subs.size) subs.add("");
    const last = c.assessment_classes.map((x) => x.assessments?.status !== "draft" ? x.assessments?.created_at || "" : "").sort().at(-1) || "";
    const n = c.assessment_classes.filter((x) => x.assessments && x.assessments.status !== "draft").length;
    subs.forEach((s) => out.push({ classId: c.id, grade: c.grade, section: c.section, subject: s, students: c.students[0]?.count || 0, last, n }));
  }
  return out;
}
const KEY = "pebble-section";
/** The section to show: the one the teacher picked last, else the one with the most history. */
export function latestPair<T extends { classId: string; last: string; n?: number }>(p: T[]): T | undefined {
  let picked: string | null = null;
  try { picked = localStorage.getItem(KEY); } catch {}
  return p.find((x) => x.classId === picked) || [...p].sort((a, b) => (b.n ?? 0) - (a.n ?? 0) || b.last.localeCompare(a.last))[0];
}
export function pickSection(classId: string) { try { localStorage.setItem(KEY, classId); } catch {} }
