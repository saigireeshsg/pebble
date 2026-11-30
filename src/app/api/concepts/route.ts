import { teacherFromRequest, json } from "@/lib/server";
import { ensureConcepts, mapAttemptConcepts } from "@/lib/concepts";

export const maxDuration = 300;

/** Make sure a chapter has concepts, and tag any of this class's scored answers that have no concept evidence yet. */
export async function POST(req: Request) {
  const t = await teacherFromRequest(req);
  if (!t) return json({ error: "unauthorized" }, 401);
  const { chapter_id, class_id } = await req.json();
  const { data: ch } = await t.client.from("ncert_chapters").select("id, title, grade, subject, key_terms").eq("id", chapter_id).maybeSingle();
  if (!ch) return json({ error: "not_found" }, 404);
  const { count } = await t.client.from("chapter_concepts").select("id", { count: "exact", head: true }).eq("chapter_id", chapter_id);
  try {
    if (!count) {
      const { data: ex } = await t.client.from("viva_bank_chains").select("viva_bank_questions(text)").eq("chapter_id", chapter_id);
      const examples = (ex || []).flatMap((c) => (c.viva_bank_questions as { text: string }[]).map((q) => q.text));
      await ensureConcepts({ id: ch.id, title: ch.title, grade: ch.grade, subject: ch.subject, key_terms: ch.key_terms || [], examples });
    }
    let mapped = 0;
    if (class_id) {
      const { data: atts } = await t.client.from("attempts")
        .select("id, assessments!inner(chapter_id), students!inner(class_id), answers(id, transcript, concept_evidence(concept_id))")
        .eq("status", "submitted").eq("assessments.chapter_id", chapter_id).eq("students.class_id", class_id);
      type A = { id: string; answers: { transcript: string | null; concept_evidence: unknown[] }[] };
      const todo = ((atts as unknown as A[]) || []).filter((a) => !a.answers.some((x) => x.concept_evidence.length) && a.answers.some((x) => x.transcript));
      const res = await Promise.allSettled(todo.map((a) => mapAttemptConcepts(a.id)));
      res.forEach((r, i) => { if (r.status === "fulfilled") mapped++; else console.error("concept mapping failed", todo[i].id, r.reason); });
      return json({ ok: true, mapped, failed: todo.length - mapped });
    }
    return json({ ok: true, mapped });
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
}
