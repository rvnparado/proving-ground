import type { Metadata } from "next";
import Link from "next/link";
import { REPO_URL } from "@/lib/modules";

export const metadata: Metadata = {
  title: "About · Proving Ground",
  description: "Why Proving Ground exists, who it is for, and how it is built.",
};

export default function AboutPage() {
  return (
    <article className="prose-page" aria-labelledby="about-title">
      <h1 id="about-title">About Proving Ground</h1>
      <p className="lede">
        Proving Ground is a free course and practice site for manual QA testers who want to automate. It starts from
        what a manual tester already writes, tickets and test cases, and turns each one into a Playwright test in
        Python.
      </p>

      <h2>Why it exists</h2>
      <p>
        Most automation courses start with code. Manual testers already know how to test; what&apos;s missing is the
        bridge from a step in a test case to a line of code. Every lesson here is that bridge: read the ticket, run the
        test case by hand on the practice page beside the lesson, then automate it.
      </p>

      <h2>Built to be tested</h2>
      <ul>
        <li>
          Kaha Bank is a fictional bank with fixed data: the same balance and transactions on every run, and a
          practice clock so dates never drift.
        </li>
        <li>
          Slow users, late buttons and disappearing messages are switched on deliberately, so you learn to wait the
          right way instead of adding sleeps.
        </li>
        <li>Every control has an accessible name and a test ID. Accessibility scores 100 in Lighthouse.</li>
        <li>
          Every reference test runs on each change, three times in a row, to catch flaky tests before learners do.
        </li>
      </ul>

      <h2>How a lesson works</h2>
      <p>
        Each exercise has three hints that open in order: a nudge, the Playwright feature to use, then almost-complete
        code with one gap. The full solution is there too, behind a warning. Nobody is checking; you just learn less if
        you peek.
      </p>

      <h2>What&apos;s next</h2>
      <p>
        Seven more modules are planned, from tricky UI and API testing to debugging flaky tests and reviewing
        AI-written tests.{" "}
        <Link href="/learn#roadmap" className="text-link" data-testid="about-roadmap-link">
          See the roadmap
        </Link>{" "}
        or follow along on GitHub.
      </p>

      <h2>Open source</h2>
      <p>
        The site, the lessons and the tests are{" "}
        <a href={`${REPO_URL}/blob/main/LICENSE`} className="text-link" data-testid="about-license-link">
          MIT licensed
        </a>
        . Found a mistake? Every lesson has a link to report it on GitHub.
      </p>
    </article>
  );
}
