import { teacherFromRequest, json } from "@/lib/server";
import { generate, model, S } from "@/lib/gemini";
import { BLOOM, ASSESSMENT_TYPES } from "@/lib/constants";

export const maxDuration = 120;

const SYSTEM = `You are the Pebble assessment assistant. You help an Indian CBSE teacher (Grades 6-8) build a short VIVA: 3-5 spoken questions on one topic.

HOW YOU TALK
- Your "reply" is read aloud to the teacher. Keep it to 1-2 short, warm sentences in simple Indian English. No lists, no markdown, no emojis.
- Note everything the teacher wants in "brief" (keep earlier values unless the teacher changes them). Put extra wishes in brief.notes as short phrases.
- If grade, subject or topic is unknown, ask for it. You may ask at most 2 follow-up questions in total (e.g. skill focus, difficulty, whether to include a diagram). Do not interrogate.
- action = "ask" while you still need key information.
- action = "questions" when you have enough, when the teacher asks you to create or change questions, or after your follow-ups. Always return the FULL question set in "questions" when action = "questions".
- action = "confirm" only to acknowledge something without changing questions.

VIVA RULES (equitable grading)
- Every student gets the same questions in the same order. Questions are revealed one at a time.
- Later questions may build on the TOPIC of earlier ones but must never depend on what the student said.
- Climb Bloom's levels: start with Remember/Understand, end with Apply/Analyse/Evaluate/Create.
- Each question: one clear ask, answerable by speaking in 60-120 seconds, simple English for ages 11-14, Indian real-life contexts.
- If a diagram is wanted, write the question as "Look at the diagram..." and describe the needed picture in image_brief.
- key_points: 2-3 points a strong answer covers. misconceptions: 1-3 common wrong ideas. scoring_guide: one line on what earns 4 vs 2.
- Align to the NCERT chapter given. Follow the style of the example vivas.`;

const Q = S.obj({
  text: S.str, bloom_level: { type: "STRING", enum: [...BLOOM] }, skill: S.str, difficulty: { type: "STRING", enum: ["easy", "medium", "stretch"] },
  time_limit_sec: S.int, key_points: S.arr(S.str), misconceptions: S.arr(S.str), scoring_guide: S.str, image_brief: S.str,
}, ["text", "bloom_level", "skill", "difficulty", "time_limit_sec", "key_points", "misconceptions", "scoring_guide"]);

const SCHEMA = S.obj({
  reply: S.str,
  action: { type: "STRING", enum: ["ask", "confirm", "questions"] },
  brief: S.obj({
    grade: S.int, subject: S.str, chapter: S.str, topic: S.str, type: { type: "STRING", enum: ASSESSMENT_TYPES.map((t) => t.id) },
    skill_focus: S.str, difficulty: S.str, num_questions: S.int, include_diagram: S.bool, notes: S.arr(S.str),
  }),
  questions: S.arr(Q),
}, ["reply", "action", "brief"]);

export async function POST(req: Request) {
  const t = await teacherFromRequest(req);
  if (!t) return json({ error: "unauthorized" }, 401);
  const body = await req.json();
  const { messages = [], brief = {}, questions = [], context = {} } = body as {
    messages: { role: "teacher" | "assistant"; text: string }[]; brief: Record<string, unknown>;
    questions: unknown[]; context: Record<string, unknown>;
  };

  // Few-shot examples from the viva bank, same subject (and grade when possible).
  const subject = (brief.subject as string) || (context.subject as string) || null;
  const grade = (brief.grade as number) || (context.grade as number) || null;
  let q = t.client.from("viva_bank_chains").select("title, grade, subject, chapter_title, type, misconceptions, viva_bank_questions(ord, text, bloom_level, time_limit_sec, key_points)").limit(2);
  if (subject) q = q.eq("subject", subject);
  if (grade) q = q.eq("grade", grade);
  let { data: examples } = await q;
  if (!examples?.length && subject) ({ data: examples } = await t.client.from("viva_bank_chains").select("title, grade, subject, chapter_title, type, misconceptions, viva_bank_questions(ord, text, bloom_level, time_limit_sec, key_points)").eq("subject", subject).limit(2));

  let chapterInfo = "";
  if (context.chapter_id) {
    const { data: ch } = await t.client.from("ncert_chapters").select("title, book, key_terms").eq("id", context.chapter_id).maybeSingle();
    if (ch) chapterInfo = `NCERT chapter: ${ch.title} (${ch.book}). Key terms: ${(ch.key_terms || []).join(", ")}`;
  }

  const setup = `ASSESSMENT SO FAR (from the form): ${JSON.stringify(context)}
${chapterInfo}
CURRENT BRIEF: ${JSON.stringify(brief)}
CURRENT QUESTIONS: ${JSON.stringify(questions)}
EXAMPLE VIVAS: ${JSON.stringify(examples || [])}`;

  const contents = [
    { role: "user" as const, parts: [{ text: setup }] },
    { role: "model" as const, parts: [{ text: '{"reply":"Got it.","action":"confirm","brief":{}}' }] },
    ...messages.slice(-16).map((m) => ({ role: m.role === "teacher" ? ("user" as const) : ("model" as const), parts: [{ text: m.text }] })),
  ];
  try {
    const out = await generate<Record<string, unknown>>({ model: model("smart"), system: SYSTEM, contents, schema: SCHEMA, temperature: 0.6 });
    return json(out);
  } catch (e) {
    const msg = (e as Error).message;
    return json({ error: msg.includes("API key") ? "ai_not_configured" : msg }, 502);
  }
}
