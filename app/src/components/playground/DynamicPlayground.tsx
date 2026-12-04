"use client";

import { LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/shell/Toast";
import { PLAYGROUND } from "@/lib/playground";
import { TESTIDS } from "@/lib/testids";

type LoadState = { state: "idle" } | { state: "loading" } | { state: "error" } | { state: "ready"; items: string[] };

export function DynamicPlayground({ loadDelay }: { loadDelay: number }) {
  const toast = useToast();
  const [load, setLoad] = useState<LoadState>({ state: "idle" });
  const [submitReady, setSubmitReady] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setSubmitReady(true), PLAYGROUND.enableAfterMs);
    return () => {
      clearTimeout(timer);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  async function loadData() {
    setLoad({ state: "loading" });
    try {
      const res = await fetch(`/api/playground/items?delay=${loadDelay}`);
      if (!res.ok) throw new Error(String(res.status));
      setLoad({ state: "ready", items: await res.json() });
    } catch {
      setLoad({ state: "error" });
    }
  }

  function showNotification() {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => toast("Saved!"), PLAYGROUND.toastDelayMs);
  }

  return (
    <div className="playground-grid">
      <section className="play-card" aria-labelledby="load-title">
        <h2 id="load-title">Content that appears after a fetch</h2>
        <p>Click the button. A spinner shows while the data loads, then three results appear.</p>
        <button
          type="button"
          className="button-solid"
          onClick={loadData}
          disabled={load.state === "loading"}
          data-testid={TESTIDS.playground.loadData}
        >
          Load data
        </button>
        <div className="play-output">
          {load.state === "loading" && (
            <p role="status" className="spinner-line">
              <LoaderCircle aria-hidden className="spinner" />
              Loading…
            </p>
          )}
          {load.state === "error" && (
            <p role="alert" className="form-alert">
              The data could not be loaded. Click Load data to try again.
            </p>
          )}
          {load.state === "ready" && (
            <ul aria-label="Results" className="results" data-testid={TESTIDS.playground.results}>
              {load.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="play-card" aria-labelledby="toast-title">
        <h2 id="toast-title">A notification that arrives late</h2>
        <p>
          The notification appears {PLAYGROUND.toastDelayMs / 1000} s after you click, in the bottom corner, then
          disappears by itself.
        </p>
        <button
          type="button"
          className="button-solid"
          onClick={showNotification}
          data-testid={TESTIDS.playground.showNotification}
        >
          Show notification
        </button>
      </section>

      <section className="play-card" aria-labelledby="enable-title">
        <h2 id="enable-title">A button that is enabled later</h2>
        <p>Submit is disabled when the page loads and becomes enabled {PLAYGROUND.enableAfterMs / 1000} s later.</p>
        <button
          type="button"
          className="button-solid"
          disabled={!submitReady}
          onClick={() => setSubmitted(true)}
          data-testid={TESTIDS.playground.submit}
        >
          Submit
        </button>
        <p className="play-result" data-testid={TESTIDS.playground.submitResult}>
          {submitted ? "Submitted." : ""}
        </p>
      </section>
    </div>
  );
}
