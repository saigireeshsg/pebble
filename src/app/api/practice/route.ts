import { anonClient, json, SECRET } from "@/lib/server";
import { generate, model, S } from "@/lib/gemini";
import { cleanAudio } from "@/lib/process";
import { CLUE_COST, worth } from "@/lib/coins";

export const maxDuration = 90;
type R = { transcript: string; score: number; dims: Record<string, number>; good: string[]; improve: string[]; model_answer: string; coins?: number };

/** Practice: score one spoken answer for the student right away. Nothing is stored. */
export async function POST(req: Request) {
  const form = await req.formData();
  const chain = String(form.get("chain") || "") || null, subject = String(form.get("subject") || "") || null;
  const clues = Math.max(0, Math.min(3, Number(form.get("clues") || 0)));
  const ord = Number(form.get("ord")) || null, seconds = Math.max(0, Math.round(Number(form.get("seconds") || 0)));
  const token = String(form.get("token") || ""), question = String(form.get("question") || ""), points = String(form.get("points") || "");
  const audio = form.get("audio");
  if (!audio || typeof audio === "string" || !question) return json({ error: "bad_request" }, 400);
  const { error } = await anonClient().rpc("student_home", { p_token: token });
  if (error) return json({ error: "unauthorized" }, 401);
  const clean = await cleanAudio(Buffer.from(await audio.arrayBuffer()), (audio.type || "audio/webm").split(";")[0]);
  try {
    const r = await generate<R>({
      model: model("fast"), temperature: 0.2,
      system: "You coach a Grade 6-8 Indian student practising spoken answers. Transcribe exactly (keep Hindi/Telugu words as spoken). Score 0-100 for correct ideas and clear reasoning. dims: score 1-4 each for knowledge (accurate ideas), reasoning (because/so/example), clarity (point, reason, example, conclusion in order), fluency (steady flow); never penalise accent, grammar or mixing languages. good: up to 3 things done well, improve: up to 3 things to add or fix. model_answer: a correct answer a Grade 6-8 student could say aloud, 3-4 short sentences. Each item at most 6 words, kind and specific.",
      contents: [{ role: "user", parts: [{ text: `Question: ${question}\nA strong answer covers: ${points || "-"}` }, { inline_data: { mime_type: clean.mime, data: clean.data.toString("base64") } }] }],
      schema: S.obj({ transcript: S.str, score: S.int, dims: S.obj({ knowledge: S.int, reasoning: S.int, clarity: S.int, fluency: S.int }, ["knowledge", "reasoning", "clarity", "fluency"]), good: S.arr(S.str), improve: S.arr(S.str), model_answer: S.str }, ["transcript", "score", "dims", "good", "improve", "model_answer"]),
    });
    // coins: what the question was still worth when they answered, times accuracy, minus tips
    const earned = Math.max(0, Math.round((worth(seconds) * r.score) / 100) - clues * CLUE_COST);
    const { data: paid } = await anonClient().rpc("process_save_practice", { p_secret: SECRET(), p_token: token, p_chain: chain, p_question: question, p_subject: subject,
      p_transcript: r.transcript, p_score: r.score, p_dims: r.dims, p_good: r.good, p_improve: r.improve, p_coins: earned, p_clues: clues, p_ord: ord, p_seconds: seconds });
    r.coins = typeof paid === "number" ? paid : earned;
    return json(r);
  } catch (e) { return json({ error: (e as Error).message }, 502); }
}
