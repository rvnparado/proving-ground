import type { Metadata } from "next";
import { cookies } from "next/headers";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";
import { Footer } from "@/components/shell/Footer";
import { Header } from "@/components/shell/Header";
import { MotionProvider } from "@/components/shell/MotionProvider";
import { ToastProvider } from "@/components/shell/Toast";
import { getSkin } from "@/niches";
import { COOKIE, readMotion, readNiche, readTheme } from "@/lib/prefs";
import { readSession, SESSION_COOKIE } from "@/lib/session";
import { TESTIDS } from "@/lib/testids";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://proving-ground-khaki.vercel.app";
const DESCRIPTION =
  "A free course for manual QA testers: turn the test cases you already write into Playwright tests in Python.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Proving Ground",
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "Proving Ground", title: "Proving Ground", description: DESCRIPTION, url: "/" },
  twitter: { card: "summary_large_image", title: "Proving Ground", description: DESCRIPTION },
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
            <Footer />
          </ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
