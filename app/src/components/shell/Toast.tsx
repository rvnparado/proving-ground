"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { TESTIDS } from "@/lib/testids";

/** How long a toast stays on screen. Fixed, so tests can rely on it. */
export const TOAST_MS = 4000;

type ShowToast = (message: string) => void;
const ToastContext = createContext<ShowToast>(() => {});

export function useToast(): ShowToast {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback<ShowToast>((text) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), TOAST_MS);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* The live region is always present, so screen readers announce new text. */}
      <div role="status" aria-live="polite" className="toast-region" data-testid={TESTIDS.shell.toast}>
        {message && <p className="toast">{message}</p>}
      </div>
    </ToastContext.Provider>
  );
}
