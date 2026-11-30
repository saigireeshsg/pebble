export const SUBJECTS = ["Science", "Maths", "Social Science", "English"] as const;
export type Subject = (typeof SUBJECTS)[number];

export const SUBJECT_STYLE: Record<string, { bg: string; text: string; ring: string; emoji: string }> = {
  Science: { bg: "bg-emerald-100", text: "text-emerald-700", ring: "ring-emerald-400", emoji: "🔬" },
  Maths: { bg: "bg-sky-100", text: "text-sky-700", ring: "ring-sky-400", emoji: "📐" },
  "Social Science": { bg: "bg-amber-100", text: "text-amber-700", ring: "ring-amber-400", emoji: "🌏" },
  English: { bg: "bg-rose-100", text: "text-rose-700", ring: "ring-rose-400", emoji: "📖" },
};

export const ASSESSMENT_TYPES = [
  { id: "Explain concept", emoji: "💡", hint: "Why and how something works" },
  { id: "Defend opinion", emoji: "🗣️", hint: "Take a side and give reasons" },
  { id: "Analyse situation", emoji: "🔍", hint: "Apply ideas to a real case" },
  { id: "Retell story", emoji: "📚", hint: "Retell and reflect on a text" },
  { id: "Describe image or diagram", emoji: "🖼️", hint: "Talk through a picture" },
] as const;

export const BLOOM = ["Remember", "Understand", "Apply", "Analyse", "Evaluate", "Create"] as const;

export const DIMENSIONS = [
  { id: "knowledge", label: "Academic knowledge", short: "Knowledge" },
  { id: "reasoning", label: "Reasoning", short: "Reasoning" },
  { id: "comprehension", label: "Comprehension", short: "Comprehension" },
  { id: "clarity", label: "Clarity", short: "Clarity" },
  { id: "communication", label: "Communication", short: "Communication" },
  { id: "fluency", label: "Fluency", short: "Fluency" },
  { id: "confidence", label: "Confidence and engagement", short: "Confidence" },
] as const;
export type DimensionId = (typeof DIMENSIONS)[number]["id"];

export const CLASS_COLORS = ["violet", "emerald", "sky", "amber", "rose", "teal"] as const;
export const CLASS_COLOR_STYLE: Record<string, string> = {
  violet: "from-violet-500 to-fuchsia-500",
  emerald: "from-emerald-500 to-teal-500",
  sky: "from-sky-500 to-indigo-500",
  amber: "from-amber-400 to-orange-500",
  rose: "from-rose-500 to-pink-500",
  teal: "from-teal-500 to-cyan-500",
};

export function scoreColor(v: number | null | undefined) {
  if (v == null) return "bg-slate-100 text-slate-400";
  if (v >= 3.5) return "bg-emerald-500 text-white";
  if (v >= 2.5) return "bg-emerald-200 text-emerald-900";
  if (v >= 1.75) return "bg-amber-200 text-amber-900";
  return "bg-rose-300 text-rose-950";
}

export function fmtDate(d?: string | null) {
  if (!d) return "";
  return new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

export function waShareLink(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
