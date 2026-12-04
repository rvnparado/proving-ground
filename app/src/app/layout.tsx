import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";
import { Header } from "@/components/shell/Header";
import { MotionProvider } from "@/components/shell/MotionProvider";
import { ToastProvider } from "@/components/shell/Toast";
import { getSkin } from "@/niches";
import { COOKIE, readMotion, readNiche, readTheme } from "@/lib/prefs";
import { readSession, SESSION_COOKIE } from "@/lib/session";
import { TESTIDS } from "@/lib/testids";

export const metadata: Metadata = {
  title: "Proving Ground",
  description: "A Playwright practice site and course for manual QA testers.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const store = await cookies();
  const theme = readTheme(store.get(COOKIE.theme)?.value);
  const motion = readMotion(store.get(COOKIE.motion)?.value);
  const skin = getSkin(readNiche(store.get(COOKIE.niche)?.value));
  const user = readSession(store.get(SESSION_COOKIE)?.value);

  return (
    <html lang="en" data-theme={theme} data-motion={motion} data-niche={skin.id}>
      <body>
        <a href="#main" className="skip-link" data-testid={TESTIDS.shell.skipLink}>
          Skip to content
        </a>
        <MotionProvider motion={motion}>
          <ToastProvider>
            <Header skin={skin} theme={theme} userName={user?.displayName ?? null} />
            <main id="main" className="site-main">
              {children}
            </main>
          </ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
