/** Pebble: two stacked, balanced stones. A small child (top) supported by a steady base. */
export function PebbleMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#7c5cff" />
      <path d="M8 27.5c0-4.6 5.4-7.5 12.4-7.5S32 22.6 32 27c0 4.2-5 6.5-11.8 6.5S8 31.6 8 27.5Z" fill="#fff" />
      <path d="M13.5 14.6c0-3 2.9-5.1 6.6-5.1 3.9 0 6.4 2 6.4 4.8 0 2.9-2.9 4.6-6.6 4.6s-6.4-1.5-6.4-4.3Z" fill="#cfc3ff" />
      <circle cx="17.6" cy="13.9" r="1.1" fill="#7c5cff" /><circle cx="22.4" cy="13.9" r="1.1" fill="#7c5cff" />
    </svg>
  );
}
export function Logo({ small, light }: { small?: boolean; light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <PebbleMark size={small ? 36 : 44} />
      <span className={`font-extrabold tracking-tight ${light ? "text-white" : "text-ink"} ${small ? "text-xl" : "text-2xl"}`}>pebble<span className={light ? "text-white/70" : "text-brand-500"}>.ai</span></span>
    </div>
  );
}
