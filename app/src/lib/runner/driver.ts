/**
 * Answers the Python runner's Playwright calls by acting on the practice frame.
 *
 * Finding elements, strict mode, actionability checks, fill/selectOptions and every expect()
 * matcher are Playwright's own: its injected script (public/runner/injected.js, extracted from
 * playwright-core at build time) is evaluated inside the frame, the way Playwright does it.
 * This file supplies what Playwright's server side would: retries and timeouts, the click's
 * events, navigation, response tracking, and the learner-facing highlight and speed.
 */

export type Speed = "normal" | "slow" | "step";

export interface Stage {
  frame: HTMLIFrameElement;
  host: HTMLElement;
}

export interface StepEvent {
  id: number;
  label: string;
  line?: number;
  state: "running" | "passed" | "failed";
  ms?: number;
}

export interface CallMessage {
  op: string;
  line?: number | null;
  desc?: string;
  kind?: string;
  selector?: string | null;
  timeout?: number;
  url?: string;
  arg?: unknown;
  what?: string;
  wait?: boolean;
  force?: boolean;
  ms?: number;
  options?: ExpectOptions;
  match?: { glob?: string; regex?: string; flags?: string };
  token?: number;
  name?: string;
  status?: string;
  message?: string | null;
}

export interface ExpectOptions {
  expression: string;
  isNot: boolean;
  expectedNumber?: number;
  expectedText?: unknown[];
  [key: string]: unknown;
}

export type Reply = { ok: true; value?: unknown } | { ok: false; name: string; message: string };

export interface DriverHooks {
  speed: Speed;
  highlight: boolean;
  signal: AbortSignal;
  onStep(event: StepEvent): void;
  onTestStart(name: string, line?: number): Promise<void>;
  onTestEnd(name: string, status: string, message?: string | null, line?: number): void;
  waitForNext(): Promise<void>;
}

/** The parts of Playwright's InjectedScript this driver uses. */
interface Injected {
  parseSelector(selector: string): unknown;
  querySelector(parsed: unknown, root: Node, strict: boolean): Element | undefined;
  querySelectorAll(parsed: unknown, root: Node): Element[];
  checkElementStates(
    node: Element,
    states: string[],
    frameVisible: boolean,
  ): Promise<undefined | "error:notconnected" | { missingState: string }>;
  elementState(node: Element, state: string, frameVisible?: boolean): { matches: boolean; received: string };
  expectHitTarget(point: { x: number; y: number }, element: Element): "done" | { hitTargetDescription: string };
  fill(node: Element, value: string): "done" | "needsinput" | "error:notconnected";
  selectOptions(node: Element, options: unknown[]): string[] | string;
  focusNode(node: Element, resetSelection?: boolean): string;
  retarget(node: Element, behavior: string): Element | null;
  previewNode(node: Element): string;
  expect(
    element: Element | undefined,
    options: ExpectOptions,
    elements: Element[],
    frameVisible: boolean,
  ): Promise<{ matches: boolean; received?: { value?: unknown } }>;
  utils: { asLocator(lang: string, selector: string): string };
}

const PLAYWRIGHT_VIEWPORT = { width: 1280, height: 720 };
const SLOW_MS = 500;
const POLL_MS = [0, 20, 50, 100, 100, 250];

class StoppedError extends Error {
  name = "Stopped";
}

class RunnerTimeoutError extends Error {
  name = "TimeoutError";
}

/** A deadline that a Slow or Step pause pushes back, so pauses never count toward a timeout. */
class Deadline {
  end: number;
  readonly ms: number;
  constructor(ms: number) {
    this.ms = ms;
    this.end = performance.now() + ms;
  }
  extend(ms: number) {
    this.end += ms;
  }
  get passed() {
    return performance.now() > this.end;
  }
}

let injectedSource: Promise<string> | null = null;
function loadInjectedSource(): Promise<string> {
  injectedSource ??= fetch("/runner/injected.js").then((r) => {
    if (!r.ok) throw new Error(`Could not load Playwright's injected script (${r.status})`);
    return r.text();
  });
  return injectedSource;
}

/** Playwright's URL glob: ** crosses "/", * does not, {a,b} is either. "?" is a literal. */
export function globToRegex(glob: string): RegExp {
  const special = new Set(["/", "$", "^", "+", ".", "(", ")", "=", "!", "|", "?", "[", "]", "\\"]);
  let out = "^";
  let inGroup = false;
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "\\" && i + 1 < glob.length) {
      const next = glob[++i];
      out += special.has(next) ? "\\" + next : next;
      continue;
    }
    if (c === "*") {
      const before = glob[i - 1];
      let stars = 1;
      while (glob[i + 1] === "*") {
        stars++;
        i++;
      }
      const after = glob[i + 1];
      if (stars > 1 && (before === "/" || before === undefined) && (after === "/" || after === undefined)) {
        out += "((?:[^/]*(?:/|$))*)";
        i++;
      } else {
        out += "([^/]*)";
      }
      continue;
    }
    if (c === "{") {
      inGroup = true;
      out += "(";
    } else if (c === "}") {
      inGroup = false;
      out += ")";
    } else if (c === "," && inGroup) {
      out += "|";
    } else {
      out += special.has(c) ? "\\" + c : c;
    }
  }
  return new RegExp(out + "$");
}

interface SeenResponse {
  url: string;
  status: number;
  ok: boolean;
  statusText: string;
}

export class PageDriver {
  private stage: Stage;
  private hooks: DriverHooks;
  private injectedByDoc = new WeakMap<Document, Injected>();
  private responses: SeenResponse[] = [];
  private listeners = new Map<number, { regex: RegExp; since: number }>();
  private nextToken = 1;
  private stepSeq = 0;
  private overlay: HTMLDivElement | null = null;

  constructor(stage: Stage, hooks: DriverHooks) {
    this.stage = stage;
    this.hooks = hooks;
  }

  // ---------------------------------------------------------------- frame size and overlay

  /** While a test runs, the frame is Playwright's default 1280×720, scaled to fit its host. */
  begin() {
    const { frame, host } = this.stage;
    host.dataset.running = "true";
    const scale = Math.min(1, host.clientWidth / PLAYWRIGHT_VIEWPORT.width) || 1;
    host.style.setProperty("--run-scale", String(scale));
    host.style.setProperty("--run-height", `${Math.round(PLAYWRIGHT_VIEWPORT.height * scale)}px`);
    frame.style.width = `${PLAYWRIGHT_VIEWPORT.width}px`;
    frame.style.height = `${PLAYWRIGHT_VIEWPORT.height}px`;
    frame.style.transform = `scale(${scale})`;
    frame.style.transformOrigin = "0 0";
    frame.style.flex = "none";
  }

  end() {
    const { frame, host } = this.stage;
    delete host.dataset.running;
    host.style.removeProperty("--run-scale");
    host.style.removeProperty("--run-height");
    frame.style.removeProperty("width");
    frame.style.removeProperty("height");
    frame.style.removeProperty("transform");
    frame.style.removeProperty("transform-origin");
    frame.style.removeProperty("flex");
    this.clearHighlight();
  }

  private clearHighlight() {
    this.overlay?.remove();
    this.overlay = null;
  }

  /** Drawn in the lesson page over the frame, never inside the practice page's DOM. */
  private highlight(element: Element | null, label: string, failed = false) {
    if (!this.hooks.highlight) return;
    this.clearHighlight();
    if (!element || !element.isConnected) return;
    const { frame, host } = this.stage;
    const r = element.getBoundingClientRect();
    if (!r.width && !r.height) return;
    const scale = frame.getBoundingClientRect().width / frame.offsetWidth || 1;
    const frameBox = frame.getBoundingClientRect();
    const hostBox = host.getBoundingClientRect();
    const box = document.createElement("div");
    box.className = "run-highlight";
    box.dataset.state = failed ? "failed" : "ok";
    box.dataset.testid = "run-highlight";
    box.setAttribute("aria-hidden", "true");
    box.style.left = `${frameBox.left - hostBox.left + r.left * scale}px`;
    box.style.top = `${frameBox.top - hostBox.top + r.top * scale}px`;
    if (frameBox.top - hostBox.top + r.top * scale < 24) box.dataset.tag = "below";
    box.style.width = `${r.width * scale}px`;
    box.style.height = `${r.height * scale}px`;
    const tag = document.createElement("span");
    tag.className = "run-highlight-tag";
    tag.textContent = label;
    box.append(tag);
    host.append(box);
    this.overlay = box;
  }

  // ---------------------------------------------------------------- helpers

  private checkStopped() {
    if (this.hooks.signal.aborted) throw new StoppedError("Stopped");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.hooks.signal.aborted) return reject(new StoppedError("Stopped"));
      const timer = setTimeout(() => {
        this.hooks.signal.removeEventListener("abort", onAbort);
        resolve();
      }, ms);
      const onAbort = () => {
        clearTimeout(timer);
        reject(new StoppedError("Stopped"));
      };
      this.hooks.signal.addEventListener("abort", onAbort, { once: true });
    });
  }

  /** Slow: a short pause; Step: wait for "Next step". Either way the deadline moves with it. */
  private async pause(deadline: Deadline | null) {
    const started = performance.now();
    if (this.hooks.speed === "slow") await this.sleep(SLOW_MS);
    else if (this.hooks.speed === "step") await this.hooks.waitForNext();
    this.checkStopped();
    deadline?.extend(performance.now() - started);
  }

  private async poll<T>(deadline: Deadline, attempt: () => Promise<T | undefined>): Promise<T | undefined> {
    for (let i = 0; ; i++) {
      this.checkStopped();
      const value = await attempt();
      if (value !== undefined) return value;
      if (deadline.passed) return undefined;
      await this.sleep(POLL_MS[Math.min(i, POLL_MS.length - 1)]);
    }
  }

  private frameWindow(): Window & typeof globalThis {
    const win = this.stage.frame.contentWindow;
    if (!win) throw new Error("The practice page is not open");
    return win as Window & typeof globalThis;
  }

  /** The frame's document once it has finished loading, with Playwright's injected script in it. */
  private async ready(): Promise<{ injected: Injected; doc: Document; win: Window & typeof globalThis }> {
    for (let i = 0; i < 200; i++) {
      const win = this.frameWindow();
      const doc = win.document;
      if (doc && doc.readyState !== "loading" && doc.documentElement) {
        let injected = this.injectedByDoc.get(doc);
        if (!injected) {
          const source = await loadInjectedSource();
          const options = {
            isUnderTest: false,
            sdkLanguage: "python",
            frameSeq: 0,
            testIdAttributeName: "data-testid",
            stableRafCount: 1,
            browserName: "chromium",
            shouldPrependErrorPrefix: false,
            isUtilityWorld: false,
            customEngines: [],
          };
          injected = (win as unknown as { eval(code: string): Injected }).eval(
            `(() => {\nconst module = {};\n${source}\nreturn new (module.exports.InjectedScript())(globalThis, ${JSON.stringify(options)});\n})()`,
          );
          this.injectedByDoc.set(doc, injected);
          this.patchFetch(win);
        }
        return { injected, doc, win };
      }
      await this.sleep(25);
    }
    throw new Error("The practice page did not finish loading");
  }

  /** Each new document gets a fresh window.fetch; the frame's WindowProxy object stays the same. */
  private patchFetch(win: Window & typeof globalThis) {
    const current = win.fetch as typeof fetch & { __pgSeen?: boolean };
    if (current.__pgSeen) return;
    const original = current.bind(win);
    const seen = this.responses;
    const patched = async (...args: Parameters<typeof fetch>) => {
      const response = await original(...args);
      seen.push({ url: response.url, status: response.status, ok: response.ok, statusText: response.statusText });
      return response;
    };
    win.fetch = Object.assign(patched, { __pgSeen: true });
  }

  private locatorText(injected: Injected | null, selector: string | null | undefined): string {
    if (!selector) return "page";
    try {
      return injected ? `page.${injected.utils.asLocator("python", selector)}` : selector;
    } catch {
      return selector;
    }
  }

  private step(label: string, line?: number | null): (state: "passed" | "failed") => void {
    const id = ++this.stepSeq;
    const started = performance.now();
    this.hooks.onStep({ id, label, line: line ?? undefined, state: "running" });
    return (state) => this.hooks.onStep({ id, label, line: line ?? undefined, state, ms: performance.now() - started });
  }

  private async waitForLoad(deadline: Deadline, navigate: () => void) {
    const frame = this.stage.frame;
    const loaded = new Promise<void>((resolve) => frame.addEventListener("load", () => resolve(), { once: true }));
    navigate();
    const result = await Promise.race([
      loaded.then(() => "loaded" as const),
      (async () => {
        while (!deadline.passed) await this.sleep(50);
        return "timeout" as const;
      })(),
    ]);
    if (result === "timeout") return false;
    // React hydrates right after load; wait for it (up to 3 s) so typing is not lost.
    const doc = this.frameWindow().document;
    for (let i = 0; i < 60; i++) {
      if (doc.body && Object.keys(doc.body).some((k) => k.startsWith("__reactFiber"))) break;
      await this.sleep(50);
    }
    return true;
  }

  private navigationResponse(): { url: string; status: number; ok: boolean } | null {
    try {
      const win = this.frameWindow();
      const entry = win.performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming & {
        responseStatus?: number;
      };
      const status = entry?.responseStatus ?? 0;
      return status ? { url: win.location.href, status, ok: status >= 200 && status < 300 } : null;
    } catch {
      return null;
    }
  }

  // ---------------------------------------------------------------- the calls

  async handle(msg: CallMessage): Promise<Reply> {
    try {
      this.checkStopped();
      const value = await this.dispatch(msg);
      return { ok: true, value };
    } catch (error) {
      const e = error as Error;
      return { ok: false, name: e.name === "Stopped" || this.hooks.signal.aborted ? "Stopped" : e.name, message: e.message };
    }
  }

  private async dispatch(msg: CallMessage): Promise<unknown> {
    switch (msg.op) {
      case "test_start":
        this.responses.length = 0;
        this.listeners.clear();
        this.clearHighlight();
        await this.hooks.onTestStart(msg.name ?? "", msg.line ?? undefined);
        await this.waitForLoad(new Deadline(10_000), () => this.frameWindow().location.replace("about:blank"));
        return null;
      case "test_end":
        this.hooks.onTestEnd(msg.name ?? "", msg.status ?? "", msg.message, msg.line ?? undefined);
        return null;
      case "goto":
        return this.goto(msg);
      case "reload":
        return this.reload(msg);
      case "load_state": {
        await this.ready();
        return null;
      }
      case "url":
        return this.frameWindow().location.href;
      case "title":
        return (await this.ready()).doc.title;
      case "wait": {
        const done = this.step(`page.${msg.desc}`, msg.line);
        await this.sleep(Number(msg.ms) || 0);
        done("passed");
        return null;
      }
      case "count": {
        const { injected, doc } = await this.ready();
        return injected.querySelectorAll(injected.parseSelector(msg.selector!), doc).length;
      }
      case "read":
        return this.read(msg);
      case "read_all": {
        const { injected, doc } = await this.ready();
        const els = injected.querySelectorAll(injected.parseSelector(msg.selector!), doc) as HTMLElement[];
        return els.map((el) => (msg.what === "inner_text" ? el.innerText : (el.textContent ?? "")));
      }
      case "action":
        return this.action(msg);
      case "expect":
        return this.expect(msg);
      case "response_start": {
        await this.ready();
        const token = this.nextToken++;
        const regex = msg.match?.regex
          ? new RegExp(msg.match.regex, msg.match.flags)
          : globToRegex(msg.match?.glob ?? "**");
        this.listeners.set(token, { regex, since: this.responses.length });
        return token;
      }
      case "response_wait":
        return this.responseWait(msg);
      default:
        throw new Error(`Unknown runner call: ${msg.op}`);
    }
  }

  private async goto(msg: CallMessage) {
    const deadline = new Deadline(msg.timeout ?? 30_000);
    const done = this.step(`page.${msg.desc}`, msg.line);
    this.clearHighlight();
    await this.pause(deadline);
    const ok = await this.waitForLoad(deadline, () => this.frameWindow().location.replace(msg.url!));
    if (!ok) {
      done("failed");
      throw new RunnerTimeoutError(
        `Page.goto: Timeout ${deadline.ms}ms exceeded.\nCall log:\n  - navigating to "${msg.url}", waiting until "load"`,
      );
    }
    done("passed");
    return this.navigationResponse();
  }

  private async reload(msg: CallMessage) {
    const deadline = new Deadline(msg.timeout ?? 30_000);
    const done = this.step("page.reload()", msg.line);
    this.clearHighlight();
    await this.pause(deadline);
    const ok = await this.waitForLoad(deadline, () => this.frameWindow().location.reload());
    done(ok ? "passed" : "failed");
    if (!ok) throw new RunnerTimeoutError(`Page.reload: Timeout ${deadline.ms}ms exceeded.`);
    return this.navigationResponse();
  }

  private async resolveOne(selector: string): Promise<{ injected: Injected; element: Element | undefined; win: Window }> {
    const { injected, doc, win } = await this.ready();
    // querySelector with strict=true throws Playwright's own strict mode violation.
    const element = injected.querySelector(injected.parseSelector(selector), doc, true);
    return { injected, element, win };
  }

  private async read(msg: CallMessage) {
    const deadline = new Deadline(msg.timeout ?? 30_000);
    if (msg.wait === false) {
      const { injected, element } = await this.resolveOne(msg.selector!);
      if (!element) return false;
      return injected.elementState(element, "visible", true).matches;
    }
    let injectedForLog: Injected | null = null;
    const value = await this.poll(deadline, async () => {
      const { injected, element } = await this.resolveOne(msg.selector!);
      injectedForLog = injected;
      if (!element) return undefined;
      const el = element as HTMLElement;
      switch (msg.what) {
        case "inner_text":
          return { v: el.innerText };
        case "text_content":
          return { v: el.textContent };
        case "inner_html":
          return { v: el.innerHTML };
        case "input_value": {
          const target = injected.retarget(el, "follow-label") as HTMLInputElement | null;
          if (!target || !("value" in target)) throw new Error("Error: Node is not an <input>, <textarea> or <select> element");
          return { v: target.value };
        }
        case "get_attribute":
          return { v: el.getAttribute(String(msg.arg)) };
        case "is_enabled":
          return { v: injected.elementState(el, "enabled").matches };
        case "is_checked": {
          const state = injected.elementState(el, "checked");
          if (state.received === "error:notcheckbox") throw new Error("Error: Not a checkbox or radio button");
          return { v: state.matches };
        }
        case "is_editable":
          return { v: injected.elementState(el, "editable").matches };
      }
      throw new Error(`Unknown read: ${msg.what}`);
    });
    if (!value) {
      throw new RunnerTimeoutError(
        `Locator.${msg.what}: Timeout ${deadline.ms}ms exceeded.\nCall log:\n  - waiting for ${this.locatorText(injectedForLog, msg.selector).replace(/^page\./, "")}`,
      );
    }
    return value.v;
  }

  private async action(msg: CallMessage) {
    const deadline = new Deadline(msg.timeout ?? 30_000);
    const kind = msg.kind!;
    let label = `${msg.selector}.${msg.desc}`;
    let injectedForLog: Injected | null = null;
    let lastLog = "";
    let done: ((state: "passed" | "failed") => void) | null = null;
    const states =
      kind === "fill" || kind === "type"
        ? ["visible", "enabled", "editable"]
        : kind === "focus"
          ? []
          : kind === "hover"
            ? ["visible", "stable"]
            : ["visible", "enabled", "stable"];
    const pointer = ["click", "dblclick", "check", "uncheck", "hover"].includes(kind);

    try {
      for (;;) {
        const found = await this.poll(deadline, async () => {
          const { injected, element, win } = await this.resolveOne(msg.selector!);
          if (!done) {
            injectedForLog = injected;
            label = `${this.locatorText(injected, msg.selector)}.${msg.desc}`;
            done = this.step(label, msg.line);
          }
          if (!element) {
            lastLog = `waiting for ${this.locatorText(injected, msg.selector).replace(/^page\./, "")}`;
            return undefined;
          }
          if (!msg.force && states.length) {
            const check = await injected.checkElementStates(element, states, true);
            if (check === "error:notconnected") return undefined;
            if (check && "missingState" in check) {
              lastLog = `element is not ${check.missingState}`;
              return undefined;
            }
          }
          if (pointer) {
            element.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
            if (!msg.force) {
              const point = this.centre(element);
              const hit = injected.expectHitTarget(point, element);
              if (hit !== "done") {
                lastLog = `${hit.hitTargetDescription} intercepts pointer events`;
                return undefined;
              }
            }
          }
          return { injected, element, win };
        });
        if (!found) {
          const what = kind === "select_option" ? "selectOption" : kind;
          throw new RunnerTimeoutError(
            `Locator.${what}: Timeout ${deadline.ms}ms exceeded.\nCall log:\n  - waiting for ${this.locatorText(injectedForLog, msg.selector).replace(/^page\./, "")}` +
              (lastLog && !lastLog.startsWith("waiting for") ? `\n  - ${lastLog}` : ""),
          );
        }
        this.highlight(found.element, label.replace(/^page\./, ""));
        await this.pause(deadline);
        if (!found.element.isConnected) continue; // the page changed during the pause: find it again
        const outcome = await this.perform(kind, msg, found.injected, found.element, found.win as Window & typeof globalThis);
        if (outcome === "retry") {
          if (deadline.passed) throw new RunnerTimeoutError(`Locator.${kind}: Timeout ${deadline.ms}ms exceeded.`);
          await this.sleep(100);
          continue;
        }
        (done as ((state: "passed" | "failed") => void) | null)?.("passed");
        return outcome === "done" ? null : outcome;
      }
    } catch (error) {
      (done as ((state: "passed" | "failed") => void) | null)?.("failed");
      throw error;
    }
  }

  private centre(element: Element) {
    const r = element.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  private mouse(win: Window & typeof globalThis, target: Element, type: string, point: { x: number; y: number }, detail = 1) {
    const init = {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX: point.x,
      clientY: point.y,
      view: win,
      button: 0,
      buttons: type.endsWith("down") ? 1 : 0,
      detail,
    };
    const Ctor = type.startsWith("pointer") ? win.PointerEvent : win.MouseEvent;
    target.dispatchEvent(new Ctor(type, type.startsWith("pointer") ? { ...init, pointerId: 1, pointerType: "mouse", isPrimary: true } : init));
  }

  private click(win: Window & typeof globalThis, element: Element, count = 1) {
    const point = this.centre(element);
    const target = win.document.elementFromPoint(point.x, point.y) ?? element;
    for (const type of ["pointerover", "mouseover", "pointermove", "mousemove"]) this.mouse(win, target, type, point);
    for (let i = 1; i <= count; i++) {
      this.mouse(win, target, "pointerdown", point, i);
      this.mouse(win, target, "mousedown", point, i);
      const focusable = (target as HTMLElement).closest?.(
        "a[href], button, input, select, textarea, [tabindex], [contenteditable]",
      ) as HTMLElement | null;
      focusable?.focus({ preventScroll: true });
      this.mouse(win, target, "pointerup", point, i);
      this.mouse(win, target, "mouseup", point, i);
      // click() runs the element's default action (submit, follow a link, toggle a checkbox).
      (target as HTMLElement).click();
    }
    if (count === 2) this.mouse(win, target, "dblclick", point, 2);
  }

  private setValue(win: Window & typeof globalThis, element: Element, value: string) {
    const el = element as HTMLInputElement;
    if (el.isContentEditable) {
      el.textContent = value;
    } else {
      // The prototype's setter: React tracks the value property and would otherwise ignore the change.
      const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
      if (setter) setter.call(el, value);
      else el.value = value;
    }
    el.dispatchEvent(new win.InputEvent("input", { bubbles: true, composed: true, inputType: "insertText", data: value }));
  }

  private async perform(
    kind: string,
    msg: CallMessage,
    injected: Injected,
    element: Element,
    win: Window & typeof globalThis,
  ): Promise<"done" | "retry" | unknown> {
    switch (kind) {
      case "click":
        this.click(win, element);
        return "done";
      case "dblclick":
        this.click(win, element, 2);
        return "done";
      case "hover": {
        const point = this.centre(element);
        for (const type of ["pointerover", "pointerenter", "mouseover", "mouseenter", "pointermove", "mousemove"])
          this.mouse(win, element, type, point);
        return "done";
      }
      case "focus":
        injected.focusNode(element);
        return "done";
      case "check":
      case "uncheck": {
        const want = kind === "check" ? "checked" : "unchecked";
        const before = injected.elementState(element, want);
        if (before.received === "error:notcheckbox") throw new Error("Error: Not a checkbox or radio button");
        if (before.matches) return "done";
        this.click(win, element);
        await this.sleep(0);
        if (!injected.elementState(element, want).matches)
          throw new Error(`Error: Clicking the checkbox did not change its state`);
        return "done";
      }
      case "fill": {
        const value = String(msg.arg ?? "");
        const result = injected.fill(element, value);
        if (result === "error:notconnected") return "retry";
        if (result === "needsinput") {
          const target = injected.retarget(element, "follow-label") ?? element;
          this.setValue(win, target, value);
        }
        return "done";
      }
      case "type": {
        const target = (injected.retarget(element, "follow-label") ?? element) as HTMLInputElement;
        injected.focusNode(target);
        for (const ch of String(msg.arg ?? "")) {
          target.dispatchEvent(new win.KeyboardEvent("keydown", { key: ch, bubbles: true }));
          this.setValue(win, target, (target.value ?? "") + ch);
          target.dispatchEvent(new win.KeyboardEvent("keyup", { key: ch, bubbles: true }));
        }
        return "done";
      }
      case "press": {
        const key = String(msg.arg);
        injected.focusNode(element);
        const init = { key, bubbles: true, cancelable: true, composed: true };
        const proceed = element.dispatchEvent(new win.KeyboardEvent("keydown", init));
        if (proceed && key === "Enter") {
          const form = (element as HTMLInputElement).form;
          if (form) form.requestSubmit();
          else if (element instanceof win.HTMLButtonElement || element instanceof win.HTMLAnchorElement)
            (element as HTMLElement).click();
        }
        element.dispatchEvent(new win.KeyboardEvent("keyup", init));
        return "done";
      }
      case "select_option": {
        const result = injected.selectOptions(element, (msg.arg as unknown[]) ?? []);
        if (result === "error:optionsnotfound" || result === "error:optionnotenabled" || result === "error:notconnected")
          return "retry";
        if (typeof result === "string") throw new Error(result);
        return result;
      }
    }
    throw new Error(`Unknown action: ${kind}`);
  }

  private async expect(msg: CallMessage) {
    const options = msg.options!;
    const deadline = new Deadline(msg.timeout ?? 5000);
    const isArray = options.expression === "to.have.count" || options.expression.endsWith(".array");
    const selector = msg.selector ?? null;
    let injectedNow: Injected | null = null;
    try {
      injectedNow = (await this.ready()).injected;
    } catch {
      injectedNow = null;
    }
    const subject = this.locatorText(injectedNow, selector);
    const label = msg.kind === "wait" ? `${subject}.${msg.desc}` : `expect(${subject}).${msg.desc}`;
    const done = this.step(label, msg.line);
    const log: string[] = [`Expect "${(msg.desc ?? "").split("(")[0]}" with timeout ${deadline.ms}ms`];
    if (selector) log.push(`waiting for ${subject.replace(/^page\./, "")}`);

    // Show what is being checked (if it is there yet), then pause, then start the clock.
    if (selector && !isArray && injectedNow) {
      try {
        const { element } = await this.resolveOne(selector);
        this.highlight(element ?? null, label);
      } catch {
        // A strict mode violation is reported by the check itself, below.
      }
    }
    await this.pause(deadline);

    let matches = options.isNot;
    let received: unknown;
    let lastElement: Element | undefined;
    for (let i = 0; ; i++) {
      this.checkStopped();
      const { injected, doc } = await this.ready();
      let elements: Element[];
      if (!selector) {
        elements = [doc.documentElement];
      } else if (isArray) {
        elements = injected.querySelectorAll(injected.parseSelector(selector), doc);
      } else {
        const one = injected.querySelector(injected.parseSelector(selector), doc, true);
        elements = one ? [one] : [];
      }
      if (elements.length) {
        lastElement = elements[0];
        const result = await injected.expect(elements[0], options, elements, true);
        matches = result.matches;
        received = result.received?.value;
      } else if (options.expression === "to.have.count") {
        matches = options.expectedNumber === 0;
        received = 0;
      } else if (options.expression.endsWith(".array")) {
        matches = (options.expectedText?.length ?? 0) === 0;
        received = [];
      } else if (!options.isNot && (options.expression === "to.be.hidden" || options.expression === "to.be.detached")) {
        matches = true;
      } else if (options.isNot && (options.expression === "to.be.visible" || options.expression === "to.be.attached")) {
        matches = false;
      } else {
        matches = options.isNot;
        received = undefined;
      }
      if (matches !== options.isNot) break;
      if (deadline.passed) break;
      await this.sleep(POLL_MS[Math.min(i, POLL_MS.length - 1)] || 100);
    }

    const passed = matches !== options.isNot;
    if (!passed) {
      if (received !== undefined) log.push(`unexpected value ${JSON.stringify(received)}`);
      if (!isArray && lastElement) this.highlight(lastElement, label, true);
    } else if (!isArray && lastElement && selector) {
      this.highlight(lastElement, label);
    }
    done(passed ? "passed" : "failed");
    return { matches, received: received ?? null, log, locator: subject.replace(/^page\./, "") };
  }

  private async responseWait(msg: CallMessage) {
    const listener = this.listeners.get(msg.token!);
    if (!listener) throw new Error("expect_response was not started");
    const deadline = new Deadline(msg.timeout ?? 30_000);
    const done = this.step(`page.${msg.desc}`, msg.line);
    const found = await this.poll(deadline, async () => {
      const match = this.responses.slice(listener.since).find((r) => listener.regex.test(r.url));
      return match ?? undefined;
    });
    this.listeners.delete(msg.token!);
    if (!found) {
      done("failed");
      throw new RunnerTimeoutError(`Timeout ${deadline.ms}ms exceeded while waiting for event "response"`);
    }
    done("passed");
    return found;
  }
}
