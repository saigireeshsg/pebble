/**
 * Public settings. Both values are safe to ship: the URL and the *publishable* key are sent to every
 * browser anyway, and row-level security protects the data. They default to the hosted demo project
 * so `docker compose up` works with no .env file. Point them at your own Supabase project in .env.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://bjjbrboyzynvdjljpkmk.supabase.co";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_VsXm7ntyiX_h7MiMamN2Sg_2J8Kz3g0";
