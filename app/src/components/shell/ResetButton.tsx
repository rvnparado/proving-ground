"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TESTIDS } from "@/lib/testids";
import { useToast } from "./Toast";

export function ResetButton() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function reset() {
    setBusy(true);
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      if (!res.ok) throw new Error(String(res.status));
      // Clearing the motion cookie means motion is back on.
      document.documentElement.dataset.motion = "on";
      // Drop ?now / ?motion / ?niche from the URL too, or the proxy would set them again.
      router.replace(window.location.pathname);
      router.refresh();
      toast("Practice data reset");
    } catch {
      toast("Reset failed. Reload the page and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={reset}
      disabled={busy}
      data-testid={TESTIDS.shell.resetButton}
      className="ghost-button"
    >
      <RotateCcw aria-hidden />
      <span>Reset practice data</span>
    </button>
  );
}
