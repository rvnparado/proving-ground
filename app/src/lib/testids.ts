/**
 * Every data-testid on the site, in one place. Skins never change these
 * (skin invariant): tests that use them pass on every niche.
 */
export const TESTIDS = {
  shell: {
    badge: "practice-badge",
    homeLink: "nav-home",
    nav: (key: string) => `nav-${key}`,
    nicheSwitcher: "niche-switcher",
    themeToggle: "theme-toggle",
    resetButton: "reset-practice-data",
    toast: "toast",
    skipLink: "skip-to-content",
  },
  landing: {
    startModule0: "start-module-0",
    github: "github-link",
    moduleLink: (n: number) => `module-link-${String(n).padStart(2, "0")}`,
    footerGithub: "footer-github-link",
  },
} as const;
