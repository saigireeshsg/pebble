"use client";
import { Fragment } from "react";

const FILLER = /^(um+|umm+|uh+|hmm+|mm+|mmm+|erm|er|ah+|like)$/i;
const NON_LATIN = /[ऀ-ॿఀ-౿஀-௿ಀ-೿]/;

/** Transcript with fillers, pauses, unclear words, key terms and code-mixed words marked, inspired by read-aloud markup. */
export function AnnotatedTranscript({ text, terms = [] }: { text: string | null; terms?: string[] }) {
  if (!text) return <p className="font-semibold text-ink/40">—</p>;
  const termList = terms.map((t) => t.toLowerCase()).filter((t) => t.length > 2).sort((a, b) => b.length - a.length);
  const parts = text.split(/(\[pause\]|\[unclear\]|\s+)/i).filter((p) => p !== "");
  const out: React.ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (/^\s+$/.test(p)) { out.push(" "); continue; }
    if (/^\[pause\]$/i.test(p)) { out.push(<span key={i} title="Pause over 2 seconds" className="mx-0.5 rounded-md bg-slate-100 px-1.5 text-xs font-black text-slate-400">⏸</span>); continue; }
    if (/^\[unclear\]$/i.test(p)) { out.push(<span key={i} title="Couldn't make this out" className="mx-0.5 rounded-md bg-amber-100 px-1.5 text-xs font-black text-amber-700">unclear</span>); continue; }
    const bare = p.replace(/[.,!?;:"'()…]/g, "");
    if (FILLER.test(bare)) { out.push(<span key={i} className="italic text-ink/35">{p}</span>); continue; }
    if (NON_LATIN.test(p)) { out.push(<span key={i} title="Spoken in Hindi / Telugu" className="font-bold text-violet-600">{p}</span>); continue; }
    // key term match (allow 2-word terms)
    const two = (bare + " " + (parts[i + 2] || "").replace(/[.,!?;:"'()…]/g, "")).toLowerCase();
    const hit2 = termList.find((t) => t.includes(" ") && two === t);
    if (hit2) { out.push(<span key={i} className="font-extrabold text-emerald-600 underline decoration-emerald-300 decoration-2 underline-offset-2">{p}{parts[i + 1]}{parts[i + 2]}</span>); i += 2; continue; }
    if (termList.some((t) => !t.includes(" ") && (bare.toLowerCase() === t || bare.toLowerCase() === t + "s"))) { out.push(<span key={i} className="font-extrabold text-emerald-600 underline decoration-emerald-300 decoration-2 underline-offset-2">{p}</span>); continue; }
    out.push(<Fragment key={i}>{p}</Fragment>);
  }
  return (
    <div>
      <p className="text-[17px] font-semibold leading-relaxed">{out}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-ink/45">
        <span><span className="font-extrabold text-emerald-600 underline decoration-emerald-300">green</span> key term</span>
        <span><span className="font-bold text-violet-600">violet</span> Hindi / Telugu</span>
        <span><span className="italic">grey</span> filler</span>
        <span>⏸ pause</span><span className="text-amber-700">unclear</span>
      </div>
    </div>
  );
}
