/**
 * Real Playwright gives every test an empty browser. The practice frame shares the learner's
 * cookies and localStorage, so a run saves them, clears them before each test, and puts them
 * back afterwards. The Kaha Bank login is the one exception: it is an httpOnly cookie that
 * page scripts cannot read, so a run logs the learner out (the result says so).
 */
import { COOKIE } from "@/lib/prefs";

const COOKIES: string[] = [COOKIE.theme, COOKIE.motion, COOKIE.niche, COOKIE.now, COOKIE.panel];
const ONE_YEAR = 60 * 60 * 24 * 365;

export interface LearnerState {
  cookies: Record<string, string>;
  storage: Record<string, string>;
}

function readCookies(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of document.cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (COOKIES.includes(name)) out[name] = rest.join("=");
  }
  return out;
}

export function saveLearnerState(): LearnerState {
  const storage: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith("pg_")) storage[key] = localStorage.getItem(key) ?? "";
  }
  return { cookies: readCookies(), storage };
}

function clearBrowserState() {
  for (const name of COOKIES) document.cookie = `${name}=; path=/; max-age=0; samesite=lax`;
  for (const key of Object.keys(localStorage)) if (key.startsWith("pg_")) localStorage.removeItem(key);
}

async function logOut() {
  try {
    await fetch("/api/logout", { method: "POST" });
  } catch {
    // Offline or already logged out: nothing to undo.
  }
}

/** Before each test: no cookies, no progress, no login, as a fresh browser. */
export async function clearForTest() {
  clearBrowserState();
  await logOut();
}

/** After the run: the learner's own settings and progress come back; the login does not. */
export async function restoreLearnerState(saved: LearnerState) {
  clearBrowserState();
  for (const [name, value] of Object.entries(saved.cookies)) {
    document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  }
  for (const [key, value] of Object.entries(saved.storage)) localStorage.setItem(key, value);
  await logOut();
  window.dispatchEvent(new Event("pg-progress"));
  window.dispatchEvent(new Event("pg-os"));
}
