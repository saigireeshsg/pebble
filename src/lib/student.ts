"use client";
const KEY = "pebble-student";
export type StudentSession = { token: string; name: string; phone: string };
export function getStudent(): StudentSession | null {
  try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
}
export function setStudent(s: StudentSession | null) {
  try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch { /* private mode */ }
}
