import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LoginForm } from "@/components/auth/LoginForm";
import { PRACTICE_PASSWORD, PRACTICE_USERS } from "@/data/users";
import { getSkin } from "@/niches";
import { COOKIE, readNiche } from "@/lib/prefs";
import { TESTIDS } from "@/lib/testids";

export const metadata: Metadata = { title: "Log in · Proving Ground" };

export default async function LoginPage() {
  const store = await cookies();
  const skin = getSkin(readNiche(store.get(COOKIE.niche)?.value));

  return (
    <div className="auth-layout">
      <section className="auth-card" aria-labelledby="login-title">
        <p className="auth-brand">{skin.brand.name}</p>
        <h1 id="login-title">Log in</h1>
        <LoginForm />
      </section>

      <aside className="practice-users" aria-labelledby="practice-users-title" data-testid={TESTIDS.login.practiceUsers}>
        <h2 id="practice-users-title">Practice users</h2>
        <p>
          Every user has the same password: <code>{PRACTICE_PASSWORD}</code>
        </p>
        <table>
          <caption className="sr-only">Practice usernames and how each one behaves</caption>
          <thead>
            <tr>
              <th scope="col">Username</th>
              <th scope="col">What happens</th>
            </tr>
          </thead>
          <tbody>
            {PRACTICE_USERS.map((u) => (
              <tr key={u.username}>
                <td>
                  <code>{u.username}</code>
                </td>
                <td>{u.behaviour}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </aside>
    </div>
  );
}
