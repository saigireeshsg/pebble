export const CLUE_COST = 2;
export const FULL = 10;
/** What a practice question is worth after `sec` seconds: 10 coins, minus 1 every 10 s after the first 30, never below 2. */
export function worth(sec: number) { return Math.max(2, FULL - Math.floor(Math.max(0, sec - 30) / 10)); }
