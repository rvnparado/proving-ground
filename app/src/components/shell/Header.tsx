import Link from "next/link";
import type { Skin } from "@/niches/types";
import { t } from "@/niches";
import type { Theme } from "@/lib/prefs";
import { TESTIDS } from "@/lib/testids";
import { NicheSwitcher } from "./NicheSwitcher";
import { ResetButton } from "./ResetButton";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { key: "learn", href: "/learn", copy: "nav.learn" },
  { key: "app", href: "/login", copy: "nav.app" },
  { key: "playground", href: "/playground/dynamic", copy: "nav.playground" },
] as const;

export function Header({ skin, theme }: { skin: Skin; theme: Theme }) {
  return (
    <header className="site-header">
      <p className="practice-badge" data-testid={TESTIDS.shell.badge}>
        {t(skin, "badge")}
      </p>
      <div className="header-bar">
        <Link href="/" className="wordmark" data-testid={TESTIDS.shell.homeLink}>
          <span className="wordmark-mark" aria-hidden />
          Proving Ground
        </Link>
        <nav aria-label="Main" className="main-nav">
          {NAV.map((item) => (
            <Link key={item.key} href={item.href} data-testid={TESTIDS.shell.nav(item.key)}>
              {t(skin, item.copy)}
            </Link>
          ))}
        </nav>
        <div className="header-controls">
          <NicheSwitcher current={skin.id} />
          <ResetButton />
          <ThemeToggle initial={theme} />
        </div>
      </div>
    </header>
  );
}
