// Prepares the in-browser exercise runner's assets in public/ (git-ignored, rebuilt on dev and build):
// - public/pyodide/: Python compiled to WebAssembly, copied from the pinned `pyodide` package, so the
//   site loads nothing from another origin (CLAUDE.md rule 3).
// - public/runner/injected.js: Playwright's own in-page engine (locators, actionability checks, expect
//   matchers), extracted from the pinned `playwright-core` package. Apache-2.0; see public/runner/NOTICE.md.
// A missing piece fails the build loudly.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, "..");
const require = createRequire(import.meta.url);

function fail(message) {
  console.error(`runner assets: ${message}`);
  process.exit(1);
}

// 1. Pyodide
const pyodideDir = dirname(require.resolve("pyodide/package.json"));
const pyodideOut = join(app, "public", "pyodide");
mkdirSync(pyodideOut, { recursive: true });
for (const file of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  const from = join(pyodideDir, file);
  if (!existsSync(from)) fail(`pyodide/${file} is missing (is pyodide installed?)`);
  copyFileSync(from, join(pyodideOut, file));
}
const pyodideVersion = JSON.parse(readFileSync(join(pyodideDir, "package.json"), "utf8")).version;

// 2. Playwright's injected script
const coreDir = dirname(require.resolve("playwright-core/package.json"));
const coreVersion = JSON.parse(readFileSync(join(coreDir, "package.json"), "utf8")).version;
let source = null;
const generated = join(coreDir, "lib", "generated", "injectedScriptSource.js");
if (existsSync(generated)) {
  source = require(generated).source;
} else {
  const bundle = readFileSync(join(coreDir, "lib", "coreBundle.js"), "utf8");
  const marker = '"packages/playwright-core/src/generated/injectedScriptSource.ts"() {';
  const at = bundle.indexOf(marker);
  if (at === -1) fail(`playwright-core ${coreVersion}: injected script not found in lib/coreBundle.js`);
  const start = bundle.indexOf("= '", at) + 2;
  const end = bundle.indexOf("';\n", start) + 1;
  source = new Function(`return ${bundle.slice(start, end)}`)();
}
if (typeof source !== "string" || !source.includes("InjectedScript")) fail("the injected script looks wrong");
const runnerOut = join(app, "public", "runner");
mkdirSync(runnerOut, { recursive: true });
writeFileSync(
  join(runnerOut, "injected.js"),
  `// Playwright ${coreVersion} injected script. Copyright Microsoft Corporation, Apache License 2.0.\n` +
    `// Extracted by app/scripts/build-runtime.mjs. Do not edit.\n` +
    source,
);
writeFileSync(join(runnerOut, "versions.json"), JSON.stringify({ pyodide: pyodideVersion, playwright: coreVersion }) + "\n");
console.log(`runner assets: pyodide ${pyodideVersion}, playwright-core ${coreVersion} injected script`);
