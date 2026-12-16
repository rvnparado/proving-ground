"use client";

/**
 * "Try it here": write an exercise's test, run it against the practice page and watch it run.
 * Python runs in the browser (see lib/runner); the same test also runs locally with pytest.
 */
import { Check, Play, RotateCcw, SkipForward, Square } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { CodeEditor } from "@/components/learn/CodeEditor";
import { Findings, type Finding } from "@/components/learn/Findings";
import type { Check as ExerciseCheck } from "@/lib/curriculum";
import { toggleExercise } from "@/lib/progress";
import { getRunner, type RunResult, type Speed, type Stage, type StepEvent } from "@/lib/runner/client";
import { plainPythonError } from "@/lib/runner/pythonErrors";
import { saveCode, setSpeed, useSavedCode, useSpeed } from "@/lib/runner/saved";
import { acquirePanelStage } from "@/lib/runner/stage";
import { TESTIDS } from "@/lib/testids";

const T = TESTIDS.runner;

export function starterCode(testName: string): string {
  return [
    "from playwright.sync_api import Page, expect",
    "",
    "",
    `def ${testName}(page: Page):`,
    "    # Write the steps from the manual test case here.",
    "    ...",
    "",
  ].join("\n");
}

const SPEEDS: { value: Speed; label: string; help: string }[] = [
  { value: "normal", label: "Normal", help: "Full speed" },
  { value: "slow", label: "Slow", help: "Pause and highlight before each step" },
  { value: "step", label: "Step", help: "Wait for Next step before each step" },
];

function useRunnerBusy(): boolean {
  return useSyncExternalStore(
    (onChange) => getRunner().subscribe(onChange),
    () => getRunner().busy,
    () => false,
  );
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)} s`;
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

type Phase = "idle" | "loading" | "running" | "done";

export function verdictOf(result: RunResult, testName?: string): { tone: "pass" | "fail" | "stopped"; title: string } {
  if (result.stopped) return { tone: "stopped", title: "Stopped" };
  if (result.syntax) return { tone: "fail", title: `Python could not read line ${result.syntax.line}` };
  if (result.error) return { tone: "fail", title: "The code stopped before any test ran" };
  if (!result.tests.length)
    return { tone: "fail", title: `No tests found: name the function ${testName ?? "test_something"}` };
  const failed = result.tests.filter((t) => t.status !== "passed").length;
  if (!failed) return { tone: "pass", title: `Passed: ${plural(result.tests.length, "test")} in ${seconds(result.ms)}` };
  return { tone: "fail", title: `Failed: ${failed} of ${plural(result.tests.length, "test")}` };
}

/** Submit's verdict: every test passed and nothing to fix, or "Not yet". */
function submitVerdict(result: RunResult, findings: Finding[]): { tone: "pass" | "fail" | "stopped"; title: string } {
  if (result.stopped) return { tone: "stopped", title: "Stopped" };
  const testsPassed = result.tests.length > 0 && result.tests.every((t) => t.status === "passed");
  const toFix = findings.filter((f) => f.severity === "must").length;
  if (!result.syntax && !result.error && testsPassed && !toFix) return { tone: "pass", title: "Passed" };
  return { tone: "fail", title: "Not yet" };
}

export function ExerciseRunner({
  slug,
  n,
  testName,
  checks,
  hasNext,
}: {
  slug: string;
  n: number;
  testName: string;
  checks: ExerciseCheck[];
  hasNext: boolean;
}) {
  const starter = starterCode(testName);
  const saved = useSavedCode(slug, n);
  const [draft, setDraft] = useState<string | null>(null);
  const code = draft ?? saved ?? starter;
  // The editor's latest text, set as it changes, so a click right after typing never runs older code.
  const latest = useRef(code);
  useEffect(() => {
    latest.current = code; // reset, or saved code arriving after hydration
  }, [code]);
  const speed = useSpeed();
  const busy = useRunnerBusy();
  const [phase, setPhase] = useState<Phase>("idle");
  const [steps, setSteps] = useState<StepEvent[]>([]);
  const [result, setResult] = useState<RunResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [mode, setMode] = useState<"run" | "submit">("run");
  const [findings, setFindings] = useState<Finding[]>([]);
  const [waitingNext, setWaitingNext] = useState(false);
  const [inline, setInline] = useState(false);
  const inlineHost = useRef<HTMLDivElement>(null);
  const inlineFrame = useRef<HTMLIFrameElement>(null);
  const titleId = useId();
  const mine = phase === "loading" || phase === "running";

  const onChange = useCallback(
    (value: string) => {
      latest.current = value;
      setDraft(value);
      saveCode(slug, n, value === starter ? null : value);
    },
    [slug, n, starter],
  );

  async function inlineStage(): Promise<Stage | null> {
    setInline(true);
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      if (inlineHost.current && inlineFrame.current) return { host: inlineHost.current, frame: inlineFrame.current };
    }
    return null;
  }

  async function run(kind: "run" | "submit" = "run") {
    const runner = getRunner();
    if (runner.busy) return;
    const code = latest.current;
    setDraft(code); // keep the code on screen while the run borrows localStorage
    setMode(kind);
    setSteps([]);
    setResult(null);
    setFindings([]);
    setFailure(null);
    setPhase("loading");
    const stage = (await acquirePanelStage()) ?? (await inlineStage());
    if (!stage) {
      setFailure("The practice page could not be opened.");
      setPhase("done");
      return;
    }
    try {
      const outcome = await runner.run(code, kind, {
        stage,
        speed,
        highlight: true,
        onStep: (event) =>
          setSteps((list) => {
            const i = list.findIndex((s) => s.id === event.id);
            if (i === -1) return [...list, event];
            const next = list.slice();
            next[i] = event;
            return next;
          }),
        onLoading: (loading) => setPhase(loading ? "loading" : "running"),
        onWaitingForNext: setWaitingNext,
      });
      if (kind === "submit" && !outcome.stopped && !outcome.syntax) {
        const found = (await runner.check(code, { test: testName, checks })) as Finding[];
        setFindings(found);
        if (submitVerdict(outcome, found).tone === "pass") toggleExercise(slug, n, true);
      }
      setResult(outcome);
    } catch (error) {
      setFailure(String((error as Error).message || error));
    } finally {
      setPhase("done");
    }
  }

  function reset() {
    setDraft(starter);
    saveCode(slug, n, null);
    setResult(null);
    setSteps([]);
  }

  useEffect(() => {
    // Leaving the page mid-run stops the run, so the worker is free for the next page.
    return () => {
      if (getRunner().busy) getRunner().stop();
    };
  }, []);

  const verdict = result ? (mode === "submit" ? submitVerdict(result, findings) : verdictOf(result, testName)) : null;
  const ordered = [...findings].sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "must" ? -1 : 1));

  return (
    <section className="runner" aria-labelledby={titleId} data-testid={T.runner(n)}>
      <div className="runner-head">
        <h4 id={titleId}>Try it here</h4>
        <p>Runs in your browser against the practice page. The same test runs locally with pytest.</p>
      </div>
      <CodeEditor
        value={code}
        onChange={onChange}
        label={`Your test for exercise ${n}`}
        testId={T.editor(n)}
        readOnly={mine}
      />
      <p className="runner-keys">Tab indents. To leave the editor with the keyboard, press Esc, then Tab.</p>
      <div className="runner-actions">
        {mine ? (
          <button type="button" className="runner-stop" onClick={() => getRunner().stop()} data-testid={T.stop(n)}>
            <Square aria-hidden /> Stop
          </button>
        ) : (
          <>
            <button
              type="button"
              className="runner-run"
              onClick={() => run("run")}
              disabled={busy}
              title={busy ? "Another test is running" : "Run the test and watch it on the practice page"}
              data-testid={T.run(n)}
            >
              <Play aria-hidden /> Run
            </button>
            <button
              type="button"
              className="runner-submit"
              onClick={() => run("submit")}
              disabled={busy}
              title={busy ? "Another test is running" : "Run at full speed and check the answer"}
              data-testid={T.submit(n)}
            >
              <Check aria-hidden /> Submit
            </button>
          </>
        )}
        {waitingNext && (
          <button
            type="button"
            className="runner-next"
            onClick={() => getRunner().next()}
            data-testid={T.next(n)}
            autoFocus
          >
            <SkipForward aria-hidden /> Next step
          </button>
        )}
        <fieldset className="runner-speed" disabled={mine}>
          <legend className="sr-only">Run speed</legend>
          {SPEEDS.map((s) => (
            <label key={s.value} title={s.help}>
              <input
                type="radio"
                name={`speed-${slug}-${n}`}
                value={s.value}
                checked={speed === s.value}
                onChange={() => setSpeed(s.value)}
                data-testid={T.speed(n, s.value)}
              />
              <span>{s.label}</span>
            </label>
          ))}
        </fieldset>
        <span className="runner-spacer" />
        {phase === "loading" && <span className="runner-note">Loading Python… (first time only)</span>}
        <button type="button" className="runner-reset" onClick={reset} disabled={mine} data-testid={T.reset(n)}>
          <RotateCcw aria-hidden /> Reset code
        </button>
      </div>

      {inline && (
        <div className="run-stage run-stage--inline" ref={inlineHost} data-testid={T.stage(n)}>
          <iframe ref={inlineFrame} title={`Practice page for exercise ${n}`} src="about:blank" className="practice-frame" />
        </div>
      )}

      {(phase !== "idle" || result || failure) && (
        <div
          className="runner-result"
          data-tone={verdict?.tone ?? (failure ? "fail" : "running")}
          data-testid={T.result(n)}
        >
          <h5 aria-live="polite">
            <span className="runner-dot" aria-hidden />
            {verdict ? verdict.title : failure ? "The run could not start" : phase === "loading" ? "Loading Python…" : `Running ${testName}…`}
          </h5>
          {steps.length > 0 && (
            <ol className="runner-steps" aria-label="Steps" data-testid={T.steps(n)}>
              {steps.map((s) => (
                <li key={s.id} data-state={s.state}>
                  <span className="runner-step-label">{s.label}</span>
                  <span className="runner-step-time">
                    {s.line ? `line ${s.line}` : ""}
                    {s.ms !== undefined ? ` · ${seconds(s.ms)}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          )}
          {failure && <pre className="runner-message">{failure}</pre>}
          {result?.syntax && (
            <div className="runner-finding">
              <p>{plainPythonError(result.syntax)}</p>
              {result.syntax.text && <pre className="runner-message">{result.syntax.text}</pre>}
            </div>
          )}
          {result?.error && (
            <pre className="runner-message">
              {result.error.line ? `Line ${result.error.line}: ` : ""}
              {result.error.message}
            </pre>
          )}
          {result?.tests
            .filter((t) => t.status !== "passed" && t.message)
            .map((t) => (
              <div key={t.name} className="runner-finding">
                <p>
                  <code>{t.name}</code> failed{t.line ? ` on line ${t.line}` : ""}:
                </p>
                <pre className="runner-message">{t.message}</pre>
              </div>
            ))}
          {mode === "submit" && result && !result.stopped && <Findings n={n} findings={ordered} />}
          {mode === "submit" && verdict?.tone === "pass" && (
            <p className="runner-next-up">
              Exercise {n} is ticked off.{" "}
              {hasNext ? <a href={`#exercise-${n + 1}-title`}>Next: exercise {n + 1}</a> : <a href="#solution">Compare with the reference solution</a>}
            </p>
          )}
          {result?.tests.some((t) => t.output) && (
            <pre className="runner-output" aria-label="Printed output">
              {result.tests.map((t) => t.output).join("")}
            </pre>
          )}
          {result && !result.syntax && (
            <p className="runner-fresh">Tests run as a fresh visitor, so you were logged out of Kaha Bank.</p>
          )}
        </div>
      )}
    </section>
  );
}
