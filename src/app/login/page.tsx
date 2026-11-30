"use client";
import { useEffect, useState } from "react";
import { StudentLogin } from "@/components/StudentLogin";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Logo } from "@/components/Logo";
import { Button, Input, Label } from "@/components/ui";

const ERRORS: Record<string, string> = {
  invalid_email: "That email doesn't look right.",
  weak_password: "Use at least 8 characters for your password.",
  email_taken: "An account with this email already exists. Sign in instead.",
  "Invalid login credentials": "Email or password is incorrect.",
};

// Public demo accounts, shown on purpose so judges and visitors can try the app.
const DEMO = { email: "priya30@gmail.com", password: "Teach1234!", phone: "98765 43210", pin: "2468" };

function DemoLogins({ who, onTeacher }: { who: "teacher" | "student"; onTeacher: () => void }) {
  return (
    <div className="mt-6 rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-4 text-sm">
      <p className="font-extrabold text-brand-700">Try the demo</p>
      {who === "teacher" ? (
        <>
          <p className="mt-1 font-semibold text-ink/70">Email <b className="select-all text-ink">{DEMO.email}</b><br />Password <b className="select-all text-ink">{DEMO.password}</b></p>
          <button type="button" onClick={onTeacher} className="mt-3 h-10 w-full rounded-xl bg-white text-sm font-extrabold text-brand-700 shadow-sm">Fill demo teacher login</button>
        </>
      ) : (
        <p className="mt-1 font-semibold text-ink/70">Parent's number <b className="select-all text-ink">{DEMO.phone}</b><br />Pick <b className="text-ink">Diya</b> or <b className="text-ink">Aarav</b>, PIN <b className="select-all text-ink">{DEMO.pin}</b></p>
      )}
    </div>
  );
}

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [who, setWho] = useState<"teacher" | "student">("teacher");
  useEffect(() => { if (new URLSearchParams(location.search).get("as") === "student") setWho("student"); }, []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [school, setSchool] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const sb = supabase();
    try {
      if (mode === "signup") {
        const { error } = await sb.rpc("teacher_sign_up", { p_email: email, p_password: password, p_name: name.trim(), p_school: school.trim() });
        if (error) throw new Error(error.message);
      }
      const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw new Error(error.message);
      router.replace("/home");
    } catch (e) {
      const m = (e as Error).message;
      setErr(ERRORS[m] || Object.entries(ERRORS).find(([k]) => m.includes(k))?.[1] || m);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-500 via-brand-600 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Logo light />
        <div>
          <p className="text-5xl font-black leading-tight">Hear how every<br />student thinks.</p>
          <p className="mt-4 max-w-md text-lg font-semibold text-white/80">Set a voice assessment in minutes. Students answer by speaking. You get clear reports on reasoning, clarity and confidence.</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[["🎙️", "Students speak"], ["✨", "AI listens & scores"], ["📊", "You see who needs help"]].map(([e, t]) => (
            <div key={t} className="rounded-3xl bg-white/15 p-4 backdrop-blur"><div className="text-3xl">{e}</div><p className="mt-2 font-extrabold">{t}</p></div>
          ))}
        </div>
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10" />
      </div>

      <div className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <Logo />
          <div className="mt-6 grid grid-cols-2 rounded-[12px] border border-line bg-white p-1" role="tablist">
            {([["teacher", "I'm a teacher"], ["student", "I'm a student"]] as const).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={who === k} onClick={() => setWho(k)} className={`h-11 rounded-[9px] text-sm font-extrabold ${who === k ? "bg-ink text-white" : "text-mute"}`}>{l}</button>
            ))}
          </div>
          {who === "student" ? <div className="mt-6"><StudentLogin onDone={() => router.push("/s")} /></div> : (
        <form onSubmit={submit}>
          <h1 className="mt-6 text-3xl font-black">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-1 font-semibold text-ink/50">{mode === "signin" ? "Sign in to your teacher account." : "Free for teachers. Takes 30 seconds."}</p>

          <div className="mt-6 grid grid-cols-2 rounded-full bg-brand-50 p-1">
            {(["signin", "signup"] as const).map((m) => (
              <button key={m} type="button" onClick={() => { setMode(m); setErr(null); }}
                className={`h-10 rounded-full text-sm font-extrabold transition ${mode === m ? "bg-white text-brand-700 shadow" : "text-ink/50"}`}>
                {m === "signin" ? "Sign in" : "Sign up"}
              </button>
            ))}
          </div>

          <div className="mt-6 space-y-4">
            {mode === "signup" && (
              <>
                <label className="block"><Label>Your name</Label><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Priya Sharma" autoComplete="name" /></label>
                <label className="block"><Label hint="optional">School</Label><Input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="Sunrise Public School" /></label>
              </>
            )}
            <label className="block"><Label>Email</Label><Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@school.in" autoComplete="email" /></label>
            <label className="block">
              <Label>Password</Label>
              <div className="relative">
                <Input required type={show ? "text" : "password"} minLength={mode === "signup" ? 8 : undefined} value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"} className="pr-12" />
                <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink/40">
                  {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </label>
          </div>

          {err && <p role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600">{err}</p>}

          <Button type="submit" size="lg" loading={busy} className="mt-6 w-full">{mode === "signin" ? "Sign in" : "Create account"}</Button>
        </form>)}
          <DemoLogins who={who} onTeacher={() => { setMode("signin"); setEmail(DEMO.email); setPassword(DEMO.password); setErr(null); }} />
        </div>
      </div>
    </div>
  );
}
