"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Sun, ClipboardList, LayoutGrid, UserRound, Plus } from "lucide-react";
import { Logo } from "./Logo";
import { TeacherAvatar as Avatar } from "./ui";
import { useTeacher } from "./TeacherContext";

const NAV = [
  { href: "/home", label: "Home", icon: Sun },
  { href: "/assessments", label: "Assessments", icon: ClipboardList },
  { href: "/students", label: "Students", icon: LayoutGrid },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { teacher } = useTeacher();
  const active = (h: string) => path === h || path.startsWith(h + "/") || (h === "/students" && path.startsWith("/classes"));
  return (
    <div className="min-h-screen pb-24 md:pb-0 md:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-white px-4 py-6 md:flex">
        <Link href="/home" className="px-2"><Logo small /></Link>
        <Link href="/assessments/new" className="mt-8 flex h-11 items-center justify-center gap-2 rounded-[10px] bg-brand-500 font-bold text-white hover:bg-brand-600">
          <Plus className="h-5 w-5" strokeWidth={2.5} /> New assessment
        </Link>
        <nav className="mt-6 flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={clsx("flex items-center gap-3 rounded-[10px] px-3 py-2.5 font-semibold transition",
              active(href) ? "bg-brand-50 text-brand-600" : "text-ink hover:bg-canvas")}>
              <Icon className="h-5 w-5" strokeWidth={2.4} /> {label}
            </Link>
          ))}
        </nav>
        <Link href="/profile" className="mt-auto flex items-center gap-3 rounded-2xl p-2 hover:bg-brand-50">
          <Avatar name={teacher.name || teacher.email} size={40} />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold">{teacher.name || "Teacher"}</p>
            <p className="truncate text-xs font-semibold text-ink/50">{teacher.school || teacher.email}</p>
          </div>
        </Link>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white/90 px-4 py-3 backdrop-blur md:hidden">
        <Logo small />
        <Link href="/profile" aria-label="Profile"><Avatar name={teacher.name || teacher.email} size={36} /></Link>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-10">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 md:hidden">
        {NAV.slice(0, 2).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={clsx("flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-extrabold", active(href) ? "text-brand-600" : "text-ink/50")}>
            <Icon className="h-6 w-6" strokeWidth={2.4} />{label}
          </Link>
        ))}
        <Link href="/assessments/new" aria-label="New assessment" className="-mt-6 mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-500 text-white shadow-lg">
          <Plus className="h-7 w-7" strokeWidth={3} />
        </Link>
        {NAV.slice(2).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={clsx("flex flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-extrabold", active(href) ? "text-brand-600" : "text-ink/50")}>
            <Icon className="h-6 w-6" strokeWidth={2.4} />{label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
