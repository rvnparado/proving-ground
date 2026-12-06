"use client";

/**
 * Which operating system's commands a learner wants to see. Kept in the browser
 * (localStorage) and shared by every tab group on the page. Windows first (rule 7).
 */
import { useSyncExternalStore } from "react";

export type Os = "windows" | "macos";
const KEY = "pg_os";
const EVENT = "pg-os";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(): Os {
  try {
    return localStorage.getItem(KEY) === "macos" ? "macos" : "windows";
  } catch {
    return "windows";
  }
}

export function useOs(): Os {
  return useSyncExternalStore(subscribe, read, () => "windows");
}

export function setOs(os: Os) {
  try {
    localStorage.setItem(KEY, os);
  } catch {
    // Private mode: the choice just isn't remembered.
  }
  window.dispatchEvent(new Event(EVENT));
}
