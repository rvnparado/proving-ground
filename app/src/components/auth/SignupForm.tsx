"use client";

import Link from "next/link";
import { useState } from "react";
import { MSG } from "@/lib/messages";
import {
  ACCOUNT_TYPES,
  COUNTRIES,
  type SignupErrors,
  type SignupValues,
  validateSignup,
} from "@/lib/signup";
import { TESTIDS } from "@/lib/testids";

function errorId(field: keyof SignupValues) {
  return `signup-${field}-error`;
}

/** Props that link an input to its error message for screen readers and tests. */
function describe(errors: SignupErrors, field: keyof SignupValues) {
  return errors[field]
    ? { "aria-invalid": true as const, "aria-describedby": errorId(field) }
    : { "aria-invalid": false as const };
}

function FieldError({ errors, field, testId }: { errors: SignupErrors; field: keyof SignupValues; testId?: string }) {
  if (!errors[field]) return null;
  return (
    <p id={errorId(field)} className="field-error" data-testid={testId}>
      {errors[field]}
    </p>
  );
}

export function SignupForm({ today }: { today: string }) {
  const [errors, setErrors] = useState<SignupErrors>({});
  const [reference, setReference] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values: SignupValues = {
      fullName: String(form.get("fullName") ?? ""),
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      accountType: String(form.get("accountType") ?? ""),
      country: String(form.get("country") ?? ""),
      dateOfBirth: String(form.get("dateOfBirth") ?? ""),
      terms: form.get("terms") === "on",
    };
    const found = validateSignup(values, today);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (res.status === 422) setErrors(data.errors ?? {});
      else if (res.ok) setReference(data.id);
      else setFormError(MSG.network);
    } catch {
      setFormError(MSG.network);
    } finally {
      setBusy(false);
    }
  }

  if (reference) {
    return (
      <div className="form-success" role="status" data-testid={TESTIDS.signup.success}>
        Account created (practice only). Your reference is {reference}.
      </div>
    );
  }

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor="signup-full-name">Full name</label>
        <input
          id="signup-full-name"
          name="fullName"
          autoComplete="name"
          data-testid={TESTIDS.signup.fullName}
          {...describe(errors, "fullName")}
        />
        <FieldError errors={errors} field="fullName" />
      </div>

      <div className="field">
        <label htmlFor="signup-email">Email</label>
        <input
          id="signup-email"
          name="email"
          type="email"
          autoComplete="email"
          data-testid={TESTIDS.signup.email}
          {...describe(errors, "email")}
        />
        <FieldError errors={errors} field="email" />
      </div>

      <div className="field">
        <label htmlFor="signup-password">Password</label>
        <input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          data-testid={TESTIDS.signup.password}
          {...describe(errors, "password")}
        />
        <FieldError errors={errors} field="password" />
      </div>

      <div className="field">
        <label htmlFor="signup-date-of-birth">Date of birth</label>
        <input
          id="signup-date-of-birth"
          name="dateOfBirth"
          type="date"
          data-testid={TESTIDS.signup.dateOfBirth}
          {...describe(errors, "dateOfBirth")}
        />
        <FieldError errors={errors} field="dateOfBirth" />
      </div>

      <fieldset className="field field--choices" {...describe(errors, "accountType")}>
        <legend>Account type</legend>
        <div className="choices">
          {ACCOUNT_TYPES.map((t) => (
            <label key={t.value} className="choice">
              <input type="radio" name="accountType" value={t.value} data-testid={TESTIDS.signup.accountType(t.value)} />
              {t.label}
            </label>
          ))}
        </div>
        <FieldError errors={errors} field="accountType" testId={TESTIDS.signup.accountTypeError} />
      </fieldset>

      <div className="field">
        <label htmlFor="signup-country">Country</label>
        <select
          id="signup-country"
          name="country"
          defaultValue=""
          data-testid={TESTIDS.signup.country}
          {...describe(errors, "country")}
        >
          <option value="" disabled>
            Select a country
          </option>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <FieldError errors={errors} field="country" />
      </div>

      <div className="field field--full">
        <label className="choice">
          <input type="checkbox" name="terms" data-testid={TESTIDS.signup.terms} {...describe(errors, "terms")} />
          I agree to the practice terms
        </label>
        <FieldError errors={errors} field="terms" testId={TESTIDS.signup.termsError} />
      </div>

      {formError && (
        <p role="alert" className="form-alert field--full">
          {formError}
        </p>
      )}

      <div className="field--full form-actions">
        <button type="submit" className="button-solid" disabled={busy} data-testid={TESTIDS.signup.submit}>
          Create account
        </button>
        <p className="form-footnote">
          Already have an account?{" "}
          <Link href="/login" data-testid={TESTIDS.signup.loginLink}>
            Log in
          </Link>
        </p>
      </div>
    </form>
  );
}
