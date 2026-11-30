"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export type Teacher = { id: string; name: string; school: string; email: string };
const Ctx = createContext<{ teacher: Teacher; reload: () => Promise<void> } | null>(null);

export function TeacherProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const load = useCallback(async () => {
    const sb = supabase();
    const { data } = await sb.auth.getSession();
    const user = data.session?.user;
    if (!user) { router.replace("/login"); return; }
    let { data: row } = await sb.from("teachers").select("*").eq("id", user.id).maybeSingle();
    if (!row) {
      const meta = user.user_metadata || {};
      ({ data: row } = await sb.from("teachers").insert({ id: user.id, email: user.email, name: meta.name || "", school: meta.school || "" }).select().single());
    }
    setTeacher(row as Teacher);
  }, [router]);
  useEffect(() => { load(); }, [load]);
  if (!teacher) return <div className="grid min-h-screen place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" /></div>;
  return <Ctx.Provider value={{ teacher, reload: load }}>{children}</Ctx.Provider>;
}

export function useTeacher() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTeacher outside provider");
  return c;
}
