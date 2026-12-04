/**
 * Signup validation, shared by the browser (instant feedback) and
 * POST /api/signup (the server never trusts the browser).
 */
export const COUNTRIES = [
  { code: "PH", name: "Philippines" },
  { code: "SG", name: "Singapore" },
  { code: "US", name: "United States" },
] as const;

export const ACCOUNT_TYPES = [
  { value: "personal", label: "Personal" },
  { value: "business", label: "Business" },
] as const;

export interface SignupValues {
  fullName: string;
  email: string;
  password: string;
  accountType: string;
  country: string;
  dateOfBirth: string; // YYYY-MM-DD
  terms: boolean;
}

export type SignupErrors = Partial<Record<keyof SignupValues, string>>;

/** Deterministic: every successful practice signup gets this reference. */
export const SIGNUP_REFERENCE = "PG-0001";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** `today` is YYYY-MM-DD from the practice clock, so the age rule is deterministic. */
export function validateSignup(v: SignupValues, today: string): SignupErrors {
  const errors: SignupErrors = {};
  if (v.fullName.trim().length < 2) errors.fullName = "Enter your full name.";
  if (!v.email.trim()) errors.email = "Enter your email address.";
  else if (!EMAIL_RE.test(v.email.trim())) errors.email = "Enter a valid email address.";
  if (v.password.length < 8) errors.password = "Use at least 8 characters.";
  if (!ACCOUNT_TYPES.some((t) => t.value === v.accountType)) errors.accountType = "Choose an account type.";
  if (!COUNTRIES.some((c) => c.code === v.country)) errors.country = "Choose a country.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.dateOfBirth)) errors.dateOfBirth = "Enter your date of birth.";
  else if (!isAdult(v.dateOfBirth, today)) errors.dateOfBirth = "You must be 18 or older.";
  if (!v.terms) errors.terms = "Accept the practice terms to continue.";
  return errors;
}

function isAdult(dob: string, today: string): boolean {
  const [y, m, d] = dob.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const age = ty - y - (tm < m || (tm === m && td < d) ? 1 : 0);
  return age >= 18;
}

/** Coerce an unknown JSON body into SignupValues (missing fields become empty). */
export function toSignupValues(body: Record<string, unknown>): SignupValues {
  const s = (k: string) => (typeof body[k] === "string" ? (body[k] as string) : "");
  return {
    fullName: s("fullName"),
    email: s("email"),
    password: s("password"),
    accountType: s("accountType"),
    country: s("country"),
    dateOfBirth: s("dateOfBirth"),
    terms: body.terms === true,
  };
}
