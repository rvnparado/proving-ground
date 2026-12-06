/** The 11-module course map (spec §8). v1 publishes modules 0–3. */
export interface ModuleMeta {
  n: number;
  slug: string; // "module-00"
  title: string;
  summary: string;
  available: boolean;
}

const LIST: [string, string][] = [
  ["Setup and your first test", "Install Python and VS Code, run a test, record one with codegen, open a trace."],
  ["Locators and actions", "Find fields and buttons the way a user would, then type, click and choose."],
  ["Assertions", "Turn the Expected result column into checks the test makes for you."],
  ["Waits and dynamic content", "Handle spinners, slow data and late buttons without ever using sleep."],
  ["Tricky UI", "OTP modals, iframes, new tabs, uploads, downloads, dialogs and hover."],
  ["Organising tests", "Page objects, fixtures and test data that stay readable as the suite grows."],
  ["End-to-end business flows", "Transfer funds, then filter, sort and page through transactions."],
  ["API testing and network mocking", "Call the API directly and fake slow, empty or failing responses."],
  ["Debugging and flaky tests", "Read a trace, find the race, and fix it for good."],
  ["Continuous integration", "Run the suite on every pull request with GitHub Actions."],
  ["AI-assisted testing", "Let an AI write a test, then review it like a senior tester would."],
];

export const MODULES: ModuleMeta[] = LIST.map(([title, summary], n) => ({
  n,
  slug: `module-${String(n).padStart(2, "0")}`,
  title,
  summary,
  available: n <= 3,
}));

export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/rvnparado/proving-ground";

/**
 * Practice pages shown in a lesson's side panel, first one opens by default.
 * Module 2 and 3 use the practice clock their tickets assume.
 */
export const PRACTICE_PAGES: Record<number, string[]> = {
  0: ["/", "/learn"],
  1: ["/login", "/signup"],
  2: ["/dashboard?now=2026-01-15"],
  3: ["/playground/dynamic", "/dashboard?now=2026-01-15"],
};

/** Shown at the top of each lesson: rough time, level and what the learner will be able to do. */
export const LESSON_META: Record<number, { minutes: number; level: "Beginner"; learn: [string, string, string] }> = {
  0: {
    minutes: 45,
    level: "Beginner",
    learn: [
      "Install Python, VS Code and Playwright",
      "Run a test, and record one with codegen",
      "Open a trace to see what a test did, step by step",
    ],
  },
  1: {
    minutes: 40,
    level: "Beginner",
    learn: [
      "Find fields and buttons the way a user would: by role and label",
      "Type, click, tick and choose from a dropdown",
      "Why a locator that matches two elements fails, and how to fix it",
    ],
  },
  2: {
    minutes: 35,
    level: "Beginner",
    learn: [
      "Turn the Expected result column into assertions",
      "Check exact text, counts and states with expect()",
      "Read a failing assertion's message and find the cause",
    ],
  },
  3: {
    minutes: 40,
    level: "Beginner",
    learn: [
      "Wait for spinners, slow data and late buttons without sleep",
      "Check that something appears and then disappears",
      "Wait for a network response before checking the page",
    ],
  },
};
