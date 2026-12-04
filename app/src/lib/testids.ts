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
    user: "header-user",
    logout: "logout-button",
  },
  dashboard: {
    totalBalance: "total-balance",
    accountCard: (id: string) => `account-card-${id}`,
    accountsError: "accounts-error",
    transactionsError: "transactions-error",
    txRow: (id: string) => `txn-row-${id}`,
    txStatus: (id: string) => `txn-status-${id}`,
  },
  playground: {
    loadData: "playground-load-data",
    results: "playground-results",
    showNotification: "playground-show-notification",
    submit: "playground-submit",
    submitResult: "playground-submit-result",
  },
  login: {
    username: "login-username",
    password: "login-password",
    submit: "login-submit",
    error: "login-error",
    otpCode: "otp-code",
    otpSubmit: "otp-submit",
    devInbox: "dev-inbox",
    practiceUsers: "practice-users",
    signupLink: "signup-link",
  },
  signup: {
    fullName: "signup-full-name",
    email: "signup-email",
    password: "signup-password",
    accountType: (value: string) => `signup-account-type-${value}`,
    accountTypeError: "signup-account-type-error",
    country: "signup-country",
    dateOfBirth: "signup-date-of-birth",
    terms: "signup-terms",
    termsError: "signup-terms-error",
    submit: "signup-submit",
    success: "signup-success",
    loginLink: "login-link",
  },
  landing: {
    startModule0: "start-module-0",
    github: "github-link",
    moduleLink: (n: number) => `module-link-${String(n).padStart(2, "0")}`,
    footerGithub: "footer-github-link",
  },
} as const;
