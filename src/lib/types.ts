export type ClassRow = { id: string; grade: number; section: string; subject: string | null; color: string; created_at: string };
export type Student = { id: string; class_id: string; roll_no: string; name: string; parent_phone: string; language: string; passcode_hash: string | null; active: boolean };
export type Question = {
  id?: string; ord: number; text: string; teacher_audio_url?: string | null; image_url?: string | null;
  bloom_level?: string | null; skill?: string | null; difficulty?: string | null; time_limit_sec: number;
  key_points: string[]; misconceptions: string[]; scoring_guide?: string | null; image_brief?: string | null;
};
export type Assessment = {
  id: string; title: string; grade: number | null; subject: string | null; chapter_id: number | null; topic: string | null;
  type: string | null; opens_at: string | null; due_at: string | null; share_code: string | null; status: "draft" | "published" | "closed";
  leaderboard_on: boolean; results_released_at: string | null; brief: Record<string, unknown>; created_at: string; parent_assessment_id?: string | null;
};
export type Brief = {
  grade?: number | null; subject?: string | null; chapter?: string | null; topic?: string | null; type?: string | null;
  skill_focus?: string | null; difficulty?: string | null; num_questions?: number | null; include_diagram?: boolean | null; notes?: string[];
};
