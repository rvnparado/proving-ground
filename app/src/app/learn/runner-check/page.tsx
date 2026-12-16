import type { Metadata } from "next";
import { RunnerCheck } from "@/components/learn/RunnerCheck";

// Not linked and not indexed: the site tests use it to run whole reference files in the
// browser runner, proving it agrees with real Playwright on the same code.
export const metadata: Metadata = {
  title: "Runner check · Proving Ground",
  robots: { index: false, follow: false },
};

export default function RunnerCheckPage() {
  return (
    <article className="lesson prose-page" aria-labelledby="runner-check-title">
      <h1 id="runner-check-title">Runner check</h1>
      <p>Runs a whole test file in the browser runner at full speed. Used by the site&apos;s own tests.</p>
      <RunnerCheck />
    </article>
  );
}
