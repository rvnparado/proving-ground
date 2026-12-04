import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HintTiers } from "@/components/learn/HintTiers";
import { Markdown } from "@/components/learn/Markdown";
import { ShowSolution } from "@/components/learn/ShowSolution";
import { getLesson, solutionUrl, type Lesson } from "@/lib/curriculum";
import { MODULES } from "@/lib/modules";
import { TESTIDS } from "@/lib/testids";

export function generateStaticParams() {
  return MODULES.filter((m) => m.available).map((m) => ({ module: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[module]">): Promise<Metadata> {
  const found = getLesson((await params).module);
  return { title: found ? `${found.lesson.title} · Proving Ground` : "Page not found · Proving Ground" };
}

function YourTurn({ lesson }: { lesson: Lesson }) {
  return (
    <section className="lesson-block your-turn" aria-labelledby="your-turn-title">
      <h2 id="your-turn-title">Your turn</h2>
      {lesson.exercises.map((ex) => (
        <section key={ex.n} className="exercise" aria-labelledby={`exercise-${ex.n}-title`}>
          <h3 id={`exercise-${ex.n}-title`}>
            Exercise {ex.n}: {ex.title}
          </h3>
          <Markdown text={ex.task} />
          <HintTiers
            n={ex.n}
            hints={{
              nudge: <Markdown text={ex.nudge} />,
              tool: <Markdown text={ex.tool} />,
              almost: <Markdown text={ex.almost} />,
            }}
          />
        </section>
      ))}
      <div className="solution-row">
        <p>
          Reference solution: <code>tests/python/solutions/test_{lesson.slug.replace("-", "")}.py</code>
        </p>
        <ShowSolution url={solutionUrl(lesson.slug)} />
      </div>
    </section>
  );
}

export default async function ModulePage({ params }: PageProps<"/learn/[module]">) {
  const found = getLesson((await params).module);
  if (!found) notFound();
  const { meta, lesson } = found;
  const prev = MODULES.find((m) => m.n === meta.n - 1 && m.available);
  const next = MODULES.find((m) => m.n === meta.n + 1 && m.available);

  return (
    <article className="lesson" aria-labelledby="lesson-title">
      <p className="lesson-kicker">
        <Link href="/learn" data-testid={TESTIDS.shell.nav("learn-breadcrumb")}>
          Learn
        </Link>
      </p>
      <h1 id="lesson-title">{lesson.title}</h1>
      {lesson.segments.map((segment, i) => {
        switch (segment.type) {
          case "md":
            return (
              <div key={i} className="lesson-md">
                <Markdown text={segment.text} />
              </div>
            );
          case "ticket":
            return (
              <section key={i} className="lesson-block ticket" aria-labelledby="ticket-title">
                <h2 id="ticket-title">Ticket</h2>
                <Markdown text={lesson.ticket} />
              </section>
            );
          case "testCase":
            return (
              <section key={i} className="lesson-block" aria-labelledby="test-case-title">
                <h2 id="test-case-title">Manual test case</h2>
                <Markdown text={lesson.testCase} />
              </section>
            );
          case "exercises":
            return <YourTurn key={i} lesson={lesson} />;
        }
      })}
      <nav className="lesson-pager" aria-label="Modules">
        {prev ? (
          <Link href={`/learn/${prev.slug}`} data-testid={TESTIDS.learn.prevModule}>
            Previous: Module {prev.n}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/learn/${next.slug}`} data-testid={TESTIDS.learn.nextModule}>
            Next: Module {next.n}
          </Link>
        )}
      </nav>
    </article>
  );
}
