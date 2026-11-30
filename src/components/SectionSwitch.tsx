"use client";
import clsx from "clsx";
import { pickSection } from "@/lib/pairs";

/** Shown only when a teacher has more than one section. */
export function SectionSwitch({ pairs, current }: { pairs: { classId: string; grade: number; section: string }[]; current: string }) {
  const list = [...new Map(pairs.map((p) => [p.classId, p])).values()];
  if (list.length < 2) return null;
  return (
    <div className="flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Section">
      {list.map((p) => (
        <button key={p.classId} role="tab" aria-selected={p.classId === current} onClick={() => { pickSection(p.classId); location.reload(); }}
          className={clsx("h-9 shrink-0 rounded-full px-4 text-sm font-bold", p.classId === current ? "bg-ink text-white" : "border border-line bg-white text-mute")}>{p.grade}{p.section}</button>
      ))}
    </div>
  );
}
