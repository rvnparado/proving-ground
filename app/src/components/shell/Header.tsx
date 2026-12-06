import Link from "next/link";
import type { Skin } from "@/niches/types";
import { t } from "@/niches";
import type { Theme } from "@/lib/prefs";
import { TESTIDS } from "@/lib/testids";
import { BankOnly } from "./BankOnly";
import { LogoutButton } from "./LogoutButton";
import { Mark } from "./Mark";
import { NicheSwitcher } from "./NicheSwitcher";
import { ResetButton } from "./ResetButton";
import { ThemeToggle } from "./ThemeToggle";

const NAV = [
  { key: "learn", href: "/learn", copy: "nav.learn" },
  { key: "app", href: "/login", copy: "nav.app" },
  { key: "playground", href: "/playground/dynamic", copy: "nav.playground" },
] as const;

export function Header({ skin, theme, userName }: { skin: Skin; theme: Theme; userName: string | null }) {
  return (
    <header className="site-header">
      <p className="practice-badge" data-testid={TESTIDS.shell.badge}>
        {t(skin, "badge")}
      </p>
      <div className="header-bar">
        <Link href="/" className="wordmark" data-testid={TESTIDS.shell.homeLink}>
          <Mark />
          Proving Ground
        </Link>
        <nav aria-label="Main" className="main-nav">
          {NAV.map((item) => (
            <Link
              key={item.key}
              href={item.key === "app" && userName ? "/dashboard" : item.href} data-testid={TESTIDS.shell.nav(item.key)}>
              {t(skin, item.copy)}
            </Link>
          ))}
        </nav>
        <div className="header-controls">
          {userName && (
            <p className="header-user" data-testid={TESTIDS.shell.user}>
              {userName}
            </p>
          )}
          <BankOnly>
            <NicheSwitcher current={skin.id} />
            <ResetButton />
          </BankOnly>
          <ThemeToggle initial={theme} />
          {userName && <LogoutButton />}
        </div>
      </div>
    </header>
  );
}
