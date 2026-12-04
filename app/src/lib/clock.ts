/**
 * The practice clock. With `?now=2026-01-15` (persisted as the pg_now cookie)
 * every date on the site is computed from that day, at noon Manila time, so
 * tests see the same dates on any machine and in CI.
 */
export const TIME_ZONE = "Asia/Manila";
export const LOCALE = "en-PH";

export function getNow(nowCookie: string | undefined): Date {
  if (nowCookie && /^\d{4}-\d{2}-\d{2}$/.test(nowCookie)) {
    const d = new Date(`${nowCookie}T12:00:00+08:00`);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date();
}
