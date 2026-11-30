"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useTeacher } from "@/components/TeacherContext";
import { Button, Card, Chip, Empty, Input, Label, Modal, PageHeader, Select, Spinner } from "@/components/ui";
import { CLASS_COLORS, CLASS_COLOR_STYLE, SUBJECTS } from "@/lib/constants";

type Row = { id: string; grade: number; section: string; subject: string | null; color: string; students: { count: number }[] };

export default function Classes() {
  const { teacher } = useTeacher();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [open, setOpen] = useState(false);
  const load = () => supabase().from("classes").select("id,grade,section,subject,color,students(count)").order("grade").order("section")
    .then(({ data }) => setRows((data as Row[]) || []));
  useEffect(() => { load(); }, []);

  return (
    <div>
      <PageHeader title="Sections" subtitle="Open a section to see how it is doing and what to do next." action={<Button onClick={() => setOpen(true)}><Plus className="h-5 w-5" /> Add section</Button>} />
      {!rows ? <Spinner /> : rows.length === 0 ? (
        <Empty emoji="🏫" title="Add your first class" text="Create a section like 7B, then add students with their parent's mobile number." action={<Button onClick={() => setOpen(true)}>Add class</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((c) => (
            <Link key={c.id} href={`/classes/${c.id}`}>
              <Card className="flex items-center gap-4 transition hover:border-brand-300">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-[12px] bg-brand-50 text-xl font-extrabold text-brand-600">{c.grade}{c.section}</div>
                <div className="flex-1"><p className="text-lg font-extrabold">Class {c.grade}{c.section}</p><p className="text-sm text-mute">{c.students[0]?.count || 0} students{c.subject ? ` · ${c.subject}` : ""}</p></div>
                <span className="text-sm font-bold text-brand-600">Open →</span>
              </Card>
            </Link>
          ))}
        </div>
      )}
      <NewClassModal open={open} onClose={() => setOpen(false)} teacherId={teacher.id} onCreated={() => { setOpen(false); load(); }} />
    </div>
  );
}

function NewClassModal({ open, onClose, teacherId, onCreated }: { open: boolean; onClose: () => void; teacherId: string; onCreated: () => void }) {
  const [grade, setGrade] = useState(7);
  const [section, setSection] = useState("A");
  const [subject, setSubject] = useState<string>("");
  const [color, setColor] = useState<string>("violet");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function create() {
    setBusy(true); setErr(null);
    const { error } = await supabase().from("classes").insert({ teacher_id: teacherId, grade, section: section.trim().toUpperCase(), subject: subject || null, color });
    setBusy(false);
    if (error) setErr(error.message.includes("duplicate") ? `You already have ${grade}${section.toUpperCase()}.` : error.message);
    else onCreated();
  }
  return (
    <Modal open={open} onClose={onClose} title="Add a class">
      <div className="space-y-4">
        <div>
          <Label>Grade</Label>
          <div className="grid grid-cols-3 gap-2">{[6, 7, 8].map((g) => <Chip key={g} active={grade === g} onClick={() => setGrade(g)} className="text-center text-lg">Grade {g}</Chip>)}</div>
        </div>
        <label className="block"><Label>Section</Label><Input value={section} onChange={(e) => setSection(e.target.value)} maxLength={4} placeholder="A" /></label>
        <label className="block"><Label hint="optional">Subject you teach them</Label>
          <Select value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">Any subject</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</Select>
        </label>
        <div>
          <Label>Colour</Label>
          <div className="flex gap-2">{CLASS_COLORS.map((c) => (
            <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={`h-10 w-10 rounded-full bg-gradient-to-br ${CLASS_COLOR_STYLE[c]} ${color === c ? "ring-4 ring-brand-300 ring-offset-2" : ""}`} />
          ))}</div>
        </div>
        <div className="rounded-3xl bg-brand-50 p-4 text-center"><p className="text-sm font-bold text-ink/50">Preview</p><p className="text-4xl font-black text-brand-700">{grade}{section.toUpperCase() || "?"}</p></div>
        {err && <p className="text-sm font-bold text-rose-600">{err}</p>}
        <Button className="w-full" size="lg" onClick={create} loading={busy} disabled={!section.trim()}>Create class</Button>
      </div>
    </Modal>
  );
}
