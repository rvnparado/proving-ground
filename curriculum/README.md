# Curriculum source

Each module is a folder `module-XX-<name>/` with four Markdown files. The site compiles them at build time
(`app/scripts/build-curriculum.mjs`) and renders them at `/learn/module-XX`. A malformed lesson fails the build.

| File | What goes in it |
|---|---|
| `README.md` | The lesson. Starts with `# Module N: Title`. Must contain the markers `{{ticket}}`, `{{test-case}}` and `{{exercises}}` exactly once each, on their own lines; the site inserts the Ticket, Manual test case and Your turn sections there. |
| `ticket.md` | User story and numbered acceptance criteria (AC1, AC2, …). Mirrored as a GitHub Issue with the `lesson` template. |
| `test-case.md` | Zephyr-style table: Step, Action, Test data, Expected result. |
| `hints.md` | One `## Exercise N: Title` per exercise, numbered from 1. Under it: the task text, then `### Nudge`, `### Tool`, `### Almost`. **Almost** must contain exactly one `____` gap. |

Lesson order (spec §8): Ticket → Manual test case → Concept → Step-to-code bridge → Your turn → AI round → Done when.

Writing rules: define every technical term the first time it appears; Windows first, macOS notes second; never
put a full solution in hints (that lives in `tests/python/solutions/`).
