// The exercise runner's Python worker: a background thread that runs the learner's test code.
//
// Python's Playwright calls are synchronous, as in the real sync API. Each call is posted to the
// lesson page, which acts on the practice frame; this thread waits for the answer on a
// SharedArrayBuffer (Atomics.wait), so the learner's code reads like ordinary Playwright.
import { loadPyodide } from "/pyodide/pyodide.mjs";

const PY_FILES = [
  "_pg_strings.py",
  "pytest.py",
  "pg_runner.py",
  "pg_checks.py",
  "playwright/__init__.py",
  "playwright/sync_api.py",
];

let pyodide = null;
let ctrl = null; // Int32Array: [0] = state (0 waiting, 1 answered), [1] = answer length in bytes
let data = null; // Uint8Array: the answer, UTF-8 JSON
const decoder = new TextDecoder();

function call(json) {
  Atomics.store(ctrl, 0, 0);
  postMessage({ type: "call", payload: json });
  Atomics.wait(ctrl, 0, 0);
  const length = Atomics.load(ctrl, 1);
  // TextDecoder does not read shared memory directly: copy first.
  return decoder.decode(data.slice(0, length));
}

async function init({ ctrlBuffer, dataBuffer, interruptBuffer, version }) {
  ctrl = new Int32Array(ctrlBuffer);
  data = new Uint8Array(dataBuffer);
  pyodide = await loadPyodide({ indexURL: "/pyodide/" });
  pyodide.setInterruptBuffer(new Int32Array(interruptBuffer));
  pyodide.registerJsModule("pg_bridge", { call });
  const root = "/home/pyodide/pg";
  pyodide.FS.mkdirTree(`${root}/playwright`);
  await Promise.all(
    PY_FILES.map(async (file) => {
      const response = await fetch(`/runner/py/${file}?v=${encodeURIComponent(version)}`);
      if (!response.ok) throw new Error(`Could not load the runner file ${file} (${response.status})`);
      pyodide.FS.writeFile(`${root}/${file}`, await response.text());
    }),
  );
  pyodide.runPython(`import sys\nsys.path.insert(0, ${JSON.stringify(root)})\nimport pg_runner`);
}

self.onmessage = async (event) => {
  const message = event.data;
  try {
    if (message.type === "init") {
      await init(message);
      postMessage({ type: "ready" });
    } else if (message.type === "run") {
      const run = pyodide.globals.get("pg_runner").run;
      const result = run(message.code, message.baseUrl);
      postMessage({ type: "done", id: message.id, result });
    } else if (message.type === "check") {
      const checks = pyodide.pyimport("pg_checks");
      const result = checks.check(message.code, JSON.stringify(message.exercise));
      postMessage({ type: "checked", id: message.id, result });
    }
  } catch (error) {
    postMessage({ type: message.type === "init" ? "init-error" : "failed", id: message.id, message: String(error) });
  }
};
