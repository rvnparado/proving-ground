/**
 * Typed access to the compiled curriculum (see scripts/build-curriculum.mjs).
 * Source of truth: the README, ticket, test-case and hints files in ../curriculum/module-XX-name/
 */
import compiled from "@/generated/curriculum.json";
import { MODULES, type ModuleMeta, REPO_URL } from "./modules";

export type Segment = { type: "md"; text: string } | { type: "ticket" } | { type: "testCase" } | { type: "exercises" };

/** A Submit check from curriculum/module-NN/checks.md (see scripts/build-curriculum.mjs). */
export interface Check {
  severity: "must" | "tip";
  kind: string;
  args: (string | number)[];
  message: string;
  why: string;
  tier: "nudge" | "tool" | "almost";
}

export interface Exercise {
  n: number;
  /** The test function the task asks for; the browser runner's starter code uses it. */
  test: string;
  checks: Check[];
  title: string;
  task: string;
  nudge: string;
  tool: string;
  almost: string;
}

export interface Lesson {
  slug: string;
  dir: string;
  title: string;
  segments: Segment[];
  ticket: string;
  testCase: string;
  exercises: Exercise[];
}

const lessons = (compiled as { modules: Record<string, Lesson> }).modules;

/** A published lesson, or null for unknown / coming-soon modules. */
export function getLesson(slug: string): { meta: ModuleMeta; lesson: Lesson } | null {
  const meta = MODULES.find((m) => m.slug === slug && m.available);
  const lesson = lessons[slug];
  return meta && lesson ? { meta, lesson } : null;
}

export function solutionUrl(slug: string): string {
  return `${REPO_URL}/blob/main/tests/python/solutions/test_${slug.replace("-", "")}.py`;
}
