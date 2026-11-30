import { spawn } from "node:child_process";
import { anonClient, SECRET } from "./server";
import { generate, S, model } from "./gemini";
import { DIMENSIONS } from "./constants";
import { mapAttemptConcepts } from "./concepts";

/** Clean the audio for transcription (high-pass, denoise, loudness) and convert to 16 kHz mono WAV. Falls back to the original. */
export async function cleanAudio(input: Buffer, mime: string): Promise<{ data: Buffer; mime: string }> {
  return new Promise((resolve) => {
    try {
      const ff = spawn("ffmpeg", ["-hide_banner", "-loglevel", "error", "-i", "pipe:0", "-af", "highpass=f=80,afftdn,loudnorm",
        "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"]);
      const out: Buffer[] = [];
      ff.stdout.on("data", (d) => out.push(d));
      ff.on("error", () => resolve({ data: input, mime }));
      ff.on("close", (code) => {
        const data = Buffer.concat(out);
        resolve(code === 0 && data.length > 1000 ? { data, mime: "audio/wav" } : { data: input, mime });
      });
      ff.stdin.on("error", () => {});
      ff.stdin.end(input);
    } catch {
      resolve({ data: input, mime });
    }
  });
}

type Ctx = {
  answer_id: string; attempt_id: string; audio_path: string; duration_sec: number; takes: number; left_app_count: number;
  seconds_to_submit: number; language: string;
  question: { text: string; ord: number; bloom_level: string | null; skill: string | null; key_points: string[]; misconceptions: string[]; scoring_guide: string | null; image_url: string | null; time_limit_sec: number };
  assessment: { id: string; grade: number; subject: string; topic: string; type: string; chapter: string | null; key_terms: string[] | null };
};

const DIM_IDS = DIMENSIONS.map((d) => d.id);

const ANSWER_SYSTEM = `You evaluate spoken viva answers from Indian CBSE students aged 11-14.

STEP 1 - TRANSCRIBE VERBATIM.
- Write every word exactly as spoken: fillers (umm, like), repeats, self-corrections. Mark pauses over 2 seconds as [pause].
- Do not fix grammar. Keep code-mixing as spoken: English in English, Telugu in Telugu script, Hindi in Devanagari.
- transcript_roman: the same transcript fully in Roman letters. translation: English translation of the whole answer.
- Mark words you cannot make out as [unclear]; never guess. unclear_share = fraction of the answer that is [unclear] (0-1).
- If an adult or another person speaks or prompts, add flag "second_voice". If it sounds read from a book, add "possibly_read_aloud".
  If there is no speech, add "silent". If the answer is unrelated to the question, add "off_topic". If very noisy, add "noisy".

STEP 2 - SCORE each of these 7 dimensions from 1 to 4 with ONE short quote of the student's own words as evidence and a one-line reason:
- knowledge: correct concept, key terms, covers the question's key points, no misconception.
- reasoning: reaches the Bloom level the question targets; uses because / so / for example.
- comprehension: answers what was asked.
- clarity: ideas in order (point, reason, example, conclusion).
- communication: a classmate would understand it; suitable vocabulary.
- fluency: steady flow, few long pauses or restarts. NOT English accuracy or accent.
- confidence: speaks up, keeps going after a slip, gives own examples. Shyness alone is not penalised.
Anchors: 4 = strong and complete, 3 = mostly there, 2 = partial or with errors, 1 = little or none.
Fairness: never lower a score for accent, Indian English, grammar mistakes, or mixing Telugu/Hindi with English.
Judge the meaning of the translated answer. Be encouraging but honest.`;

const ANSWER_SCHEMA = S.obj({
  transcript: S.str, transcript_roman: S.str, translation: S.str,
  language_mix: S.obj({ english_share: S.num, languages: S.arr(S.str) }),
  unclear_share: S.num,
  flags: S.arr(S.str),
  scores: S.arr(S.obj({ dimension: { type: "STRING", enum: DIM_IDS }, score: S.int, evidence: S.str, reason: S.str }, ["dimension", "score", "evidence", "reason"])),
  bloom_reached: S.str,
  key_points_covered: S.arr(S.str), key_points_missed: S.arr(S.str), misconceptions_found: S.arr(S.str),
  strengths: S.arr(S.str), gaps: S.arr(S.str), next_step: S.str,
}, ["transcript", "transcript_roman", "translation", "unclear_share", "flags", "scores", "bloom_reached", "key_points_covered", "key_points_missed", "misconceptions_found", "strengths", "gaps", "next_step"]);

type AnswerResult = {
  transcript: string; transcript_roman: string; translation: string; language_mix?: { english_share: number; languages: string[] };
  unclear_share: number; flags: string[]; scores: { dimension: string; score: number; evidence: string; reason: string }[];
  bloom_reached: string; key_points_covered: string[]; key_points_missed: string[]; misconceptions_found: string[];
  strengths: string[]; gaps: string[]; next_step: string;
};

export async function processAnswer(answerId: string, audio: Buffer, mime: string) {
  const db = anonClient();
  const secret = SECRET();
  const { data: ctx, error } = await db.rpc("process_context", { p_secret: secret, p_answer_id: answerId });
  if (error || !ctx) throw new Error(error?.message || "context not found");
  const c = ctx as Ctx;
  await db.rpc("process_mark", { p_secret: secret, p_answer_id: answerId, p_status: "processing" });
  try {
    const clean = await cleanAudio(audio, mime);
    const q = c.question;
    const parts = [
      { text: `Subject: ${c.assessment.subject}, Grade ${c.assessment.grade}. Chapter: ${c.assessment.chapter || "-"}. Topic: ${c.assessment.topic || "-"}.
Key terms: ${(c.assessment.key_terms || []).join(", ") || "-"}.
Student's preferred language: ${c.language}.
QUESTION ${q.ord}: ${q.text}
Target Bloom level: ${q.bloom_level || "-"}. Skill: ${q.skill || "-"}.
A strong answer covers: ${(q.key_points || []).join("; ") || "-"}.
Misconceptions to listen for: ${(q.misconceptions || []).join("; ") || "-"}.
Scoring guide: ${q.scoring_guide || "-"}.
${q.image_url ? "The question was asked about a picture or diagram shown to the student." : ""}
Now transcribe and score the student's recorded answer.` },
      { inline_data: { mime_type: clean.mime, data: clean.data.toString("base64") } },
    ];
    const r = await generate<AnswerResult>({ model: model("fast"), system: ANSWER_SYSTEM, contents: [{ role: "user", parts }], schema: ANSWER_SCHEMA, temperature: 0.2 });
    const flags = new Set((r.flags || []).map((f) => f.toLowerCase()));
    if (c.left_app_count > 0) flags.add("left_app");
    if (c.takes > 3) flags.add("many_takes");
    const needsReview = (r.unclear_share ?? 0) > 0.2 || flags.has("silent") || flags.has("second_voice");
    const result = { ...r, flags: [...flags], scores: (r.scores || []).filter((s) => DIM_IDS.includes(s.dimension as never)) };
    await db.rpc("process_save", { p_secret: secret, p_answer_id: answerId, p_result: result, p_status: needsReview ? "needs_review" : "scored", p_error: null });
  } catch (e) {
    await db.rpc("process_save", { p_secret: secret, p_answer_id: answerId, p_result: {}, p_status: "failed", p_error: String((e as Error).message).slice(0, 500) });
    throw e;
  }
  await maybeSummarise(c.attempt_id);
}

type AttemptCtx = {
  status: string; pending: number;
  answers: { ord: number; question: string; transcript: string | null; status: string; scores: Record<string, number> | null }[];
  previous: { overall: number; dimensions: Record<string, number> } | null;
};

const SUMMARY_SCHEMA = S.obj({
  strengths: S.arr(S.str), gaps: S.arr(S.str), next_step: S.str, improvement_reason: S.str,
  student_feedback: S.obj({ did_well: S.str, fix: S.str, try_next: S.str, practice_question: S.str }, ["did_well", "fix", "try_next", "practice_question"]),
  badges: S.arr(S.str),
}, ["strengths", "gaps", "next_step", "improvement_reason", "student_feedback", "badges"]);

export async function maybeSummarise(attemptId: string, force = false) {
  const db = anonClient();
  const secret = SECRET();
  const { data, error } = await db.rpc("process_attempt", { p_secret: secret, p_attempt_id: attemptId });
  if (error || !data) return;
  const a = data as AttemptCtx;
  if (!force && (a.status !== "submitted" || a.pending > 0)) return;
  const dims: Record<string, number> = {};
  for (const d of DIM_IDS) {
    const vals = a.answers.map((x) => x.scores?.[d]).filter((v): v is number => typeof v === "number");
    if (vals.length) dims[d] = Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 100) / 100;
  }
  const dv = Object.values(dims);
  const overall = dv.length ? Math.round((dv.reduce((s, v) => s + v, 0) / dv.length) * 25) : null;
  let text: Record<string, unknown> = { strengths: [], gaps: [], next_step: "", student_feedback: null, badges: [] };
  try {
    text = await generate({
      model: model("fast"), schema: SUMMARY_SCHEMA, temperature: 0.4,
      system: `You write feedback on a student's whole viva (Grade 6-8, India). Teacher-facing fields: strengths, gaps (2 each, short), next_step (one action).
improvement_reason: one short line on what changed since the previous viva (e.g. "Started giving real-life examples"), or "" if no previous.
student_feedback: very short, warm, simple English for a 12-year-old, one idea each: did_well, fix (never use the word "wrong"), try_next, practice_question (one short spoken practice question on the main gap).
badges: 0-2 from ["Great example", "Clear explainer", "Deep thinker", "Brave speaker", "Most improved", "Strong start"].`,
      contents: [{ role: "user", parts: [{ text: JSON.stringify({ answers: a.answers, dimension_averages: dims, overall, previous: a.previous }) }] }],
    });
  } catch { /* scores still saved without text */ }
  await db.rpc("process_save_summary", { p_secret: secret, p_attempt_id: attemptId, p_summary: { ...text, overall_score: overall, dimension_avgs: dims } });
  try { await mapAttemptConcepts(attemptId); } catch (e) { console.error("concept mapping failed", attemptId, e); }
}
