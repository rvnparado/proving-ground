/** Deliberate, documented delays (spec §6.3: opt-in difficulty only). */
export const SLOW_USER_DELAY_MS = 2500;
export const MAX_DELAY_MS = 10000;

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Parse a ?delay= value: invalid or negative → fallback, capped at 10 s. */
export function clampDelay(raw: string | null | undefined, fallback: number): number {
  if (raw == null || !/^\d+$/.test(raw.trim())) return fallback;
  return Math.min(Number.parseInt(raw, 10), MAX_DELAY_MS);
}
