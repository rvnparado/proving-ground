import Link from "next/link";
import { ModuleStatus } from "@/components/learn/Progress";
import { getLesson } from "@/lib/curriculum";
import { MODULES } from "@/lib/modules";
import { TESTIDS } from "@/lib/testids";

const LIVE = MODULES.filter((m) => m.available);
const LATER = MODULES.filter((m) => !m.available);

/**
 * The live modules as cards. Home follows them with a one-line link to the roadmap;
 * /learn follows them with the roadmap itself (modules still being written).
 */
export function CourseList({ variant, testId }: { variant: "home" | "learn"; testId: (n: number) => string }) {
  return (
    <>
      <ol className="course-list" aria-label="Course modules">
        {LIVE.map((m) => (
          <li key={m.slug} className="course-item">
            <span className="course-num" aria-hidden>
              {m.n}
            </span>
            <div>
              <h3>
                <Link href={`/learn/${m.slug}`} data-testid={testId(m.n)}>
                  Module {m.n}: {m.title}
                </Link>
              </h3>
              <p>{m.summary}</p>
              <ModuleStatus slug={m.slug} n={m.n} total={getLesson(m.slug)?.lesson.exercises.length ?? 0} />
            </div>
          </li>
        ))}
      </ol>
      {variant === "home" ? (
        <p className="roadmap-line">
          <Link href="/learn#roadmap" data-testid={TESTIDS.landing.roadmapLink}>
            See the {LATER.length} modules on the roadmap
          </Link>
        </p>
      ) : (
        <section className="roadmap" id="roadmap" aria-labelledby="roadmap-title">
          <h2 id="roadmap-title">On the roadmap</h2>
          <p>These open as they are written. Each one is a GitHub issue you can follow.</p>
          <ol aria-label="Roadmap">
            {LATER.map((m) => (
              <li key={m.slug}>
                <span className="roadmap-num" aria-hidden>
                  {m.n}
                </span>
                <div>
                  <strong>{m.title}</strong>
                  <p>{m.summary}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
