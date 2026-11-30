"use client";
import { ChapterHealth, healthColor } from "@/lib/health";

export function ConceptDots({ c }: { c: ChapterHealth }) {
  if (!c.concepts.length) return <span className="text-[11px] font-bold text-ink/30">Concepts mapped on first open</span>;
  return (
    <div className="flex flex-wrap gap-1" aria-label={`${c.checked} of ${c.concepts.length} concepts checked`}>
      {c.concepts.map((k) => <span key={k.id} title={`${k.name}: ${healthColor(k.health).label}`} className="h-3 w-3 rounded-full" style={{ background: healthColor(k.health).ring }} />)}
    </div>
  );
}
