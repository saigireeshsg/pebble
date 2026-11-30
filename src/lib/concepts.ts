import { anonClient, SECRET } from "./server";
import { generate, model, S } from "./gemini";

type Concept = { id: string; name: string; description: string | null };

const GEN_SCHEMA = S.obj({ concepts: S.arr(S.obj({ name: S.str, description: S.str }, ["name", "description"])) }, ["concepts"]);

/** Create the chapter's concept list once (6-9 teachable ideas), shared by every teacher. */
export async function ensureConcepts(ch: { id: number; title: string; grade: number; subject: string; key_terms: string[]; examples: string[] }) {
  const db = anonClient();
  const prompt = `NCERT Grade ${ch.grade} ${ch.subject}, chapter "${ch.title}". Key terms: ${ch.key_terms.join(", ") || "-"}.
Example viva questions: ${ch.examples.slice(0, 8).join(" | ") || "-"}.
List the 6-9 core CONCEPTS a teacher must check that students truly understand in this chapter, in teaching order.
Each: name (2-5 words, plain, e.g. "Role of the small intestine"), description (one line: what a student who understands it can explain).`;
  const out = await generate<{ concepts: { name: string; description: string }[] }>({ model: model("smart"), schema: GEN_SCHEMA, temperature: 0.3, contents: [{ role: "user", parts: [{ text: prompt }] }] });
  await db.rpc("process_save_chapter_concepts", { p_secret: SECRET(), p_chapter_id: ch.id, p_concepts: out.concepts.slice(0, 9) });
}

const MAP_SCHEMA = S.obj({
  evidence: S.arr(S.obj({ answer_id: S.str, concept_id: S.str, status: { type: "STRING", enum: ["secure", "partial", "misconception", "missing"] }, note: S.str }, ["answer_id", "concept_id", "status", "note"])),
}, ["evidence"]);

type Ctx = { student_id: string; chapter_id: number | null; chapter: string; grade: number; subject: string; key_terms: string[] | null; concepts: Concept[]; viva_examples: string[];
  answers: { answer_id: string; question: string; answer: string; status: string; misconceptions: string[] | null; missed: string[] | null }[] };

/** Tag every answer in an attempt with evidence about the chapter's concepts. */
export async function mapAttemptConcepts(attemptId: string) {
  const db = anonClient();
  const get = async () => (await db.rpc("process_concept_context", { p_secret: SECRET(), p_attempt_id: attemptId })).data as Ctx | null;
  let ctx = await get();
  if (!ctx?.chapter_id || !ctx.answers.length) return;
  if (!ctx.concepts.length) {
    await ensureConcepts({ id: ctx.chapter_id, title: ctx.chapter, grade: ctx.grade, subject: ctx.subject, key_terms: ctx.key_terms || [], examples: ctx.viva_examples || [] });
    ctx = await get();
    if (!ctx?.concepts.length) return;
  }
  const valid = new Set(ctx.concepts.map((c) => c.id));
  const validAns = new Set(ctx.answers.map((a) => a.answer_id));
  const out = await generate<{ evidence: { answer_id: string; concept_id: string; status: string; note: string }[] }>({
    model: model("fast"), schema: MAP_SCHEMA, temperature: 0.1,
    system: `Map a student's spoken viva answers to chapter concepts. For each answer, list ONLY the concepts that its question asks about or that the answer clearly talks about.
status: "secure" = explains it correctly; "partial" = some right, incomplete; "misconception" = states a wrong idea about it; "missing" = the question needed it but the answer did not cover it.
note: max 8 words. Use only the given concept ids and answer ids. Answers marked needs_review with no real content: skip them.`,
    contents: [{ role: "user", parts: [{ text: JSON.stringify({ concepts: ctx.concepts, answers: ctx.answers }) }] }],
  });
  const ev = (out.evidence || []).filter((e) => valid.has(e.concept_id) && validAns.has(e.answer_id));
  if (ev.length) await db.rpc("process_save_evidence", { p_secret: SECRET(), p_student_id: ctx.student_id, p_evidence: ev });
}
