import { BLOOM } from "./constants";

export type Dims = Record<string, number> | null | undefined;
const avg = (xs: (number | undefined)[]) => { const v = xs.filter((x): x is number => typeof x === "number"); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };

/** Understanding = what they know and how they reason; Expression = how well they say it. Both on 1-4. */
export function understanding(d: Dims) { return d ? avg([d.knowledge, d.reasoning, d.comprehension]) : null; }
export function expression(d: Dims) { return d ? avg([d.clarity, d.communication, d.fluency, d.confidence]) : null; }

export type GroupId = "stretch" | "hidden" | "shaky" | "needs" | "unheard";
export const GROUPS: Record<GroupId, { title: string; emoji: string; tone: string; ring: string; action: string; what: string }> = {
  stretch: { title: "Ready to stretch", emoji: "🚀", tone: "bg-emerald-50 text-emerald-800", ring: "ring-emerald-200", what: "Understands and explains well", action: "Give a harder 'why' or real-life question" },
  hidden: { title: "Hidden thinkers", emoji: "🗣️", tone: "bg-sky-50 text-sky-800", ring: "ring-sky-200", what: "Understands, struggles to say it", action: "Build confidence and vocabulary, don't reteach" },
  shaky: { title: "Fluent but shaky", emoji: "🎭", tone: "bg-amber-50 text-amber-800", ring: "ring-amber-200", what: "Sounds confident, concept not right yet", action: "Check the concept; easy to miss in class" },
  needs: { title: "Needs you", emoji: "🆘", tone: "bg-rose-50 text-rose-800", ring: "ring-rose-200", what: "Concept and explanation both need help", action: "Small-group reteach this week" },
  unheard: { title: "Not heard yet", emoji: "🔇", tone: "bg-slate-100 text-slate-700", ring: "ring-slate-200", what: "Didn't submit, or answers were silent or unclear", action: "Nudge on WhatsApp or record in class" },
};
export function groupOf(d: Dims, opts: { submitted: boolean; unclear?: boolean }): GroupId {
  if (!opts.submitted || opts.unclear) return "unheard";
  const u = understanding(d), e = expression(d);
  if (u == null || e == null) return "unheard";
  const U = u >= 2.5, E = e >= 2.5;
  return U && E ? "stretch" : U ? "hidden" : E ? "shaky" : "needs";
}

export const stars = (overall: number | null | undefined) => (overall == null ? 0 : Math.max(1, Math.min(4, Math.round(overall / 25))));
export const bloomRank = (b?: string | null) => (b ? BLOOM.findIndex((x) => x.toLowerCase() === b.toLowerCase()) : -1);

/** Review by exception: who the teacher must listen to, who to spot-check, who can be accepted in bulk. */
export type Tier = "needs_you" | "spot_check" | "confident" | "pending";
export function reviewTier(p: { answerStatuses: string[]; flags: string[]; dims: Dims; id: string }): Tier {
  if (p.answerStatuses.some((s) => s === "submitted" || s === "processing")) return "pending";
  const count = (f: string) => p.flags.filter((x) => x === f).length;
  if (p.answerStatuses.some((s) => s === "needs_review" || s === "failed") || count("second_voice") || count("silent")
    || count("possibly_read_aloud") >= 2 || count("off_topic") >= 2) return "needs_you";
  const vals = Object.values(p.dims || {});
  const borderline = vals.filter((v) => v > 2.3 && v < 2.7).length >= 3;
  const hash = [...p.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7);
  if (borderline || hash % 10 === 0) return "spot_check";
  return "confident";
}

/** Effort: turning up, on time, and using the time to speak. Growth: change in overall score across vivas. */
export type EffortInput = {
  assigned: number; completed: number; onTime: number; speakingUse: number | null; scores: number[];
};
export function effortScore(e: EffortInput) {
  if (!e.assigned) return null;
  const completion = e.completed / e.assigned;
  const onTime = e.completed ? e.onTime / e.completed : 0;
  return Math.round(100 * (0.45 * completion + 0.2 * onTime + 0.35 * (e.speakingUse ?? 0)));
}
export function growth(scores: number[]) {
  if (scores.length < 2) return null;
  return scores[scores.length - 1] - scores[0];
}
export type Trend = "rising" | "steady" | "trying" | "irregular" | "at_risk" | "new";
export const TRENDS: Record<Trend, { label: string; emoji: string; tone: string; hint: string }> = {
  rising: { label: "Consistent & improving", emoji: "🌱", tone: "bg-emerald-100 text-emerald-700", hint: "Keeps showing up and keeps getting better" },
  steady: { label: "Consistent", emoji: "✅", tone: "bg-sky-100 text-sky-700", hint: "Reliable effort, scores holding steady" },
  trying: { label: "Trying hard, needs support", emoji: "💪", tone: "bg-amber-100 text-amber-800", hint: "High effort but scores not rising: help with method" },
  irregular: { label: "Improving, irregular", emoji: "📈", tone: "bg-violet-100 text-violet-700", hint: "Gets better when they attempt, but misses some" },
  at_risk: { label: "Low effort", emoji: "⚠️", tone: "bg-rose-100 text-rose-700", hint: "Missing or very short answers" },
  new: { label: "Not enough data", emoji: "🆕", tone: "bg-slate-100 text-slate-600", hint: "Needs 2 vivas to show a trend" },
};
export function trendOf(effort: number | null, g: number | null, completed: number): Trend {
  if (effort == null || completed === 0) return effort === 0 ? "at_risk" : "new";
  if (effort < 50) return "at_risk";
  if (g == null) return effort >= 70 ? "steady" : "new";
  if (effort >= 70) return g >= 5 ? "rising" : g <= -3 ? "trying" : "steady";
  return g >= 5 ? "irregular" : "at_risk";
}
