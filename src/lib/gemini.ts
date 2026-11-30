// Minimal Gemini REST client.
import { anonClient, SECRET } from "./server";

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

let cachedKey: { value: string | null; at: number } | null = null;
/** API key: GEMINI_API_KEY env var, else the "gemini_api_key" secret in Supabase Vault (cached 5 min). */
async function apiKey(): Promise<string> {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  if (!SECRET()) throw new Error("AI key not set. Add GEMINI_API_KEY (or PROCESSING_SECRET) to .env, see .env.example.");
  if (!cachedKey || Date.now() - cachedKey.at > 300000) {
    const { data } = await anonClient().rpc("server_gemini_key", { p_secret: SECRET() });
    cachedKey = { value: (data as string | null) || null, at: Date.now() };
  }
  return cachedKey.value || "missing-key";
}

export type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
export type Content = { role: "user" | "model"; parts: Part[] };

export class GeminiError extends Error {
  status: number;
  constructor(msg: string, status: number) { super(msg); this.status = status; }
}

export function model(kind: "fast" | "smart" = "fast") {
  if (kind === "smart") return process.env.GEMINI_MODEL_SMART || process.env.GEMINI_MODEL || "gemini-3.8-flash";
  return process.env.GEMINI_MODEL || "gemini-3.8-flash";
}

export async function generate<T = unknown>(opts: {
  model?: string; system?: string; contents: Content[]; schema?: object; temperature?: number; timeoutMs?: number;
}): Promise<T> {
  const body: Record<string, unknown> = {
    contents: opts.contents,
    generationConfig: {
      temperature: opts.temperature ?? 0.4,
      ...(opts.schema ? { responseMimeType: "application/json", responseSchema: opts.schema } : {}),
    },
  };
  if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 90000);
  try {
    const res = await fetch(`${BASE}/${opts.model || model()}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": await apiKey() },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new GeminiError(data?.error?.message || `Gemini error ${res.status}`, res.status);
    const text: string = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "";
    if (!text) throw new GeminiError("Gemini returned no content", 502);
    if (!opts.schema) return text as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      const m = text.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]) as T;
      throw new GeminiError("Gemini returned invalid JSON", 502);
    }
  } finally {
    clearTimeout(timer);
  }
}

export const S = {
  str: { type: "STRING" },
  int: { type: "INTEGER" },
  num: { type: "NUMBER" },
  bool: { type: "BOOLEAN" },
  arr: (items: object) => ({ type: "ARRAY", items }),
  obj: (properties: Record<string, object>, required?: string[]) => ({ type: "OBJECT", properties, ...(required ? { required } : {}) }),
};
