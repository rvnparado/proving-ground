// Compiles ../curriculum/module-XX-*/ into src/generated/curriculum.json.
// Runs before dev, build and typecheck. The JSON is bundled into the app, so
// /learn never reads files outside app/ at runtime (works with Vercel Root
// Directory = app). Malformed lessons fail the build loudly.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(here, "..", "..", "curriculum");
const OUT = join(here, "..", "src", "generated", "curriculum.json");

const MARKERS = { "{{ticket}}": "ticket", "{{test-case}}": "testCase", "{{exercises}}": "exercises" };
const TIERS = ["Nudge", "Tool", "Almost"];
const problems = [];

function read(dir, file) {
  const path = join(SOURCE, dir, file);
  if (!existsSync(path)) {
    problems.push(`${dir}/${file} is missing`);
    return "";
  }
  return readFileSync(path, "utf8").replace(/\r\n/g, "\n").trim();
}

/** README → title + ordered segments of markdown and include markers. */
function parseReadme(dir, text) {
  const lines = text.split("\n");
  const titleLine = lines.findIndex((l) => l.startsWith("# "));
  if (titleLine === -1) problems.push(`${dir}/README.md needs a "# Module N: title" first heading`);
  const title = titleLine === -1 ? dir : lines[titleLine].slice(2).trim();
  const body = lines.filter((_, i) => i !== titleLine).join("\n");

  const segments = [];
  let rest = body;
  const seen = new Set();
  const pattern = /\{\{(ticket|test-case|exercises)\}\}/;
  for (let m = rest.match(pattern); m; m = rest.match(pattern)) {
    const before = rest.slice(0, m.index).trim();
    if (before) segments.push({ type: "md", text: before });
    const type = MARKERS[m[0]];
    if (seen.has(type)) problems.push(`${dir}/README.md uses ${m[0]} twice`);
    seen.add(type);
    segments.push({ type });
    rest = rest.slice(m.index + m[0].length);
  }
  if (rest.trim()) segments.push({ type: "md", text: rest.trim() });
  for (const [marker, type] of Object.entries(MARKERS)) {
    if (!seen.has(type)) problems.push(`${dir}/README.md is missing the ${marker} marker`);
  }
  return { title, segments };
}

/** hints.md → exercises. "## Exercise N: title", task text, then ### Nudge / ### Tool / ### Almost. */
function parseHints(dir, text) {
  const blocks = text.split(/^## /m).slice(1);
  if (blocks.length < 1) problems.push(`${dir}/hints.md has no "## Exercise N: title" sections`);
  return blocks.map((block, i) => {
    const [heading, ...bodyLines] = block.split("\n");
    const m = heading.match(/^Exercise (\d+):\s*(.+)$/);
    const where = `${dir}/hints.md exercise ${i + 1}`;
    if (!m || Number(m[1]) !== i + 1) problems.push(`${where}: heading must be "## Exercise ${i + 1}: title"`);
    const parts = bodyLines.join("\n").split(/^### /m);
    const task = parts[0].trim();
    if (!task) problems.push(`${where}: add the task text before ### Nudge`);
    const tiers = {};
    for (const part of parts.slice(1)) {
      const [name, ...content] = part.split("\n");
      tiers[name.trim()] = content.join("\n").trim();
    }
    for (const tier of TIERS) {
      if (!tiers[tier]) problems.push(`${where}: missing "### ${tier}"`);
    }
    if (tiers.Almost && !tiers.Almost.includes("____")) problems.push(`${where}: Almost must contain one ____ gap`);
    // The browser runner's starter code names the test the task asks for: the first `test_…` in the task.
    const test = task.match(/`(test_[a-z0-9_]+)`/)?.[1];
    if (!test) problems.push(`${where}: the task must name its test in backticks, e.g. \`test_login_success\``);
    return {
      test: test ?? "test_exercise",
      n: i + 1,
      title: m ? m[2].trim() : heading.trim(),
      task,
      nudge: tiers.Nudge ?? "",
      tool: tiers.Tool ?? "",
      almost: tiers.Almost ?? "",
    };
  });
}

/**
 * checks.md → the browser runner's Submit checks, per exercise. One check per line:
 * "- <must|tip> <kind> <arguments> | <what to fix> | <why it matters> | <nudge|tool|almost>".
 * Arguments are words or "quoted strings" (JSON) or numbers; method alternatives use "/".
 */
const CHECK_KINDS = {
  "uses-text": [1, 9],
  calls: [1, 2],
  asserts: [1, 1],
  "asserts-text": [1, 9],
  "asserts-count": [1, 1],
  "asserts-not-text": [1, 1],
  within: [2, 2],
  forbids: [1, 1],
  "uses-attr": [1, 1],
};
const CHECK_TIERS = ["nudge", "tool", "almost"];

function parseCheckArgs(text) {
  const args = [];
  const pattern = /\s*("(?:[^"\\]|\\.)*"|[^\s]+)/g;
  for (let m = pattern.exec(text); m; m = pattern.exec(text)) {
    const token = m[1];
    if (token.startsWith('"')) args.push(JSON.parse(token));
    else if (/^-?\d+$/.test(token)) args.push(Number(token));
    else args.push(token);
  }
  return args;
}

function parseChecks(dir, text, exerciseCount) {
  const byExercise = {};
  if (!text) return byExercise;
  const blocks = text.split(/^## /m).slice(1);
  for (const block of blocks) {
    const [heading, ...lines] = block.split("\n");
    const m = heading.match(/^Exercise (\d+)\s*$/);
    if (!m) {
      problems.push(`${dir}/checks.md: heading must be "## Exercise N", got "## ${heading}"`);
      continue;
    }
    const n = Number(m[1]);
    if (n < 1 || n > exerciseCount) problems.push(`${dir}/checks.md: there is no exercise ${n}`);
    const checks = [];
    for (const line of lines.filter((l) => l.startsWith("- "))) {
      const where = `${dir}/checks.md exercise ${n}: "${line.slice(0, 60)}"`;
      const fields = line.slice(2).split(" | ");
      if (fields.length !== 4) {
        problems.push(`${where}: needs 4 fields separated by " | "`);
        continue;
      }
      const [head, message, why, tier] = fields.map((f) => f.trim());
      const [severity, kind, ...rest] = head.split(/\s+/);
      const args = parseCheckArgs(head.slice(head.indexOf(kind) + kind.length));
      if (!["must", "tip"].includes(severity)) problems.push(`${where}: severity must be "must" or "tip"`);
      if (!(kind in CHECK_KINDS)) problems.push(`${where}: unknown check kind "${kind}"`);
      else {
        const [min, max] = CHECK_KINDS[kind];
        if (args.length < min || args.length > max) problems.push(`${where}: ${kind} takes ${min}–${max} argument(s)`);
      }
      if (!CHECK_TIERS.includes(tier)) problems.push(`${where}: unknown hint tier "${tier}"`);
      if (!message || !why) problems.push(`${where}: needs a message and a reason`);
      void rest;
      checks.push({ severity, kind, args, message, why, tier });
    }
    byExercise[n] = checks;
  }
  return byExercise;
}

const modules = {};
const dirs = existsSync(SOURCE)
  ? readdirSync(SOURCE, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^module-\d{2}-/.test(d.name))
      .map((d) => d.name)
      .sort()
  : [];

for (const dir of dirs) {
  const slug = dir.slice(0, "module-00".length);
  const readme = parseReadme(dir, read(dir, "README.md"));
  modules[slug] = {
    slug,
    dir,
    title: readme.title,
    segments: readme.segments,
    ticket: read(dir, "ticket.md"),
    testCase: read(dir, "test-case.md"),
    exercises: parseHints(dir, read(dir, "hints.md")),
  };
  const checksPath = join(SOURCE, dir, "checks.md");
  const checks = existsSync(checksPath)
    ? parseChecks(dir, readFileSync(checksPath, "utf8").replace(/\r\n/g, "\n"), modules[slug].exercises.length)
    : {};
  for (const exercise of modules[slug].exercises) exercise.checks = checks[exercise.n] ?? [];
}

if (problems.length) {
  console.error("Curriculum problems:\n- " + problems.join("\n- "));
  process.exit(1);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ modules }, null, 2) + "\n");
console.log(`curriculum: ${Object.keys(modules).length} module(s) → src/generated/curriculum.json`);

// The changelog lives at the repo root for GitHub readers; /changelog renders it from this JSON.
const CHANGELOG = join(here, "..", "..", "CHANGELOG.md");
const CHANGELOG_OUT = join(here, "..", "src", "generated", "changelog.json");
const changelogText = readFileSync(CHANGELOG, "utf8").replace(/\r\n/g, "\n");
const releases = changelogText
  .split(/^## /m)
  .slice(1)
  .map((chunk) => {
    const [head, ...body] = chunk.split("\n");
    const m = head.match(/^(\d+\.\d+\.\d+) · (\d{4}-\d{2}-\d{2})$/);
    if (!m) {
      console.error(`CHANGELOG.md: release heading must be "## X.Y.Z · YYYY-MM-DD", got "## ${head}"`);
      process.exit(1);
    }
    return { version: m[1], date: m[2], body: body.join("\n").trim() };
  });
writeFileSync(CHANGELOG_OUT, JSON.stringify({ releases }, null, 2) + "\n");
console.log(`changelog: ${releases.length} release(s) → src/generated/changelog.json`);
