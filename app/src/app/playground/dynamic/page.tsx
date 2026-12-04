import type { Metadata } from "next";
import { DynamicPlayground } from "@/components/playground/DynamicPlayground";
import { clampDelay } from "@/lib/delay";
import { PLAYGROUND } from "@/lib/playground";

export const metadata: Metadata = { title: "Dynamic content playground · Proving Ground" };

export default async function DynamicPlaygroundPage({ searchParams }: PageProps<"/playground/dynamic">) {
  const raw = (await searchParams).delay;
  const loadDelay = clampDelay(typeof raw === "string" ? raw : null, PLAYGROUND.loadDelayMs);

  return (
    <div className="playground">
      <header className="playground-intro">
        <h1>Dynamic content playground</h1>
        <p>
          Everything on this page arrives late, on purpose. Use it to practise waiting for the right thing
          instead of waiting for a fixed number of seconds.
        </p>
      </header>

      <DynamicPlayground loadDelay={loadDelay} />

      <section className="practice-controls" aria-labelledby="practice-controls-title">
        <h2 id="practice-controls-title">Practice controls</h2>
        <dl>
          <dt>
            <code>?delay=3000</code>
          </dt>
          <dd>
            How long <strong>Load data</strong> takes, in milliseconds (0 to 10000). Default{" "}
            {PLAYGROUND.loadDelayMs}.
          </dd>
          <dt>
            <code>?motion=off</code>
          </dt>
          <dd>Turns off all animations on every page.</dd>
        </dl>
        <p>
          Fixed timings: the notification appears {PLAYGROUND.toastDelayMs / 1000} s after you click and stays
          for 4 s. <strong>Submit</strong> is enabled {PLAYGROUND.enableAfterMs / 1000} s after the page loads.
        </p>
      </section>
    </div>
  );
}
