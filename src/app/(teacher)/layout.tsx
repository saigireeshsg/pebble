"use client";
import { TeacherProvider } from "@/components/TeacherContext";
import { AppShell } from "@/components/AppShell";

export default function TeacherLayout({ children }: { children: React.ReactNode }) {
  return (
    <TeacherProvider>
      <AppShell>{children}</AppShell>
    </TeacherProvider>
  );
}
