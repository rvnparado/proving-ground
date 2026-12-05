/**
 * Practice preferences carried in cookies so they survive navigation.
 * Shared by the proxy (writes), the root layout (reads) and /api/reset (clears).
 */
import { isNicheId, type NicheId } from "@/niches/types";

export const COOKIE = {
  theme: "pg_theme",
  motion: "pg_motion",
  niche: "pg_niche",
  now: "pg_now",
  panel: "pg_panel",
} as const;

export type Theme = "dark" | "light";
export type Motion = "on" | "off";

/** Query params the proxy copies into cookies (documented in docs/api.md). */
export const PERSISTED_PARAMS = ["niche", "now", "motion"] as const;
export type PersistedParam = (typeof PERSISTED_PARAMS)[number];

const NOW_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Returns the cleaned value, or null when the param value is not allowed. */
export function validateParam(name: PersistedParam, raw: string | null): string | null {
  if (raw == null) return null;
  switch (name) {
    case "niche":
      return isNicheId(raw) ? raw : null;
    case "motion":
      return raw === "on" || raw === "off" ? raw : null;
    case "now":
      return NOW_RE.test(raw) && !Number.isNaN(Date.parse(raw)) ? raw : null;
  }
}

export function readTheme(value: string | undefined): Theme {
  return value === "light" ? "light" : "dark";
}

export function readMotion(value: string | undefined): Motion {
  return value === "off" ? "off" : "on";
}

export function readNiche(value: string | undefined): NicheId | undefined {
  return value && isNicheId(value) ? value : undefined;
}
