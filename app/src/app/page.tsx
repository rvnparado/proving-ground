import Link from "next/link";
import { CourseList } from "@/components/landing/CourseList";
import { StepBridge } from "@/components/landing/StepBridge";
import { REPO_URL } from "@/lib/modules";
import { TESTIDS } from "@/lib/testids";

export default function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">Turn the test cases you already write into Playwright tests.</h1>
          <p className="hero-lede">
            A free course for manual QA testers. Every lesson starts from a test case you would write in
            Zephyr and ends with a Python test that passes in CI. You practise on Kaha Bank, a fake bank
            built to be tested.
          </p>
          <div className="hero-actions">
            <Link href="/learn/module-00" className="button-primary" data-testid={TESTIDS.landing.startModule0}>
              Start Module 0
            </Link>
            <a href={REPO_URL} className="button-secondary" data-testid={TESTIDS.landing.github}>
              View on GitHub
            </a>
          </div>
        </div>
        <StepBridge />
      </section>

      <section className="course" aria-labelledby="course-title">
        <div className="course-intro">
          <h2 id="course-title">The course</h2>
          <p>
            Eleven modules, in order. Modules 0 to 3 are ready now; the rest are on the roadmap and open as
            GitHub issues.
          </p>
        </div>
        <CourseList testId={TESTIDS.landing.moduleLink} />
      </section>

      <footer className="site-footer">
        <p>
          MIT licensed. Kaha Bank is fictional: no real bank, money or personal data is involved.{" "}
          <a href={REPO_URL} data-testid={TESTIDS.landing.footerGithub}>
            Source code on GitHub
          </a>
        </p>
      </footer>
    </>
  );
}
