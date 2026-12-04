import Link from "next/link";
import { MODULES } from "@/lib/modules";

/** The 11-module map, used on the landing page and /learn. */
export function CourseList({ testId }: { testId: (n: number) => string }) {
  return (
    <ol className="course-list" aria-label="Course modules">
      {MODULES.map((m) => (
        <li key={m.slug} className={m.available ? "course-item" : "course-item is-later"}>
          <span className="course-num" aria-hidden>
            {m.n}
          </span>
          <div>
            <h3>
              {m.available ? (
                <Link href={`/learn/${m.slug}`} data-testid={testId(m.n)}>
                  Module {m.n}: {m.title}
                </Link>
              ) : (
                <>
                  Module {m.n}: {m.title}
                </>
              )}
            </h3>
            <p>{m.summary}</p>
            {!m.available && <p className="course-later">Coming soon</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
