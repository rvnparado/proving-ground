/** User-facing messages that tests assert on. Change them here only. */
export const MSG = {
  wrongCredentials: "Username or password is incorrect.",
  locked: "This account is locked. Please contact support.",
  invalidCode: "That code is not valid.",
  otpNotPending: "Log in with your password first.",
  notLoggedIn: "Not logged in.",
  network: "Something went wrong. Check that the site is running and try again.",
} as const;
