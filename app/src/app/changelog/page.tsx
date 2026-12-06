import type { Metadata } from "next";
import { Markdown } from "@/components/learn/Markdown";
import data from "@/generated/changelog.json";

export const metadata: Metadata = {
  title: "Changelog · Proving Ground",
  description: "What changed in Proving Ground, newest first.",
};

function formatDay(iso: string): string {
  // Fixed locale and time zone, so the page renders the same everywhere.
  return new Intl.DateTimeFormat("en-PH", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );
}

export default function ChangelogPage() {
  return (
    <article className="prose-page" aria-labelledby="changelog-title">
      <h1 id="changelog-title">Changelog</h1>
      <p className="lede">What changed, newest first.</p>
      {data.releases.map((r) => (
        <section key={r.version} className="release" aria-labelledby={`release-${r.version}`}>
          <h2 id={`release-${r.version}`}>
            {r.version} <time dateTime={r.date}>{formatDay(r.date)}</time>
          </h2>
          <Markdown text={r.body} />
        </section>
      ))}
    </article>
  );
}
