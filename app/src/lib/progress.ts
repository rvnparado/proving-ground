"use client";

/**
 * Course progress, kept only in the learner's own browser (localStorage): no accounts.
 * The server never renders progress; the browser fills it in after load.
 */
import { useSyncExternalStore } from "react";
import { isRunning } from "@/lib/runner/busy";

export type Status = "started" | "done" | "skipped";
export interface ModuleProgress {
  status: Status;
  exercises: number[];
}
export type Progress = Record<string, ModuleProgress>;

const KEY = "pg_progress";
const EVENT = "pg-progress";
const EMPTY: Progress = {};

let cachedRaw: string | null = null;
let cached: Progress = EMPTY;

function isProgress(value: unknown): value is Progress {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Same raw string → same object, so React sees a stable snapshot. */
function snapshot(): Progress {
  // A test run clears and restores storage; keep showing the learner's own progress meanwhile.
  if (isRunning()) return cached;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    cached = isProgress(parsed) ? parsed : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

function write(next: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or storage full: progress just isn't kept.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function exercisesOf(m: ModuleProgress | undefined): number[] {
  return Array.isArray(m?.exercises) ? m.exercises : [];
}

export function setModule(slug: string, next: ModuleProgress | null) {
  const p = { ...snapshot() };
  if (next) p[slug] = next;
  else delete p[slug];
  write(p);
}

export function setStatus(slug: string, status: Status) {
  setModule(slug, { status, exercises: exercisesOf(snapshot()[slug]) });
}

/** Back to "in progress" with no ticks: the learner is on the page, so it isn't "not started". */
export function resetModule(slug: string) {
  setModule(slug, { status: "started", exercises: [] });
}

export function toggleExercise(slug: string, n: number, done: boolean) {
  const current = snapshot()[slug];
  const ticks = new Set(exercisesOf(current));
  if (done) ticks.add(n);
  else ticks.delete(n);
  setModule(slug, { status: current?.status ?? "started", exercises: [...ticks].sort((a, b) => a - b) });
}

export function markStarted(slug: string) {
  if (!snapshot()[slug]) setModule(slug, { status: "started", exercises: [] });
}

export function statusLabel(m: ModuleProgress | undefined, total: number): string {
  if (!m) return "";
  if (m.status === "done") return "Done";
  if (m.status === "skipped") return "Skipped";
  return `In progress · ${exercisesOf(m).length}/${total}`;
}
