"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getStudent, setStudent } from "@/lib/student";
import { StudentLogin } from "@/components/StudentLogin";
import { Logo } from "@/components/Logo";

export default function OpenLink() {
  const { code } = useParams<{ code: string }>();
  const router = useRouter();
  const [needLogin, setNeedLogin] = useState(false);
  useEffect(() => {
    const s = getStudent();
    if (!s) { setNeedLogin(true); return; }
    supabase().rpc("student_open", { p_token: s.token, p_code: code }).then(({ data, error }) => {
      if (error) { setStudent(null); setNeedLogin(true); return; }
      if ((data as { ok: boolean }).ok) router.replace(`/s/viva/${code}`);
      else setNeedLogin(true); // logged in as someone not assigned: let them switch
    });
  }, [code, router]);
  return (
    <div className="min-h-screen px-5 py-6">
      <div className="mb-8 flex justify-center"><Logo small /></div>
      {needLogin ? <StudentLogin code={code} onDone={() => router.replace(`/s/viva/${code}`)} /> : <div className="mt-20 flex justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" /></div>}
    </div>
  );
}
