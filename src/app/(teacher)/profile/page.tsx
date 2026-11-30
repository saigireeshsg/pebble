"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useTeacher } from "@/components/TeacherContext";
import { TeacherAvatar, Button, Card, Input, Label, PageHeader, Toast } from "@/components/ui";

export default function Profile() {
  const { teacher, reload } = useTeacher();
  const router = useRouter();
  const [name, setName] = useState(teacher.name);
  const [school, setSchool] = useState(teacher.school);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await supabase().from("teachers").update({ name: name.trim(), school: school.trim() }).eq("id", teacher.id);
    await reload();
    setBusy(false);
    setToast("Profile saved");
    setTimeout(() => setToast(null), 2000);
  }
  async function signOut() {
    await supabase().auth.signOut();
    router.replace("/login?as=teacher");
  }

  return (
    <div className="max-w-xl">
      <PageHeader title="Profile" subtitle="Your details appear on assessments you share." />
      <Card>
        <div className="mb-6 flex items-center gap-4">
          <TeacherAvatar name={name || teacher.email} size={64} />
          <div><p className="text-xl font-extrabold">{name || "Teacher"}</p><p className="font-semibold text-ink/50">{teacher.email}</p></div>
        </div>
        <form onSubmit={save} className="space-y-4">
          <label className="block"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></label>
          <label className="block"><Label>School</Label><Input value={school} onChange={(e) => setSchool(e.target.value)} /></label>
          <label className="block"><Label>Email</Label><Input value={teacher.email} disabled className="bg-brand-50/50" /></label>
          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" loading={busy}>Save changes</Button>
            <Button type="button" variant="danger" onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</Button>
          </div>
        </form>
      </Card>
      <Toast text={toast} />
    </div>
  );
}
