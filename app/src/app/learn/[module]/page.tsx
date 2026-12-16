import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HintTiers } from "@/components/learn/HintTiers";
import { Markdown } from "@/components/learn/Markdown";
import { PracticeLayout, PracticeTopline } from "@/components/learn/PracticePanel";
import { ExerciseRunner } from "@/components/learn/ExerciseRunner";
import { ExerciseDone, MarkStarted, ModuleDone, ModuleSkip } from "@/components/learn/Progress";
import { ShowSolution } from "@/components/learn/ShowSolution";
import { getLesson, solutionUrl, type Lesson } from "@/lib/curriculum";
import { LESSON_META, MODULES, PRACTICE_PAGES, REPO_URL } from "@/lib/modules";
import { COOKIE } from "@/lib/prefs";
import { TESTIDS } from "@/lib/testids";

export function generateStaticParams() {
  return MODULES.filter((m) => m.available).map((m) => ({ module: m.slug }));
}

export async function generateMetadata({ params }: PageProps<"/learn/[module]">): Promise<Metadata> {
  const found = getLesson((await params).module);
  return { title: found ? `${found.lesson.title} · Proving Ground` : "Page not found · Proving Ground" };
}

function LessonMeta({ n, slug }: { n: number; slug: string }) {
  const meta = LESSON_META[n];
  if (!meta) return null;
  return (
    <section className="lesson-meta" aria-label="About this module" data-testid={TESTIDS.learn.lessonMeta}>
      <dl>
        <dt>Time</dt>
        <dd>About {meta.minutes} minutes</dd>
        <dt>Level</dt>
        <dd>{meta.level}</dd>
      </dl>
      <div>
        <h2>You will learn</h2>
        <ul>
          {meta.learn.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <ModuleSkip slug={slug} next={nextOf(n)} />
    </section>
  );
}

function nextOf(n: number): { slug: string; n: number } | null {
  const next = MODULES.find((m) => m.n === n + 1 && m.available);
  return next ? { slug: next.slug, n: next.n } : null;
}

function reportUrl(n: number): string {
  return `${REPO_URL}/issues/new?template=lesson.md&title=${encodeURIComponent(`[Module ${n}] `)}`;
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
          <ExerciseDone slug={lesson.slug} n={ex.n} />
          <Markdown text={ex.task} />
          <HintTiers
            n={ex.n}
            hints={{
              nudge: <Markdown text={ex.nudge} />,
              tool: <Markdown text={ex.tool} />,
              almost: <Markdown text={ex.almost} />,
            }}
          />
          <ExerciseRunner
            slug={lesson.slug}
            n={ex.n}
            testName={ex.test}
            checks={ex.checks}
            hasNext={ex.n < lesson.exercises.length}
          />
        </section>
      ))}
      <div className="solution-row" id="solution">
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
  const panelOpen = (await cookies()).get(COOKIE.panel)?.value !== "closed";

  return (
    <PracticeLayout pages={PRACTICE_PAGES[meta.n] ?? ["/"]} initialOpen={panelOpen}>
      <article className="lesson" aria-labelledby="lesson-title">
        <div className="lesson-topline">
          <p className="lesson-kicker">
            <Link href="/learn" data-testid={TESTIDS.shell.nav("learn-breadcrumb")}>
              Learn
            </Link>
          </p>
          <PracticeTopline />
        </div>
        <h1 id="lesson-title">{lesson.title}</h1>
        <MarkStarted slug={meta.slug} />
        <LessonMeta n={meta.n} slug={meta.slug} />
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
        <div className="lesson-end">
          <ModuleDone slug={meta.slug} />
          <a
            href={reportUrl(meta.n)}
            target="_blank"
            rel="noopener noreferrer"
            className="report-link"
            data-testid={TESTIDS.learn.reportLink}
          >
            Report a problem with this lesson
          </a>
        </div>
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
    </PracticeLayout>
  );
}
