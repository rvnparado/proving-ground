import Link from "next/link";
import { StepBridge } from "@/components/landing/StepBridge";
import { MODULES, REPO_URL } from "@/lib/modules";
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
        <ol className="course-list" aria-label="Course modules">
          {MODULES.map((m) => (
            <li key={m.slug} className={m.available ? "course-item" : "course-item is-later"}>
              <span className="course-num" aria-hidden>
                {m.n}
              </span>
              <div>
                <h3>
                  {m.available ? (
                    <Link href={`/learn/${m.slug}`} data-testid={TESTIDS.landing.moduleLink(m.n)}>
                      Module {m.n}: {m.title}
                    </Link>
                  ) : (
                    <>
                      Module {m.n}: {m.title}
                    </>
                  )}
                </h3>
                <p>{m.summary}</p>
                {!m.available && <p className="course-later">Coming soon</p>}
              </div>
            </li>
          ))}
        </ol>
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
