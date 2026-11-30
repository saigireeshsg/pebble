"use client";
import { useState } from "react";
import clsx from "clsx";
import { ArrowLeft, Delete, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { setStudent } from "@/lib/student";
import { Avatar, Button } from "./ui";

type Profile = { id: string; name: string; class_label: string; has_passcode: boolean };

export function StudentLogin({ code, onDone }: { code?: string; onDone: () => void }) {
  const [step, setStep] = useState<"phone" | "pick" | "pin">("phone");
  const [phone, setPhone] = useState("");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [who, setWho] = useState<Profile | null>(null);
  const [pin, setPin] = useState("");
  const [pin1, setPin1] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const digits = phone.replace(/\D/g, "").slice(-10); // accepts +91, 0 prefix, spaces, dashes

  async function findProfiles() {
    setErr(null); setBusy(true);
    const { data, error } = await supabase().rpc("student_lookup", { p_phone: digits, p_code: code || null });
    setBusy(false);
    if (error) { setErr("Something went wrong. Please try again."); return; }
    const list = (data as Profile[]) || [];
    if (!list.length) { setErr(code ? "No student with this number is in a class for this assessment. Check the number, or ask your teacher." : "We couldn't find a student with this number. Ask your teacher to add you."); return; }
    setProfiles(list);
    if (list.length === 1) { setWho(list[0]); setStep("pin"); } else setStep("pick");
  }

  async function submitPin(p: string) {
    if (!who) return;
    if (!who.has_passcode && pin1 === null) { setPin1(p); setPin(""); return; }
    if (!who.has_passcode && pin1 !== p) { setErr("The two passcodes don't match. Let's try again."); setPin1(null); setPin(""); return; }
    if (!who.has_passcode && !consent) { setErr("A parent needs to tick the permission box first."); setPin(""); setPin1(null); return; }
    setBusy(true); setErr(null);
    const { data, error } = await supabase().rpc("student_login", { p_student_id: who.id, p_phone: digits, p_passcode: p, p_consent: consent });
    setBusy(false);
    const r = data as { ok: boolean; token?: string; error?: string } | null;
    if (error || !r?.ok) {
      setPin("");
      setErr(r?.error === "wrong_passcode" ? "That passcode isn't right. Try again." : r?.error === "locked" ? "Too many tries. Please wait 15 minutes, or ask your teacher to reset it." : "Couldn't log in. Please try again.");
      return;
    }
    setStudent({ token: r.token!, name: who.name, phone: digits });
    onDone();
  }

  function press(d: string) {
    if (busy) return;
    const n = (pin + d).slice(0, 4);
    setPin(n); setErr(null);
    if (n.length === 4) setTimeout(() => submitPin(n), 120);
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      {step === "phone" && (
        <div className="animate-pop">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-100 text-4xl">📱</div>
          <h1 className="mt-4 text-center text-2xl font-black">Parent&apos;s mobile number</h1>
          <p className="mt-1 text-center font-semibold text-ink/50">The number your teacher has for your family.</p>
          <div className="mt-6 flex items-center gap-2 rounded-2xl border-2 border-brand-200 bg-white px-4 focus-within:border-brand-500">
            <span className="font-extrabold text-ink/40">+91</span>
            <input autoFocus inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d +-]/g, "").slice(0, 16))} type="tel" autoComplete="tel" placeholder="98765 43210" aria-label="Parent's mobile number"
              className="h-16 min-w-0 flex-1 bg-transparent text-2xl font-black tracking-wider outline-none placeholder:text-ink/20" />
          </div>
          {err && <p role="alert" className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600">{err}</p>}
          <Button size="lg" className="mt-5 w-full" disabled={digits.length !== 10} loading={busy} onClick={findProfiles}>Continue</Button>
        </div>
      )}

      {step === "pick" && (
        <div className="animate-pop">
          <button onClick={() => setStep("phone")} className="mb-4 flex items-center gap-1 font-extrabold text-brand-600"><ArrowLeft className="h-4 w-4" /> Back</button>
          <h1 className="text-2xl font-black">Who is answering?</h1>
          <div className="mt-5 space-y-3">
            {profiles.map((p) => (
              <button key={p.id} onClick={() => { setWho(p); setStep("pin"); setPin(""); setPin1(null); setErr(null); }} className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-[0_2px_0_0_#e7e2f7] ring-2 ring-transparent hover:ring-brand-300">
                <Avatar name={p.name} size={56} /><div><p className="text-lg font-extrabold">{p.name}</p><p className="font-bold text-ink/50">Class {p.class_label}</p></div>
              </button>
            ))}
          </div>
        </div>
      )}

      {step === "pin" && who && (
        <div className="animate-pop">
          <button onClick={() => { setStep(profiles.length > 1 ? "pick" : "phone"); setPin(""); setPin1(null); setErr(null); }} className="mb-4 flex items-center gap-1 font-extrabold text-brand-600"><ArrowLeft className="h-4 w-4" /> Back</button>
          <div className="flex flex-col items-center">
            <Avatar name={who.name} size={72} />
            <p className="mt-2 text-xl font-black">Hi {who.name.split(" ")[0]}!</p>
            <p className="font-bold text-ink/50">{who.has_passcode ? "Enter your 4-digit passcode" : pin1 === null ? "Create a 4-digit passcode" : "Type it once more to confirm"}</p>
          </div>
          {!who.has_passcode && pin1 === null && (
            <label className="mt-4 flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm font-bold text-ink/70">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 accent-brand-500" />
              <span><ShieldCheck className="mr-1 inline h-4 w-4 text-amber-600" />Parent: I allow my child&apos;s voice to be recorded for school assessment. Only the teacher can listen.</span>
            </label>
          )}
          <div className="mt-6 flex justify-center gap-3" aria-label="Passcode">
            {[0, 1, 2, 3].map((i) => <span key={i} className={clsx("h-5 w-5 rounded-full transition", i < pin.length ? "scale-110 bg-brand-500" : "bg-brand-100")} />)}
          </div>
          {err && <p role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-center text-sm font-bold text-rose-600">{err}</p>}
          <div className="mt-6 grid grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k) => k === "" ? <span key="blank" /> : (
              <button key={k} onClick={() => (k === "del" ? setPin(pin.slice(0, -1)) : press(k))} aria-label={k === "del" ? "Delete" : k}
                className="grid h-16 place-items-center rounded-2xl bg-white text-2xl font-black shadow-[0_3px_0_0_#e7e2f7] active:translate-y-0.5 active:shadow-none">
                {k === "del" ? <Delete className="h-6 w-6 text-ink/50" /> : k}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
