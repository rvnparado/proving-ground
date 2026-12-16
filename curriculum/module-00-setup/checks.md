# Checks for the browser runner's Submit

Format, one check per line, under the exercise it belongs to:
`- <must|tip> <kind> <arguments> | <what to fix> | <why it matters> | <nudge|tool|almost>`.
Kinds: uses-text, calls, asserts, asserts-text, asserts-count, asserts-not-text, within, forbids, uses-attr.
A "must" blocks a pass; a "tip" is shown but does not. Messages never give the answer away.

## Exercise 1
- must calls goto | Open the home page first. | A test starts from a known page, the way step 1 of the test case does. | nudge
- must asserts-text "Proving Ground" | Check the browser tab title contains "Proving Ground" (AC1). | Without a check on the title, the test passes even on the wrong page. | tool
- tip asserts to_have_title | Use expect(page).to_have_title(...) for the title. | It waits for the title instead of reading it once, so it doesn't fail while the page is still loading. | tool

## Exercise 2
- must uses-text "Start Module 0" | Find the "Start Module 0" link by its text or name. | That is the link AC2 is about, as a user sees it. | nudge
- must asserts-text "module-00" "Module 0" | Check that you landed on the Module 0 lesson (AC2). | Clicking alone proves nothing: the test must check where the click took you. | tool

## Exercise 3
- must uses-text "Learn" | Click "Learn" in the main navigation. | AC3 is about that link. | nudge
- must uses-text "practice-badge" "Practice environment" | Find the practice badge and check it. | AC3 asks for the badge on /learn. | tool
- tip calls goto "/" | Start with page.goto("/") instead of the full address codegen records. | A short path works on your laptop and on the live site alike. | nudge
