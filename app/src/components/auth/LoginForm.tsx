"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { OTP_CODE } from "@/data/users";
import { MSG } from "@/lib/messages";
import { TESTIDS } from "@/lib/testids";

type Step = "password" | "otp";

export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("password");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function post(url: string, body: object): Promise<Record<string, unknown> | null> {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : MSG.network);
        return null;
      }
      return data;
    } catch {
      setError(MSG.network);
      return null;
    } finally {
      setBusy(false);
    }
  }

  function goToDashboard() {
    router.push("/dashboard");
    router.refresh();
  }

  async function submitPassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = await post("/api/login", {
      username: form.get("username"),
      password: form.get("password"),
    });
    if (!data) return;
    if (data.otpRequired) setStep("otp");
    else goToDashboard();
  }

  async function submitOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = await post("/api/login/otp", { code: form.get("code") });
    if (data) goToDashboard();
  }

  const errorBox = error && (
    <p role="alert" className="form-alert" data-testid={TESTIDS.login.error}>
      {error}
    </p>
  );

  if (step === "otp") {
    return (
      <>
        <form className="form-stack" onSubmit={submitOtp} noValidate>
          <p className="form-hint">We sent a 6-digit code to your dev inbox below.</p>
          <div className="field">
            <label htmlFor="otp-code">One-time code</label>
            <input
              id="otp-code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              data-testid={TESTIDS.login.otpCode}
            />
          </div>
          {errorBox}
          <button type="submit" className="button-solid" disabled={busy} data-testid={TESTIDS.login.otpSubmit}>
            Verify code
          </button>
        </form>
        <section className="dev-inbox" aria-labelledby="dev-inbox-title" data-testid={TESTIDS.login.devInbox}>
          <h2 id="dev-inbox-title">Dev inbox</h2>
          <p>
            Your one-time code is <strong>{OTP_CODE}</strong>. On a real site this would arrive by text
            message; here it is shown so your test can read it.
          </p>
        </section>
      </>
    );
  }

  return (
    <form className="form-stack" onSubmit={submitPassword} noValidate>
      <div className="field">
        <label htmlFor="login-username">Username</label>
        <input
          id="login-username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          data-testid={TESTIDS.login.username}
        />
      </div>
      <div className="field">
        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          data-testid={TESTIDS.login.password}
        />
      </div>
      {errorBox}
      <button type="submit" className="button-solid" disabled={busy} data-testid={TESTIDS.login.submit}>
        Log in
      </button>
      <p className="form-footnote">
        New here?{" "}
        <Link href="/signup" data-testid={TESTIDS.login.signupLink}>
          Create an account
        </Link>
      </p>
    </form>
  );
}
