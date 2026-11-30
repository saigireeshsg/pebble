"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, KeyRound, Pencil, Plus, Trash2, Upload, TrendingUp, TrendingDown, Minus } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { Avatar, Badge, Button, Card, Empty, Input, Label, Modal, Select, Spinner, Toast, Textarea } from "@/components/ui";
import { CLASS_COLOR_STYLE, DIMENSIONS } from "@/lib/constants";
import type { ClassRow, Student } from "@/lib/types";

type AttemptRow = { student_id: string; started_at: string; assessments: { title: string } | null; attempt_summaries: { overall_score: number | null; dimension_avgs: Record<string, number> | null } | null };

export default function ClassPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [cls, setCls] = useState<ClassRow | null>(null);
  const [students, setStudents] = useState<Student[] | null>(null);
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const tab = "students";
  const [edit, setEdit] = useState<Student | "new" | null>(null);
  const [csv, setCsv] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(null), 2200); };

  const load = useCallback(async () => {
    const sb = supabase();
    const [{ data: c }, { data: s }] = await Promise.all([
      sb.from("classes").select("*").eq("id", id).maybeSingle(),
      sb.from("students").select("*").eq("class_id", id).eq("active", true).order("roll_no"),
    ]);
    setCls(c as ClassRow); setStudents((s as Student[]) || []);
    const ids = (s || []).map((x) => x.id);
    if (ids.length) {
      const { data: a } = await sb.from("attempts").select("student_id, started_at, assessments(title), attempt_summaries(overall_score, dimension_avgs)")
        .in("student_id", ids).eq("status", "submitted").order("started_at");
      setAttempts((a as unknown as AttemptRow[]) || []);
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const progress = useMemo(() => {
    const by: Record<string, AttemptRow[]> = {};
    for (const a of attempts) if (a.attempt_summaries?.overall_score != null) (by[a.student_id] ||= []).push(a);
    return by;
  }, [attempts]);
  const classAvg = useMemo(() => {
    const out: Record<string, number> = {};
    for (const d of DIMENSIONS) {
      const v = attempts.map((a) => a.attempt_summaries?.dimension_avgs?.[d.id]).filter((x): x is number => typeof x === "number");
      if (v.length) out[d.id] = v.reduce((s, x) => s + x, 0) / v.length;
    }
    return out;
  }, [attempts]);

  if (!cls || !students) return <Spinner />;

  async function resetPass(s: Student) {
    if (!confirm(`Reset ${s.name}'s passcode? They will set a new one next time.`)) return;
    await supabase().rpc("teacher_reset_passcode", { p_student: s.id });
    flash("Passcode reset"); load();
  }
  async function removeStudent(s: Student) {
    if (!confirm(`Remove ${s.name} from ${cls!.grade}${cls!.section}? Their past answers are kept.`)) return;
    await supabase().from("students").update({ active: false }).eq("id", s.id);
    flash("Student removed"); load();
  }
  async function deleteClass() {
    if (!confirm(`Delete class ${cls!.grade}${cls!.section} and all its students and answers? This cannot be undone.`)) return;
    await supabase().from("classes").delete().eq("id", cls!.id);
    router.replace("/classes");
  }

  return (
    <div>
      <Link href="/students" className="mb-4 inline-flex items-center gap-1 font-extrabold text-brand-600"><ArrowLeft className="h-4 w-4" /> Students</Link>
      <div className={`mb-6 flex flex-wrap items-end justify-between gap-4 rounded-[2rem] bg-gradient-to-br p-6 text-white ${CLASS_COLOR_STYLE[cls.color] || CLASS_COLOR_STYLE.violet}`}>
        <div><p className="text-5xl font-black">{cls.grade}{cls.section}</p><p className="font-bold text-white/80">{students.length} students{cls.subject ? ` · ${cls.subject}` : ""}</p></div>
        <div className="flex gap-2">
          <button onClick={() => setCsv(true)} className="flex h-11 items-center gap-2 rounded-full bg-white/20 px-4 font-extrabold backdrop-blur hover:bg-white/30"><Upload className="h-4 w-4" /> Import CSV</button>
          <button onClick={() => setEdit("new")} className="flex h-11 items-center gap-2 rounded-full bg-white px-4 font-extrabold text-brand-700"><Plus className="h-4 w-4" /> Add student</button>
        </div>
      </div>

      {tab === "students" && (students.length === 0 ? (
        <Empty emoji="🧒" title="No students yet" text="Add students one by one or import a CSV with roll number, name and parent’s mobile." action={<Button onClick={() => setEdit("new")}>Add student</Button>} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {students.map((s) => (
            <Card key={s.id} className="flex items-center gap-3 p-4">
              <Avatar name={s.name} size={48} />
              <div className="min-w-0 flex-1">
                <Link href={`/classes/${cls.id}/students/${s.id}`} className="block truncate font-extrabold hover:text-brand-600">{s.name}</Link>
                <p className="text-xs font-bold text-ink/50">Roll {s.roll_no} · {s.parent_phone.replace(/(\d{5})(\d{5})/, "$1 $2")}</p>
                <div className="mt-1">{s.passcode_hash ? <Badge tone="green">Passcode set</Badge> : <Badge tone="amber">Not logged in yet</Badge>}</div>
              </div>
              <div className="flex flex-col gap-1">
                <IconBtn label="Edit" onClick={() => setEdit(s)}><Pencil className="h-4 w-4" /></IconBtn>
                <IconBtn label="Reset passcode" onClick={() => resetPass(s)}><KeyRound className="h-4 w-4" /></IconBtn>
                <IconBtn label="Remove" onClick={() => removeStudent(s)}><Trash2 className="h-4 w-4" /></IconBtn>
              </div>
            </Card>
          ))}
        </div>
      ))}


      <div className="mt-10 border-t-2 border-brand-100 pt-6"><Button variant="danger" size="sm" onClick={deleteClass}><Trash2 className="h-4 w-4" /> Delete class</Button></div>

      <StudentModal student={edit} classId={cls.id} onClose={() => setEdit(null)} onSaved={(t) => { setEdit(null); flash(t); load(); }} />
      <CsvModal open={csv} classId={cls.id} existing={students} onClose={() => setCsv(false)} onDone={(n) => { setCsv(false); flash(`${n} students imported`); load(); }} />
      <Toast text={toast} />
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button aria-label={label} title={label} onClick={onClick} className="grid h-8 w-8 place-items-center rounded-full text-ink/40 hover:bg-brand-50 hover:text-brand-600">{children}</button>;
}

function StudentModal({ student, classId, onClose, onSaved }: { student: Student | "new" | null; classId: string; onClose: () => void; onSaved: (t: string) => void }) {
  const s = student && student !== "new" ? student : null;
  const [roll, setRoll] = useState(""); const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [lang, setLang] = useState("English");
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { setRoll(s?.roll_no || ""); setName(s?.name || ""); setPhone(s?.parent_phone || ""); setLang(s?.language || "English"); setErr(null); }, [student]); // eslint-disable-line react-hooks/exhaustive-deps
  async function save() {
    const p = phone.replace(/\D/g, "").slice(-10);
    if (p.length !== 10) { setErr("Enter a 10-digit mobile number."); return; }
    setBusy(true); setErr(null);
    const row = { class_id: classId, roll_no: roll.trim(), name: name.trim(), parent_phone: p, language: lang };
    const { error } = s ? await supabase().from("students").update(row).eq("id", s.id) : await supabase().from("students").insert(row);
    setBusy(false);
    if (error) setErr(error.message.includes("duplicate") ? `Roll number ${roll} is already used in this class.` : error.message);
    else onSaved(s ? "Student updated" : "Student added");
  }
  return (
    <Modal open={!!student} onClose={onClose} title={s ? "Edit student" : "Add a student"}>
      <div className="space-y-4">
        <div className="grid grid-cols-[100px_1fr] gap-3">
          <label><Label>Roll no.</Label><Input value={roll} onChange={(e) => setRoll(e.target.value)} placeholder="12" /></label>
          <label><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Aarav Reddy" /></label>
        </div>
        <label className="block"><Label hint="used to log in">Parent&apos;s mobile</Label><Input inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" /></label>
        <label className="block"><Label>Language at home</Label>
          <Select value={lang} onChange={(e) => setLang(e.target.value)}>{["English", "Telugu", "Hindi", "Tamil", "Kannada", "Marathi", "Other"].map((l) => <option key={l}>{l}</option>)}</Select>
        </label>
        {err && <p className="text-sm font-bold text-rose-600">{err}</p>}
        <Button className="w-full" size="lg" onClick={save} loading={busy} disabled={!roll.trim() || !name.trim()}>{s ? "Save" : "Add student"}</Button>
      </div>
    </Modal>
  );
}

type CsvRow = { roll_no: string; name: string; parent_phone: string; language: string; error?: string };
function parseCsv(text: string, existing: Student[]): CsvRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const head = lines[0].toLowerCase();
  const hasHeader = head.includes("name") || head.includes("roll");
  const seen = new Set(existing.map((s) => s.roll_no));
  return (hasHeader ? lines.slice(1) : lines).map((l) => {
    const [roll = "", name = "", phone = "", language = "English"] = l.split(",").map((x) => x.trim().replace(/^"|"$/g, ""));
    const p = phone.replace(/\D/g, "").slice(-10);
    let error: string | undefined;
    if (!roll || !name) error = "Missing roll or name";
    else if (p.length !== 10) error = "Phone must be 10 digits";
    else if (seen.has(roll)) error = "Roll number already used";
    seen.add(roll);
    return { roll_no: roll, name, parent_phone: p, language: language || "English", error };
  });
}

function CsvModal({ open, classId, existing, onClose, onDone }: { open: boolean; classId: string; existing: Student[]; onClose: () => void; onDone: (n: number) => void }) {
  const [text, setText] = useState(""); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const rows = useMemo(() => parseCsv(text, existing), [text, existing]);
  const good = rows.filter((r) => !r.error);
  async function onFile(f: File) { setText(await f.text()); }
  async function importRows() {
    setBusy(true); setErr(null);
    const { error } = await supabase().from("students").insert(good.map((r) => ({ class_id: classId, roll_no: r.roll_no, name: r.name, parent_phone: r.parent_phone, language: r.language })));
    setBusy(false);
    if (error) setErr(error.message); else { setText(""); onDone(good.length); }
  }
  return (
    <Modal open={open} onClose={onClose} title="Import students" wide>
      <p className="mb-3 text-sm font-semibold text-ink/60">Columns: <b>roll_no, name, parent_phone, language</b> (language optional). Upload a .csv file or paste rows.</p>
      <label className="mb-3 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 font-extrabold text-brand-600">
        <Upload className="h-4 w-4" /> Choose CSV file
        <input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      </label>
      <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={"roll_no,name,parent_phone,language\n1,Aarav Reddy,9876543210,Telugu"} className="font-mono text-sm" />
      {rows.length > 0 && (
        <div className="mt-4 max-h-60 overflow-y-auto rounded-2xl border-2 border-brand-50">
          {rows.map((r, i) => (
            <div key={i} className={`flex items-center justify-between px-4 py-2 text-sm font-bold ${r.error ? "bg-rose-50 text-rose-600" : ""}`}>
              <span>{r.roll_no} · {r.name} · {r.parent_phone}</span><span>{r.error || "✓"}</span>
            </div>
          ))}
        </div>
      )}
      {err && <p className="mt-3 text-sm font-bold text-rose-600">{err}</p>}
      <Button className="mt-4 w-full" size="lg" disabled={!good.length} loading={busy} onClick={importRows}>Import {good.length} student{good.length === 1 ? "" : "s"}</Button>
    </Modal>
  );
}
