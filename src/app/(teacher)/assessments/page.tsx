"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { Plus, PenLine } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button, Empty, PageHeader, Spinner } from "@/components/ui";
import { fmtDate } from "@/lib/constants";
import { TopicBadge } from "@/lib/icons";
import { TestCard, TestBrief, loadTestBriefs } from "@/components/Overview";
import type { LiveViva } from "@/lib/section";

type Row = {
  id: string; title: string; subject: string | null; status: string; due_at: string | null; created_at: string; share_code: string | null; chapter_id: number | null;
  ncert_chapters: { title: string } | null;
  assessment_classes: { class_id: string; classes: { grade: number; section: string; students: { count: number }[] } | null }[];
  assessment_students: { student_id: string }[];
  attempts: { student_id: string; status: string; reviewed_at: string | null }[];
};
const FILTERS = [["all", "All"], ["live", "Live"], ["closed", "Closed"], ["draft", "Drafts"]] as const;

export default function Assessments() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [briefs, setBriefs] = useState<Record<string, TestBrief>>({});
  const [f, setF] = useState<string>("all");
  useEffect(() => {
    supabase().from("assessments").select("id,title,subject,status,due_at,created_at,share_code,chapter_id,ncert_chapters(title),assessment_classes(class_id,classes(grade,section,students(count))),assessment_students(student_id),attempts(student_id,status,reviewed_at)")
      .order("created_at", { ascending: false }).then(async ({ data }) => {
        const r = (data as unknown as Row[]) || []; setRows(r);
        setBriefs(await loadTestBriefs(r.filter((x) => x.status !== "draft").map((x) => x.id)));
      });
  }, []);
  const closed = (r: Row) => r.status === "closed" || (!!r.due_at && new Date(r.due_at) < new Date());
  const toViva = (r: Row): LiveViva => {
    const n = r.assessment_students.length || r.assessment_classes.reduce((s, c) => s + (c.classes?.students[0]?.count || 0), 0);
    const sub = r.attempts.filter((t) => t.status === "submitted");
    return { id: r.id, title: r.title, status: r.status, due_at: r.due_at, share_code: r.share_code, chapter_id: r.chapter_id, created_at: r.created_at,
      roster: Array.from({ length: n }, (_, i) => String(i)), submitted: sub.map((t) => t.student_id), inProgress: [], toReview: sub.filter((t) => !t.reviewed_at).length, needsYou: 0, closed: closed(r) };
  };
  const groups = useMemo(() => {
    const list = (rows || []).filter((r) => r.status !== "draft" && (f === "all" || (f === "live" ? !closed(r) : f === "closed" ? closed(r) : false)));
    const m = new Map<string, { label: string; items: Row[] }>();
    for (const r of list) for (const ac of r.assessment_classes.length ? r.assessment_classes : [{ class_id: "none", classes: null }]) {
      const key = ac.class_id; const label = ac.classes ? `${ac.classes.grade}${ac.classes.section}` : "No section";
      if (!m.has(key)) m.set(key, { label, items: [] }); m.get(key)!.items.push(r);
    }
    return [...m.entries()].sort((a, b) => a[1].label.localeCompare(b[1].label));
  }, [rows, f]); // eslint-disable-line react-hooks/exhaustive-deps
  const drafts = (rows || []).filter((r) => r.status === "draft");

  if (!rows) return <Spinner />;
  return (
    <div>
      <PageHeader title="Assessments" subtitle="By section. Open one to see every question and how each student answered." action={<Link href="/assessments/new"><Button><Plus className="h-5 w-5" /> New assessment</Button></Link>} />
      <div className="mb-5 flex w-fit gap-1 rounded-[12px] border border-line bg-white p-1">
        {FILTERS.map(([k, l]) => <button key={k} onClick={() => setF(k)} className={clsx("h-9 rounded-[9px] px-4 text-sm font-bold", f === k ? "bg-ink text-white" : "text-mute")}>{l}{k === "draft" && drafts.length ? ` ${drafts.length}` : ""}</button>)}
      </div>

      {f !== "draft" && (groups.length === 0 ? <Empty emoji="📝" title="Nothing here" text="Create an assessment from a section. It takes about 5 minutes." /> : (
        <div className="space-y-7">
          {groups.map(([key, g]) => (
            <section key={key}>
              <div className="mb-2 flex items-center gap-2">
                <h2 className="text-lg font-extrabold">{g.label}</h2><span className="text-sm font-bold text-mute">{g.items.length} assessment{g.items.length > 1 ? "s" : ""}</span>
              </div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{g.items.map((r) => <TestCard key={r.id} v={toViva(r)} brief={briefs[r.id]} chapter={r.ncert_chapters?.title} />)}</div>
            </section>
          ))}
        </div>
      ))}

      {(f === "draft" || f === "all") && drafts.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-lg font-extrabold">Drafts</h2>
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {drafts.map((r) => (
              <Link key={r.id} href={`/assessments/${r.id}/quick`} className="flex items-center gap-3 rounded-[14px] border border-dashed border-line bg-white p-3 hover:border-brand-300">
                <TopicBadge title={r.ncert_chapters?.title || r.title} size={34} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{r.title}</p><p className="text-xs text-mute">{r.assessment_classes.map((c) => c.classes ? `${c.classes.grade}${c.classes.section}` : "").join(", ") || "No section"} · {fmtDate(r.created_at)}</p></div>
                <PenLine className="h-4 w-4 text-mute" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
