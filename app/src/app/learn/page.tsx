import type { Metadata } from "next";
import Link from "next/link";
import { CourseList } from "@/components/landing/CourseList";
import { TESTIDS } from "@/lib/testids";

export const metadata: Metadata = { title: "Learn · Proving Ground" };

export default function LearnPage() {
  return (
    <div className="learn-index">
      <header className="learn-intro">
        <h1>Learn</h1>
        <p>
          Each module is worked like a real ticket. You read the user story, look at the manual test case you
          would normally run by hand, then write a Playwright test in Python that does the same steps for you.
        </p>
        <p>
          Stuck? Every exercise has three hints that open in order: <strong>Nudge</strong> (what to think about),{" "}
          <strong>Tool</strong> (which Playwright feature to use) and <strong>Almost</strong> (nearly complete code
          with one gap). The full solution is there too, behind a warning. Nobody is checking; you just learn
          less if you peek.
        </p>
        <p>
          New to all of this? <Link href="/learn/module-00" data-testid={TESTIDS.landing.startModule0}>Start with Module 0</Link>.
        </p>
      </header>
      <section aria-labelledby="modules-title">
        <h2 id="modules-title" className="learn-modules-title">
          Modules
        </h2>
        <CourseList variant="learn" testId={TESTIDS.learn.moduleLink} />
      </section>
    </div>
  );
}
