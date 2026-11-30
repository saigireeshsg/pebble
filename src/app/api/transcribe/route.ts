import { teacherFromRequest, json } from "@/lib/server";
import { generate, model } from "@/lib/gemini";
import { cleanAudio } from "@/lib/process";

export const maxDuration = 120;

export async function POST(req: Request) {
  const t = await teacherFromRequest(req);
  if (!t) return json({ error: "unauthorized" }, 401);
  const form = await req.formData();
  const audio = form.get("audio");
  if (!audio || typeof audio === "string") return json({ error: "no_audio" }, 400);
  const raw = Buffer.from(await audio.arrayBuffer());
  const clean = await cleanAudio(raw, (audio.type || "audio/webm").split(";")[0]);
  try {
    const text = await generate<string>({
      model: model("fast"), temperature: 0,
      system: "Transcribe the teacher's speech exactly. The speaker is an Indian teacher and may mix English with Hindi or Telugu; write Hindi or Telugu words in Roman letters. Return only the transcript text, no quotes or notes. If there is no speech, return an empty string.",
      contents: [{ role: "user", parts: [{ text: "Transcribe this recording." }, { inline_data: { mime_type: clean.mime, data: clean.data.toString("base64") } }] }],
    });
    return json({ text: String(text).trim() });
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
}
