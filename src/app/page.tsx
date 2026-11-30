"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getStudent } from "@/lib/student";

export default function Index() {
  const router = useRouter();
  useEffect(() => {
    supabase().auth.getSession().then(({ data }) => router.replace(data.session ? "/home" : getStudent() ? "/s" : "/login"));
  }, [router]);
  return <div className="grid min-h-screen place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" /></div>;
}
