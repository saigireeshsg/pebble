"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Settings2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useTeacher } from "@/components/TeacherContext";
import { listPairs } from "@/lib/pairs";
import { Card, PageHeader, Spinner } from "@/components/ui";
import { TopicBadge } from "@/lib/icons";
import { SUBJECTS } from "@/lib/constants";

type P = { classId: string; grade: number; section: string; subject: string; students: number; chapterId: number | null; chapter: string | null };

/** Start a viva from a section: one tap, then the one-screen creator. */
export default function NewViva() {
  const router = useRouter();
  const { teacher } = useTeacher();
  const [pairs, setPairs] = useState<P[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    (async () => {
      const ps = await listPairs();
      const sb = supabase();
      const { data: cc } = await sb.from("course_chapters").select("class_id, chapter_id, status, ncert_chapters(title, subject)").eq("status", "teaching");
      type CC = { class_id: string; chapter_id: number; ncert_chapters: { title: string; subject: string } | null };
      const { data: recent } = await sb.from("assessment_classes").select("class_id, assessments(chapter_id, subject, status, created_at, ncert_chapters(title))");
      type R = { class_id: string; assessments: { chapter_id: number | null; subject: string | null; status: string; created_at: string; ncert_chapters: { title: string } | null } | null };
      setPairs(ps.map((p) => {
        const t = ((cc as unknown as CC[]) || []).find((x) => x.class_id === p.classId && x.ncert_chapters?.subject === p.subject);
        const r = ((recent as unknown as R[]) || []).filter((x) => x.class_id === p.classId && x.assessments?.subject === p.subject && x.assessments.status !== "draft" && x.assessments.chapter_id)
          .sort((a, b) => b.assessments!.created_at.localeCompare(a.assessments!.created_at))[0];
        return { ...p, subject: p.subject || SUBJECTS[0], chapterId: t?.chapter_id ?? r?.assessments?.chapter_id ?? null, chapter: t?.ncert_chapters?.title ?? r?.assessments?.ncert_chapters?.title ?? null };
      }));
    })();
  }, []);
  async function start(p: P) {
    setBusy(p.classId + p.subject);
    const sb = supabase();
    const { data: n } = await sb.from("assessments").insert({ teacher_id: teacher.id, title: p.chapter || "Untitled assessment", grade: p.grade, subject: p.subject, chapter_id: p.chapterId }).select("id").single();
    if (!n) { setBusy(null); return; }
    await sb.from("assessment_classes").insert({ assessment_id: n.id, class_id: p.classId });
    router.push(`/assessments/${n.id}/quick`);
  }
  return (
    <div className="max-w-2xl">
      <PageHeader title="New assessment" subtitle="Which section is it for?" />
      {!pairs ? <Spinner /> : (
        <div className="space-y-3">
          {pairs.map((p) => (
            <button key={p.classId + p.subject} onClick={() => start(p)} disabled={!!busy} className="block w-full text-left">
              <Card className="flex items-center gap-4 p-4 transition hover:border-brand-300">
                <TopicBadge title={p.chapter || p.subject} subject={p.subject} size={48} />
                <div className="flex-1"><p className="text-lg font-extrabold">{p.grade}{p.section} · {p.subject}</p><p className="text-sm text-mute">{p.chapter ? `Teaching: ${p.chapter}` : `${p.students} students`}</p></div>
                {busy === p.classId + p.subject ? <Spinner /> : <ChevronRight className="h-5 w-5 text-mute" />}
              </Card>
            </button>
          ))}
          <Link href="/classes" className="block text-sm font-bold text-brand-600">+ Add another section</Link>
        </div>
      )}
    </div>
  );
}
