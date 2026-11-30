"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { Plus, Megaphone } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button, Empty, PageHeader, Spinner } from "@/components/ui";
import { fmtDate, waShareLink } from "@/lib/constants";
import { TestCard, TestBrief, loadTestBriefs } from "@/components/Overview";
import type { LiveViva } from "@/lib/section";

type Row = {
  id: string; title: string; subject: string | null; status: string; due_at: string | null; created_at: string; share_code: string | null; chapter_id: number | null;
  ncert_chapters: { title: string } | null;
  assessment_classes: { class_id: string; classes: { grade: number; section: string; students: { count: number }[] } | null }[];
  assessment_students: { student_id: string }[];
  attempts: { student_id: string; status: string; reviewed_at: string | null }[];
};
const FILTERS = [["all", "All"], ["live", "Live"], ["closed", "Closed"]] as const;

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

  if (!rows) return <Spinner />;
  return (
    <div>
      <PageHeader title="Assessments" subtitle="Track live ones, then open results." action={<Link href="/assessments/new"><Button><Plus className="h-5 w-5" /> New assessment</Button></Link>} />
      <div className="mb-5 flex w-fit gap-1 rounded-[12px] border border-line bg-white p-1">
        {FILTERS.map(([k, l]) => <button key={k} onClick={() => setF(k)} className={clsx("h-9 rounded-[9px] px-4 text-sm font-bold", f === k ? "bg-ink text-white" : "text-mute")}>{l}</button>)}
      </div>

      {(() => {
        const list = (rows || []).filter((r) => r.status !== "draft");
        const live = list.filter((r) => !closed(r)), done = list.filter((r) => closed(r));
        if (!list.length) return <Empty emoji="📝" title="No assessments yet" text="Create one and share the link on WhatsApp." />;
        const origin = typeof window !== "undefined" ? location.origin : "";
        return (<>
          {f !== "closed" && live.length > 0 && <section className="mb-6"><h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-mute">Live · {live.length}</h2>
            <div className="grid gap-3 md:grid-cols-2">{live.map((r) => { const v = toViva(r); const left = v.roster.length - v.submitted.length; return (
              <div key={r.id} className="min-w-0">
                <TestCard v={v} brief={briefs[r.id]} chapter={r.ncert_chapters?.title} />
                {left > 0 && <a href={waShareLink(`Reminder: please finish the ${r.subject || ""} assessment "${r.title}" by ${fmtDate(r.due_at)}. Open: ${origin}/a/${r.share_code}`)} target="_blank" rel="noreferrer" className="mt-1.5 flex h-10 items-center justify-center gap-2 rounded-[10px] border border-line bg-white text-sm font-bold text-[#a86a04]"><Megaphone className="h-4 w-4" /> Remind {left} on WhatsApp</a>}
              </div>); })}</div></section>}
          {f !== "live" && <section><h2 className="mb-2 text-sm font-extrabold uppercase tracking-wide text-mute">Results · {done.length}</h2>
            <div className="grid gap-3 md:grid-cols-2">{done.map((r) => <TestCard key={r.id} v={toViva(r)} brief={briefs[r.id]} chapter={r.ncert_chapters?.title} />)}</div></section>}
        </>);
      })()}
    </div>
  );
}
