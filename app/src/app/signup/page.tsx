import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SignupForm } from "@/components/auth/SignupForm";
import { getNow } from "@/lib/clock";
import { isoDay } from "@/lib/format";
import { COOKIE, readNiche } from "@/lib/prefs";
import { getSkin } from "@/niches";

export const metadata: Metadata = { title: "Create an account · Proving Ground" };

export default async function SignupPage() {
  const store = await cookies();
  const skin = getSkin(readNiche(store.get(COOKIE.niche)?.value));
  const today = isoDay(getNow(store.get(COOKIE.now)?.value));

  return (
    <div className="auth-layout auth-layout--single">
      <section className="auth-card auth-card--wide" aria-labelledby="signup-title">
        <p className="auth-brand">{skin.brand.name}</p>
        <h1 id="signup-title">Create an account</h1>
        <p className="form-hint">Practice only: nothing you type here is saved or sent anywhere else.</p>
        <SignupForm today={today} />
      </section>
    </div>
  );
}
