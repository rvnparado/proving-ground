import Link from "next/link";
import pkg from "../../../package.json";
import { REPO_URL } from "@/lib/modules";
import { TESTIDS } from "@/lib/testids";
import { Mark } from "./Mark";

const F = TESTIDS.footer;

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Link href="/" className="wordmark" data-testid={F.home}>
            <Mark />
            Proving Ground
          </Link>
          <p>A free Playwright course and practice site for manual QA testers.</p>
        </div>
        <nav aria-label="Learn" className="footer-nav">
          <h2>Learn</h2>
          <ul>
            <li>
              <Link href="/learn" data-testid={F.modules}>
                Modules
              </Link>
            </li>
            <li>
              <Link href="/learn#roadmap" data-testid={F.roadmap}>
                Roadmap
              </Link>
            </li>
            <li>
              <Link href="/changelog" data-testid={F.changelog}>
                Changelog
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Project" className="footer-nav">
          <h2>Project</h2>
          <ul>
            <li>
              <Link href="/about" data-testid={F.about}>
                About
              </Link>
            </li>
            <li>
              <a href={REPO_URL} data-testid={F.github}>
                GitHub
              </a>
            </li>
            <li>
              <a href={`${REPO_URL}/issues/new/choose`} data-testid={F.report}>
                Report a problem
              </a>
            </li>
            <li>
              <a href={`${REPO_URL}/blob/main/LICENSE`} data-testid={F.license}>
                MIT licence
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="footer-legal">
        <p>Kaha Bank is fictional: no real bank, money or personal data is involved.</p>
        <p data-testid={F.version}>v{pkg.version}</p>
      </div>
    </footer>
  );
}
