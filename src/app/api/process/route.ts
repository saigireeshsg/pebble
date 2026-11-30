import { teacherFromRequest, json } from "@/lib/server";
import { processAnswer, maybeSummarise } from "@/lib/process";

export const maxDuration = 300;

/** Teacher-triggered (re)processing of one answer, or re-summarising an attempt. */
export async function POST(req: Request) {
  const t = await teacherFromRequest(req);
  if (!t) return json({ error: "unauthorized" }, 401);
  const body = await req.json().catch(() => ({}));
  if (body.attempt_id) {
    const { data } = await t.client.from("attempts").select("id").eq("id", body.attempt_id).maybeSingle();
    if (!data) return json({ error: "not_found" }, 404);
    await maybeSummarise(body.attempt_id, true);
    return json({ ok: true });
  }
  const { data: ans } = await t.client.from("answers").select("id, audio_path").eq("id", body.answer_id).maybeSingle();
  if (!ans?.audio_path) return json({ error: "not_found" }, 404);
  const file = await t.client.storage.from("answers").download(ans.audio_path);
  if (file.error || !file.data) return json({ error: "download_failed" }, 400);
  try {
    await processAnswer(ans.id, Buffer.from(await file.data.arrayBuffer()), file.data.type || "audio/webm");
    return json({ ok: true });
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
}
