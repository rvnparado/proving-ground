/**
 * Practice users (shown on the login page). Same users on every skin.
 * The password is public on purpose: this is a practice site.
 */
export const PRACTICE_PASSWORD = "practice123";
export const OTP_CODE = "246810";

export type PracticeUser = "alex.santos" | "locked.user" | "slow.user" | "otp.user";

export interface PracticeUserInfo {
  username: PracticeUser;
  displayName: string;
  behaviour: string;
}

export const PRACTICE_USERS: PracticeUserInfo[] = [
  { username: "alex.santos", displayName: "Alex Santos", behaviour: "Standard user" },
  { username: "locked.user", displayName: "Lock Ramos", behaviour: "Login is rejected: the account is locked" },
  { username: "slow.user", displayName: "Sol Reyes", behaviour: "Every data request takes 2.5 seconds" },
  { username: "otp.user", displayName: "Olive Tan", behaviour: "Needs a one-time code after the password" },
];

export function findUser(username: string): PracticeUserInfo | undefined {
  return PRACTICE_USERS.find((u) => u.username === username);
}
