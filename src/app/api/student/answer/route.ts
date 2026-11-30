import { after } from "next/server";
import { anonClient, json } from "@/lib/server";
import { processAnswer } from "@/lib/process";

export const maxDuration = 300;

export async function POST(req: Request) {
  const form = await req.formData();
  const token = String(form.get("token") || "");
  const answerId = String(form.get("answer_id") || "");
  const attemptId = String(form.get("attempt_id") || "");
  const duration = Number(form.get("duration") || 0);
  const takes = Number(form.get("takes") || 1);
  const leftApp = Number(form.get("left_app") || 0);
  const audio = form.get("audio");
  if (!token || !answerId || !attemptId) return json({ error: "missing_fields" }, 400);

  const db = anonClient();
  let path: string | null = null;
  let buffer: Buffer | null = null;
  let mime = "audio/webm";
  if (audio && typeof audio !== "string" && audio.size > 0) {
    if (audio.size > 15 * 1024 * 1024) return json({ error: "too_large" }, 413);
    mime = (audio.type || "audio/webm").split(";")[0];
    buffer = Buffer.from(await audio.arrayBuffer());
    const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : mime.includes("wav") ? "wav" : "webm";
    path = `${attemptId}/${answerId}-${Date.now()}.${ext}`;
    const up = await db.storage.from("answers").upload(path, buffer, { contentType: mime, upsert: false });
    if (up.error) return json({ error: "upload_failed", detail: up.error.message }, 400);
  }
  const { data, error } = await db.rpc("student_submit", {
    p_token: token, p_answer_id: answerId, p_audio_path: path, p_duration: duration, p_takes: takes, p_left_app: leftApp,
  });
  if (error) return json({ error: error.message }, 400);
  if (buffer) {
    const b = buffer;
    after(async () => {
      try { await processAnswer(answerId, b, mime); } catch (e) { console.error("processAnswer failed", answerId, e); }
    });
  }
  return json(data);
}
