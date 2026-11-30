"use client";
import clsx from "clsx";
import { Loader2, X } from "lucide-react";
import { alienSvg, Mood } from "./Alien";
import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes, useEffect } from "react";

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "success";
export function Button({ variant = "primary", size = "md", loading, className, children, ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg"; loading?: boolean }) {
  return (
    <button
      {...p}
      disabled={p.disabled || loading}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-[10px] font-bold transition active:scale-[.98] disabled:opacity-50",
        size === "sm" && "h-9 px-4 text-sm",
        size === "md" && "h-11 px-5 text-[15px]",
        size === "lg" && "h-14 px-7 text-lg",
        variant === "primary" && "bg-brand-500 text-white hover:bg-brand-600",
        variant === "success" && "bg-[#14a06b] text-white hover:bg-emerald-700",
        variant === "secondary" && "border border-line bg-white text-ink hover:bg-canvas",
        variant === "ghost" && "text-brand-700 hover:bg-brand-50",
        variant === "danger" && "border border-rose-200 bg-white text-rose-600 hover:bg-rose-50",
        className,
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ className, children, ...p }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={clsx("rounded-[14px] border border-line bg-white p-5", className)}>{children}</div>;
}

export function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1.5 block text-sm font-bold text-ink/80">
      {children} {hint && <span className="font-semibold text-ink/40">· {hint}</span>}
    </span>
  );
}

const field = "w-full rounded-[10px] border border-line bg-white px-4 text-[16px] font-semibold text-ink placeholder:font-medium placeholder:text-ink/30 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100";
export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={clsx(field, "h-12", className)} />;
}
export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={clsx(field, "py-3 leading-snug", className)} />;
}
export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={clsx(field, "h-12 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%237650f7%22 stroke-width=%223%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_1rem_center] bg-no-repeat pr-10", className)}>{children}</select>;
}

export function Badge({ tone = "slate", children, className }: { tone?: "slate" | "brand" | "green" | "amber" | "rose" | "sky"; children: ReactNode; className?: string }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600", brand: "bg-brand-100 text-brand-700", green: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700", rose: "bg-rose-100 text-rose-700", sky: "bg-sky-100 text-sky-700",
  };
  return <span className={clsx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold", tones[tone], className)}>{children}</span>;
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-brand-500">
      <Loader2 className="h-6 w-6 animate-spin" /> {label && <span className="font-bold">{label}</span>}
    </div>
  );
}

export function Empty({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-brand-200 bg-white/60 px-6 py-10 text-center">
      <div className="mb-3 grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-3xl">{emoji}</div>
      <p className="text-lg font-extrabold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm font-semibold text-ink/50">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={clsx("animate-pop max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl", wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{title}</h2>
          <button aria-label="Close" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-700"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const avCache = new Map<string, string>();
/** Friendly alien avatar (from the SIYA growth partner demo), generated locally from the name. */
export function Avatar({ name, size = 40, ring, mood }: { name: string; size?: number; ring?: string; mood?: Mood }) {
  const key = `${name}|${ring || ""}|${mood ?? 1}`;
  let svg = avCache.get(key);
  if (!svg) { svg = alienSvg(name || "?", 50, { ring: ring || null, mood }); avCache.set(key, svg); }
  return <span title={name} className="inline-grid shrink-0 place-items-center [&>svg]:h-full [&>svg]:w-full" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** Teachers get a plain, professional monogram instead of a cartoon. */
export function TeacherAvatar({ name, size = 40 }: { name: string; size?: number }) {
  const ini = (name || "?").split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return <span title={name} className="inline-grid shrink-0 place-items-center rounded-full bg-[#2b2a4a] font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.38 }}>{ini}</span>;
}

export function Chip({ active, onClick, children, className }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick}
      className={clsx("rounded-[10px] border px-4 py-2.5 text-left text-sm font-bold transition",
        active ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-white text-ink/70 hover:border-brand-200", className)}>
      {children}
    </button>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 font-semibold text-ink/50">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Toast({ text, tone = "brand" }: { text: string | null; tone?: "brand" | "rose" }) {
  if (!text) return null;
  return <div className={clsx("animate-pop fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full px-5 py-3 text-sm font-bold text-white shadow-lg sm:bottom-6", tone === "rose" ? "bg-rose-500" : "bg-ink")}>{text}</div>;
}
