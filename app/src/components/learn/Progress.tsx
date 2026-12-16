"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { MODULES } from "@/lib/modules";
import {
  exercisesOf,
  markStarted,
  resetModule,
  setStatus,
  statusLabel,
  toggleExercise,
  useProgress,
} from "@/lib/progress";
import { TESTIDS } from "@/lib/testids";

const T = TESTIDS.learn;
const LIVE = MODULES.filter((m) => m.available);

/** Opening a lesson marks it "in progress", unless it is already done or skipped. */
export function MarkStarted({ slug }: { slug: string }) {
  useEffect(() => markStarted(slug), [slug]);
  return null;
}

export function ExerciseDone({ slug, n }: { slug: string; n: number }) {
  const progress = useProgress();
  const checked = exercisesOf(progress[slug]).includes(n);
  return (
    <label className="exercise-done">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => toggleExercise(slug, n, e.target.checked)}
        data-testid={T.exerciseDone(n)}
      />
      I&apos;ve done this exercise
    </label>
  );
}

/** In the lesson box: skip the module, or (once skipped) a note with the way on and a way back. */
export function ModuleSkip({ slug, next }: { slug: string; next: { slug: string; n: number } | null }) {
  const status = useProgress()[slug]?.status;
  if (status === "done") return null;
  if (status === "skipped") {
    return (
      <p className="module-skipped" data-testid={T.moduleSkippedNote}>
        You skipped this module.{" "}
        {next && (
          <>
            <Link href={`/learn/${next.slug}`} data-testid={T.moduleSkipNext}>
              Next: Module {next.n}
            </Link>{" "}
            or{" "}
          </>
        )}
        <button type="button" className="link-button" onClick={() => resetModule(slug)} data-testid={T.moduleReset}>
          Reset this module
        </button>
      </p>
    );
  }
  return (
    <button type="button" className="ghost-button module-skip" onClick={() => setStatus(slug, "skipped")} data-testid={T.moduleSkip}>
      Skip this module
    </button>
  );
}

export function ModuleDone({ slug }: { slug: string }) {
  const done = useProgress()[slug]?.status === "done";
  return (
    <button
      type="button"
      className={done ? "ghost-button" : "button-solid"}
      onClick={() => (done ? resetModule(slug) : setStatus(slug, "done"))}
      data-testid={T.moduleDone}
    >
      {done ? "Done. Reset this module" : "Mark module done"}
    </button>
  );
}

/** Badge on a course card. Empty (but space kept) until the browser has read progress. */
export function ModuleStatus({ slug, n, total }: { slug: string; n: number; total: number }) {
  const m = useProgress()[slug];
  return (
    <span className="module-status" data-status={m?.status ?? ""} data-testid={T.moduleStatus(n)}>
      {statusLabel(m, total)}
    </span>
  );
}

/** The action a module card offers, from the learner's progress: Start, Continue, Review or Open. */
export function ModuleCue({ slug, n }: { slug: string; n: number }) {
  const status = useProgress()[slug]?.status;
  const label = status === "done" ? "Review" : status === "skipped" ? "Open" : status === "started" ? "Continue" : "Start";
  return (
    <span className="module-cue">
      <span data-testid={T.moduleCue(n)}>{label}</span>
      <ArrowRight aria-hidden className="module-cue-arrow" />
    </span>
  );
}

/** The home page's main button: start, continue where you left off, or review. */
export function ContinueCta() {
  const progress = useProgress();
  const started = Object.keys(progress).length > 0;
  const next = LIVE.find((m) => !["done", "skipped"].includes(progress[m.slug]?.status ?? ""));
  const [href, label] = !started
    ? ["/learn/module-00", "Start Module 0"]
    : next
      ? [`/learn/${next.slug}`, `Continue Module ${next.n}`]
      : ["/learn", "Review the course"];
  return (
    <Link href={href} className="button-primary" data-testid={TESTIDS.landing.startModule0}>
      {label}
    </Link>
  );
}
