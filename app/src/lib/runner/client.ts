/**
 * One Python worker per page, shared by every exercise's editor. Only one run at a time:
 * there is one practice frame to drive.
 */
import { PageDriver, type CallMessage, type Speed, type Stage, type StepEvent } from "./driver";
import { setRunning } from "./busy";
import { clearForTest, restoreLearnerState, saveLearnerState } from "./state";

export type { Speed, Stage, StepEvent } from "./driver";

export interface TestResult {
  name: string;
  status: "passed" | "failed" | "error" | "stopped";
  message?: string;
  line?: number;
  output?: string;
}

export interface RunResult {
  tests: TestResult[];
  stopped?: boolean;
  syntax?: { kind: string; msg: string; line: number; offset?: number; text?: string };
  error?: { message: string; line?: number };
  ms: number;
}

export interface RunOptions {
  stage: Stage;
  speed: Speed;
  highlight: boolean;
  onStep(event: StepEvent): void;
  onTestStart?(name: string): void;
  onWaitingForNext?(waiting: boolean): void;
  onLoading?(loading: boolean): void;
}

const DATA_BYTES = 1 << 20;

type Listener = () => void;

class RunnerClient {
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  // Shared memory exists only on cross-origin isolated pages; created on first run.
  private ctrl!: Int32Array;
  private data!: Uint8Array;
  private interrupt!: Int32Array;
  private encoder = new TextEncoder();
  private abort: AbortController | null = null;
  private nextResolver: (() => void) | null = null;
  private listeners = new Set<Listener>();
  private runId = 0;
  busy = false;

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    for (const l of this.listeners) l();
  }

  private ensureWorker(): Promise<void> {
    if (this.ready) return this.ready;
    if (!runnerAvailable()) {
      return Promise.reject(
        new Error("Tests can't run in this window. Open the lesson in its own tab to run them here."),
      );
    }
    this.ctrl ??= new Int32Array(new SharedArrayBuffer(8));
    this.data ??= new Uint8Array(new SharedArrayBuffer(DATA_BYTES));
    this.interrupt ??= new Int32Array(new SharedArrayBuffer(4));
    const worker = new Worker("/runner/worker.mjs", { type: "module" });
    this.worker = worker;
    this.ready = new Promise<void>((resolve, reject) => {
      const onMessage = (event: MessageEvent) => {
        if (event.data.type === "ready") {
          worker.removeEventListener("message", onMessage);
          resolve();
        } else if (event.data.type === "init-error") {
          worker.removeEventListener("message", onMessage);
          reject(new Error(event.data.message));
        }
      };
      worker.addEventListener("message", onMessage);
      worker.addEventListener("error", (e) => reject(new Error(e.message || "The Python worker failed to start")));
    });
    worker.postMessage({
      type: "init",
      ctrlBuffer: this.ctrl.buffer,
      dataBuffer: this.data.buffer,
      interruptBuffer: this.interrupt.buffer,
      version: process.env.NEXT_PUBLIC_RUNNER_VERSION ?? "dev",
    });
    this.ready.catch(() => this.reset());
    return this.ready;
  }

  private reset() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
  }

  private answer(reply: unknown) {
    let bytes = this.encoder.encode(JSON.stringify(reply));
    if (bytes.length > DATA_BYTES) {
      bytes = this.encoder.encode(JSON.stringify({ ok: false, name: "Error", message: "The answer is too large" }));
    }
    this.data.set(bytes);
    Atomics.store(this.ctrl, 1, bytes.length);
    Atomics.store(this.ctrl, 0, 1);
    Atomics.notify(this.ctrl, 0);
  }

  /** Step mode: the learner pressed "Next step". */
  next() {
    const resolve = this.nextResolver;
    this.nextResolver = null;
    resolve?.();
  }

  stop() {
    if (!this.abort) return;
    this.abort.abort();
    this.next();
    // Interrupt a Python loop that never calls Playwright (KeyboardInterrupt in the worker).
    if (this.interrupt) Atomics.store(this.interrupt, 0, 2);
    const id = this.runId;
    // A worker that does not come back is replaced: the next run starts a fresh one.
    setTimeout(() => {
      if (this.busy && this.runId === id) {
        this.reset();
        this.finishStopped?.();
      }
    }, 3000);
  }

  private finishStopped: (() => void) | null = null;

  /** Submit's checks: the worker reads the code (Python's ast) against the exercise's rules. */
  async check(code: string, exercise: { test: string; checks: unknown[] }): Promise<unknown[]> {
    await this.ensureWorker();
    const worker = this.worker!;
    const id = ++this.runId;
    const raw = await new Promise<string>((resolve, reject) => {
      const onMessage = (event: MessageEvent) => {
        const message = event.data;
        if (message.id !== id) return;
        if (message.type === "checked") {
          worker.removeEventListener("message", onMessage);
          resolve(message.result);
        } else if (message.type === "failed") {
          worker.removeEventListener("message", onMessage);
          reject(new Error(message.message));
        }
      };
      worker.addEventListener("message", onMessage);
      worker.postMessage({ type: "check", id, code, exercise });
    });
    return JSON.parse(raw) as unknown[];
  }

  async run(code: string, mode: "run" | "submit", options: RunOptions): Promise<RunResult> {
    if (this.busy) throw new Error("Another test is running");
    if (!runnerAvailable()) {
      throw new Error("Tests can't run in this window. Open the lesson in its own tab to run them here.");
    }
    this.busy = true;
    setRunning(true);
    this.runId++;
    this.emit();
    const started = performance.now();
    const abort = new AbortController();
    this.abort = abort;
    const saved = saveLearnerState();
    let driver: PageDriver | null = null;
    try {
      options.onLoading?.(true);
      await this.ensureWorker();
      options.onLoading?.(false);
      Atomics.store(this.interrupt, 0, 0);
      driver = new PageDriver(options.stage, {
        speed: mode === "submit" ? "normal" : options.speed,
        highlight: mode === "run" && options.highlight,
        signal: abort.signal,
        onStep: options.onStep,
        onTestStart: async (name) => {
          options.onTestStart?.(name);
          await clearForTest();
        },
        onTestEnd: () => {},
        waitForNext: () =>
          new Promise<void>((resolve, reject) => {
            if (abort.signal.aborted) return reject(Object.assign(new Error("Stopped"), { name: "Stopped" }));
            options.onWaitingForNext?.(true);
            this.nextResolver = () => {
              options.onWaitingForNext?.(false);
              resolve();
            };
          }),
      });
      driver.begin();
      const worker = this.worker!;
      const activeDriver = driver;
      const raw = await new Promise<string>((resolve, reject) => {
        this.finishStopped = () => resolve(JSON.stringify({ tests: [], stopped: true }));
        const onMessage = async (event: MessageEvent) => {
          const message = event.data;
          if (message.type === "call") {
            const reply = await activeDriver.handle(JSON.parse(message.payload) as CallMessage);
            this.answer(reply);
          } else if (message.type === "done") {
            worker.removeEventListener("message", onMessage);
            resolve(message.result);
          } else if (message.type === "failed") {
            worker.removeEventListener("message", onMessage);
            if (abort.signal.aborted) resolve(JSON.stringify({ tests: [], stopped: true }));
            else reject(new Error(message.message));
          }
        };
        worker.addEventListener("message", onMessage);
        worker.postMessage({ type: "run", id: this.runId, code, baseUrl: `${location.origin}/` });
      });
      const result = JSON.parse(raw) as RunResult;
      if (abort.signal.aborted) result.stopped = true;
      result.ms = performance.now() - started;
      return result;
    } finally {
      options.onLoading?.(false);
      options.onWaitingForNext?.(false);
      this.finishStopped = null;
      this.nextResolver = null;
      driver?.end();
      await restoreLearnerState(saved);
      setRunning(false);
      window.dispatchEvent(new Event("pg-runner-saved"));
      this.abort = null;
      this.busy = false;
      this.emit();
    }
  }
}

/** The runner needs shared memory, which browsers give only to cross-origin isolated pages. */
export function runnerAvailable(): boolean {
  return typeof SharedArrayBuffer !== "undefined" && globalThis.crossOriginIsolated === true;
}

let client: RunnerClient | null = null;

export function getRunner(): RunnerClient {
  client ??= new RunnerClient();
  return client;
}
