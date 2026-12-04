import { LOCALE, TIME_ZONE } from "./clock";

/** YYYY-MM-DD for a date, in Manila time (used for the practice "today"). */
export function isoDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** "₱48,250.75" — always en-PH, PHP, two decimals. */
export function formatMoney(amount: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** "Jan 15, 2026" — fixed locale and Manila time zone on server and browser alike. */
export function formatDate(d: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}
