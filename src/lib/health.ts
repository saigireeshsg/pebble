"use client";
import { supabase, authedFetch } from "./supabase";

export type ConceptStat = {
  id: string; name: string; description: string | null; ord: number;
  assessed: number; secure: number; partial: number; stuck: number; health: number | null;
  byStudent: Record<string, { status: string; note: string | null; at: string }>;
  notes: string[];
};
export type ChapterHealth = {
  id: number; number: number | null; part: number | null; title: string; status: "not_started" | "teaching" | "done";
  concepts: ConceptStat[]; checked: number; health: number | null; understanding: number | null;
  vivas: { id: string; title: string; created_at: string; status: string }[]; history: { label: string; title: string; health: number }[];
};
export type SubjectHealth = { classId: string; grade: number; section: string; subject: string; students: { id: string; name: string }[]; chapters: ChapterHealth[]; health: number | null };

type Ev = { concept_id: string; student_id: string; status: string; note: string | null; created_at: string; answers: { attempts: { assessment_id: string } | null } | null };

function computeConcepts(concepts: { id: string; name: string; description: string | null; ord: number }[], ev: Ev[]): ConceptStat[] {
  return concepts.map((c) => {
    const byStudent: ConceptStat["byStudent"] = {};
    for (const e of ev.filter((x) => x.concept_id === c.id).sort((a, b) => a.created_at.localeCompare(b.created_at))) byStudent[e.student_id] = { status: e.status, note: e.note, at: e.created_at };
    const vals = Object.values(byStudent);
    const secure = vals.filter((v) => v.status === "secure").length, partial = vals.filter((v) => v.status === "partial").length;
    const stuck = vals.length - secure - partial;
    const notes = [...new Set(vals.filter((v) => v.status === "misconception" && v.note).map((v) => v.note!))].slice(0, 3);
    return { ...c, assessed: vals.length, secure, partial, stuck, health: vals.length ? (secure + 0.5 * partial) / vals.length : null, byStudent, notes };
  });
}
function chapterScore(cs: ConceptStat[]) {
  if (!cs.length) return { health: null, understanding: null, checked: 0 };
  const checked = cs.filter((c) => c.health != null);
  return {
    checked: checked.length,
    health: checked.length ? Math.round((checked.reduce((s, c) => s + c.health!, 0) / cs.length) * 100) : null,
    understanding: checked.length ? Math.round((checked.reduce((s, c) => s + c.health!, 0) / checked.length) * 100) : null,
  };
}

export async function loadSubjectHealth(classId: string, subject: string): Promise<SubjectHealth | null> {
  const sb = supabase();
  const { data: cls } = await sb.from("classes").select("id, grade, section, students(id, name, active)").eq("id", classId).maybeSingle();
  if (!cls) return null;
  const students = ((cls.students as { id: string; name: string; active: boolean }[]) || []).filter((s) => s.active).sort((a, b) => a.name.localeCompare(b.name));
  const [{ data: chs }, { data: cc }, { data: viv }] = await Promise.all([
    sb.from("ncert_chapters").select("id, number, part, title").eq("grade", cls.grade).eq("subject", subject).order("part", { nullsFirst: true }).order("number"),
    sb.from("course_chapters").select("chapter_id, status").eq("class_id", classId),
    sb.from("assessment_classes").select("assessments(id, title, created_at, status, chapter_id, subject)").eq("class_id", classId),
  ]);
  const chapters = (chs || []) as { id: number; number: number | null; part: number | null; title: string }[];
  const ids = chapters.map((c) => c.id);
  const [{ data: concepts }, { data: ev }] = await Promise.all([
    sb.from("chapter_concepts").select("id, chapter_id, ord, name, description").in("chapter_id", ids.length ? ids : [-1]).order("ord"),
    students.length ? sb.from("concept_evidence").select("concept_id, student_id, status, note, created_at, answers(attempts(assessment_id))").in("student_id", students.map((s) => s.id)) : Promise.resolve({ data: [] }),
  ]);
  const vivas = ((viv as unknown as { assessments: { id: string; title: string; created_at: string; status: string; chapter_id: number | null; subject: string | null } | null }[]) || [])
    .map((x) => x.assessments).filter((a): a is NonNullable<typeof a> => !!a && a.status !== "draft" && a.subject === subject);
  const status = Object.fromEntries((cc || []).map((x) => [x.chapter_id, x.status]));
  const evidence = (ev as unknown as Ev[]) || [];
  const out: ChapterHealth[] = chapters.map((ch) => {
    const cons = ((concepts || []) as { id: string; chapter_id: number; ord: number; name: string; description: string | null }[]).filter((k) => k.chapter_id === ch.id);
    const conIds = new Set(cons.map((k) => k.id));
    const chEv = evidence.filter((e) => conIds.has(e.concept_id));
    const stats = computeConcepts(cons, chEv);
    const score = chapterScore(stats);
    const chVivas = vivas.filter((v) => v.chapter_id === ch.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
    const history = chVivas.map((v, i) => {
      const upTo = new Set(chVivas.slice(0, i + 1).map((x) => x.id));
      const sc = chapterScore(computeConcepts(cons, chEv.filter((e) => upTo.has(e.answers?.attempts?.assessment_id || ""))));
      return { label: `V${i + 1}`, title: v.title, health: sc.health ?? 0 };
    });
    const st = (status[ch.id] as ChapterHealth["status"]) || (chVivas.length ? "teaching" : "not_started");
    return { ...ch, status: st, concepts: stats, ...score, vivas: chVivas, history };
  });
  const active = out.filter((c) => c.health != null);
  const health = active.length ? Math.round(active.reduce((s, c) => s + (c.health ?? 0), 0) / active.length) : null;
  return { classId, grade: cls.grade, section: cls.section, subject, students, chapters: out, health };
}

export async function setChapterStatus(classId: string, chapterId: number, status: ChapterHealth["status"]) {
  await supabase().from("course_chapters").upsert({ class_id: classId, chapter_id: chapterId, status, updated_at: new Date().toISOString() });
}

export async function syncChapter(classId: string, chapterId: number) {
  const r = await authedFetch("/api/concepts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chapter_id: chapterId, class_id: classId }) });
  return r.ok;
}

/** Create a draft viva that opens the assistant with a ready-made request. */
export async function createCheck(o: { classId: string; grade: number; subject: string; chapterId: number; chapterTitle: string; title: string; topic: string; prompt: string; studentIds?: string[] }) {
  const sb = supabase();
  const { data: me } = await sb.auth.getUser();
  const { data: n, error } = await sb.from("assessments").insert({
    teacher_id: me.user!.id, title: o.title.slice(0, 120), grade: o.grade, subject: o.subject, chapter_id: o.chapterId, topic: o.topic, type: "Explain concept",
    brief: { brief: { grade: o.grade, subject: o.subject, chapter: o.chapterTitle, topic: o.topic, notes: o.studentIds?.length ? [`Only for ${o.studentIds.length} students`] : [] }, messages: [], autoprompt: o.prompt },
  }).select("id").single();
  if (error || !n) throw new Error(error?.message || "create failed");
  await sb.from("assessment_classes").insert({ assessment_id: n.id, class_id: o.classId });
  if (o.studentIds?.length) await sb.from("assessment_students").insert(o.studentIds.map((s) => ({ assessment_id: n.id, student_id: s })));
  return n.id as string;
}

export const healthColor = (h: number | null) =>
  h == null ? { ring: "#e2e8f0", bg: "bg-slate-100", text: "text-slate-400", label: "Not checked" }
  : h >= 0.75 ? { ring: "#10b981", bg: "bg-emerald-100", text: "text-emerald-700", label: "Secure" }
  : h >= 0.45 ? { ring: "#f59e0b", bg: "bg-amber-100", text: "text-amber-700", label: "Getting there" }
  : { ring: "#f43f5e", bg: "bg-rose-100", text: "text-rose-700", label: "Stuck" };
