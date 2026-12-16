"use client";

/**
 * The learner's exercise code (localStorage pg_code) and run speed (pg_run_speed), kept in
 * their own browser only. While a run uses the practice frame, the last values are kept.
 */
import { useSyncExternalStore } from "react";
import { isRunning } from "./busy";
import type { Speed } from "./driver";

const CODE_KEY = "pg_code";
const SPEED_KEY = "pg_run_speed";
const EVENT = "pg-runner-saved";
const SPEEDS: Speed[] = ["normal", "slow", "step"];

type CodeMap = Record<string, Record<string, string>>;

let cachedRaw: string | null = null;
let cachedCode: CodeMap = {};
let cachedSpeed: Speed = "slow";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  window.addEventListener("pg-progress", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
    window.removeEventListener("pg-progress", onChange);
  };
}

function codeMap(): CodeMap {
  if (isRunning()) return cachedCode;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CODE_KEY);
  } catch {
    return cachedCode;
  }
  if (raw === cachedRaw) return cachedCode;
  cachedRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    cachedCode = typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? (parsed as CodeMap) : {};
  } catch {
    cachedCode = {};
  }
  return cachedCode;
}

function speedNow(): Speed {
  if (isRunning()) return cachedSpeed;
  try {
    const raw = localStorage.getItem(SPEED_KEY) as Speed | null;
    cachedSpeed = raw && SPEEDS.includes(raw) ? raw : "slow";
  } catch {
    // keep the last value
  }
  return cachedSpeed;
}

/** The saved code for one exercise, or null when the learner has not written any yet. */
export function useSavedCode(slug: string, n: number): string | null {
  return useSyncExternalStore(
    subscribe,
    () => codeMap()[slug]?.[String(n)] ?? null,
    () => null,
  );
}

export function saveCode(slug: string, n: number, code: string | null) {
  const map = { ...codeMap() };
  const forModule = { ...(map[slug] ?? {}) };
  if (code === null) delete forModule[String(n)];
  else forModule[String(n)] = code;
  map[slug] = forModule;
  try {
    localStorage.setItem(CODE_KEY, JSON.stringify(map));
  } catch {
    // Private mode or storage full: the code just isn't kept.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useSpeed(): Speed {
  return useSyncExternalStore(subscribe, speedNow, () => "slow");
}

export function setSpeed(speed: Speed) {
  try {
    localStorage.setItem(SPEED_KEY, speed);
  } catch {
    // not kept
  }
  window.dispatchEvent(new Event(EVENT));
}
