import { teacherFromRequest, json } from "@/lib/server";
import { generate, model, S } from "@/lib/gemini";

export const maxDuration = 180;

const SYSTEM = `You help a busy Indian teacher (Grades 6-8) understand a whole class's spoken viva answers in 3 minutes.
You get, per student and question: misconceptions found, key points missed, Bloom level reached vs targeted, and a short transcript excerpt.

Return:
- headline.got: one sentence on what most of the class understood.
- headline.broke: one sentence on the main place the class got stuck (name the question number and the thinking step).
- headline.do_tomorrow: one concrete 5-minute action for tomorrow's class.
- ideas: 2-6 cards that GROUP STUDENTS BY THE IDEA they share, most students first. Kinds:
  "misconception" (a wrong idea several students hold), "gap" (a key point many missed), "strength" (something many did well; at most 1 card).
  Each card: title written as the students' idea in plain words (e.g. "Thinks food passes through the liver"),
  student_ids (only ids given to you, a student can be in several cards), question_ords, example_quote (a short real quote from a transcript, "" if none),
  reteach (1-2 sentences the teacher can say in class tomorrow), follow_up_question (one short spoken viva question that checks this idea again; "" for strength).
Only include a card if at least 2 students share it (or 1 when fewer than 4 students answered). Never invent students or quotes.`;

const SCHEMA = S.obj({
  headline: S.obj({ got: S.str, broke: S.str, do_tomorrow: S.str }, ["got", "broke", "do_tomorrow"]),
  ideas: S.arr(S.obj({
    kind: { type: "STRING", enum: ["misconception", "gap", "strength"] }, title: S.str, student_ids: S.arr(S.str), question_ords: S.arr(S.int),
    example_quote: S.str, reteach: S.str, follow_up_question: S.str,
  }, ["kind", "title", "student_ids", "question_ords", "example_quote", "reteach", "follow_up_question"])),
}, ["headline", "ideas"]);

type Row = { id: string; student_id: string; status: string; students: { name: string } | null;
  answers: { status: string; transcript: string | null; ai: { misconceptions_found?: string[]; key_points_missed?: string[]; bloom_reached?: string } | null; questions: { ord: number; bloom_level: string | null } | null }[] };

export async function POST(req: Request) {
  const t = await teacherFromRequest(req);
  if (!t) return json({ error: "unauthorized" }, 401);
  const { assessment_id } = await req.json();
  const { data: a } = await t.client.from("assessments").select("id, title, subject, topic, grade, questions(ord, text, bloom_level)").eq("id", assessment_id).maybeSingle();
  if (!a) return json({ error: "not_found" }, 404);
  const { data: rows } = await t.client.from("attempts")
    .select("id, student_id, status, students(name), answers(status, transcript, ai, questions(ord, bloom_level))")
    .eq("assessment_id", assessment_id).eq("status", "submitted");
  const list = ((rows as unknown as Row[]) || []).map((r) => ({ ...r, answers: r.answers.filter((x) => x.ai && x.status === "scored") })).filter((r) => r.answers.length > 0);
  if (!list.length) return json({ error: "no_scored_answers" }, 400);

  const payload = {
    assessment: { title: a.title, subject: a.subject, grade: a.grade, topic: a.topic, questions: a.questions },
    students: list.map((r) => ({
      id: r.student_id, name: r.students?.name?.split(" ")[0],
      answers: r.answers.filter((x) => x.ai).sort((p, q) => (p.questions?.ord || 0) - (q.questions?.ord || 0)).map((x) => ({
        q: x.questions?.ord, target: x.questions?.bloom_level, reached: x.ai?.bloom_reached,
        misconceptions: x.ai?.misconceptions_found || [], missed: x.ai?.key_points_missed || [], excerpt: (x.transcript || "").slice(0, 220),
      })),
    })),
  };
  try {
    const out = await generate<{ headline: object; ideas: { student_ids: string[] }[] }>({
      model: model("smart"), system: SYSTEM, schema: SCHEMA, temperature: 0.3,
      contents: [{ role: "user", parts: [{ text: JSON.stringify(payload) }] }],
    });
    const valid = new Set(list.map((r) => r.student_id));
    out.ideas = (out.ideas || []).map((i) => ({ ...i, student_ids: i.student_ids.filter((s) => valid.has(s)) })).filter((i) => i.student_ids.length);
    await t.client.from("assessment_insights").upsert({ assessment_id, data: out, attempts_count: list.length, computed_at: new Date().toISOString() });
    return json(out);
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
}
