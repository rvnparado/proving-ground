"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { COOKIE, type Theme } from "@/lib/prefs";
import { TESTIDS } from "@/lib/testids";

const ONE_YEAR = 60 * 60 * 24 * 365;

export function ThemeToggle({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function toggle() {
    document.documentElement.dataset.theme = next;
    document.cookie = `${COOKIE.theme}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
    setTheme(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} theme`}
      data-testid={TESTIDS.shell.themeToggle}
      className="icon-button"
    >
      {theme === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </button>
  );
}
