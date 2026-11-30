import { teacherFromRequest, json } from "@/lib/server";
import { generate, model, S } from "@/lib/gemini";

export const maxDuration = 120;

type In = {
  grade: number; subject: string; chapter: string; topics: string[]; blooms: string[]; difficulty: string;
  qtypes: string[]; count: number; totalMarks: number; prompt: string;
  replace?: { index: number; current: string[] };
  slot?: { index: number; of: number; bloom: string; qtype: string; topic: string; marks: number };
};
export type GenQ = {
  text: string; qtype: string; bloom_level: string; marks: number; model_answer: string;
  rubric: { marks: number; criterion: string }[]; key_points: string[]; misconceptions: string[]; diagram_svg?: string;
};

const SYSTEM = `You write spoken (viva) assessment questions for Indian CBSE students, strictly following the NCERT textbook for the given grade and subject.
Students answer by SPEAKING for 60-120 seconds, so every question must be answerable aloud: no MCQ, no fill-in-the-blank, no long calculations.
Follow the teacher's choices exactly: chapter, topics, Bloom's levels, difficulty, question types, number of questions and total marks.
Spread the total marks across the questions (higher Bloom's levels get more marks). The marks in each rubric must add up to that question's marks.
For each question give: a clear model answer in simple student language (3-5 sentences), a marks-wise rubric (each line: marks and what earns them), 2-4 key points, and 1-3 common misconceptions to listen for.
For a "Diagram-based" question, also draw the diagram as a simple SVG: viewBox="0 0 400 260", white background, black or dark-grey strokes, 2-3 soft fill colours, clear labels in 14px sans-serif text, no scripts, no external images. Label parts the student must talk about (use letters A, B, C if the question asks the student to identify them). Other questions get an empty diagram_svg.
Use Indian everyday examples where helpful. Never repeat a question.`;

const SCHEMA = S.obj({
  questions: S.arr(S.obj({
    text: S.str, qtype: S.str, bloom_level: S.str, marks: S.int, model_answer: S.str,
    rubric: S.arr(S.obj({ marks: S.int, criterion: S.str }, ["marks", "criterion"])),
    key_points: S.arr(S.str), misconceptions: S.arr(S.str), diagram_svg: S.str,
  }, ["text", "qtype", "bloom_level", "marks", "model_answer", "rubric", "key_points", "misconceptions", "diagram_svg"])),
}, ["questions"]);

/** Keep only a plain, script-free SVG and turn it into a data URI an <img> can show safely. */
function svgToDataUri(svg?: string) {
  if (!svg || !/^\s*<svg[\s>]/i.test(svg)) return null;
  const clean = svg.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "").replace(/(href|xlink:href)\s*=\s*("|')\s*(javascript|https?):[^"']*\2/gi, "");
  return "data:image/svg+xml;base64," + Buffer.from(clean).toString("base64");
}

export async function POST(req: Request) {
  const t = await teacherFromRequest(req);
  if (!t) return json({ error: "unauthorized" }, 401);
  const b = (await req.json()) as In;
  const one = !!b.replace || !!b.slot;
  const sl = b.slot;
  const ask = [
    `Grade ${b.grade} · ${b.subject} · CBSE / NCERT`,
    `Chapter: ${b.chapter}`,
    `Topics: ${b.topics.join(", ") || "whole chapter"}`,
    `Bloom's levels to use: ${b.blooms.join(", ")}`,
    `Difficulty: ${b.difficulty}`,
    `Question types to use: ${b.qtypes.join(", ")}`,
    sl ? `Write exactly 1 question: number ${sl.index + 1} of ${sl.of} in this assessment. Bloom's level: ${sl.bloom}. Question type: ${sl.qtype}. Focus on: ${sl.topic}. Worth exactly ${sl.marks} marks. Make it clearly different from what the other ${sl.of - 1} questions (on other topics or levels) would ask.` : b.replace ? `Write exactly 1 NEW question to replace question ${b.replace!.index + 1}, worth ${Math.round(b.totalMarks / Math.max(1, b.count))} marks. It must be different from these existing questions: ${b.replace!.current.map((x, i) => `${i + 1}. ${x}`).join(" | ")}` : `Write exactly ${b.count} questions worth ${b.totalMarks} marks in total.`,
    `Teacher's instructions: ${b.prompt || "-"}`,
  ].join("\n");
  try {
    const r = await generate<{ questions: GenQ[] }>({ model: model("fast"), system: SYSTEM, contents: [{ role: "user", parts: [{ text: ask }] }], schema: SCHEMA, temperature: 0.7 });
    const questions = (r.questions || []).map((q) => ({ ...q, image_url: q.qtype.toLowerCase().includes("diagram") ? svgToDataUri(q.diagram_svg) : null, diagram_svg: undefined }));
    return json({ questions });
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
}
