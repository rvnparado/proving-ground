**PG-103 · Slow and late content is handled**

**User story:** As a Kaha Bank customer on a slow connection, I want the page to show me that data is loading
and then show the data, so that I never act on an empty screen.

**Acceptance criteria**

- **AC1:** For `slow.user`, the dashboard announces "Loading accounts" and then shows the total balance
  ₱173,250.75 (practice clock 2026-01-15).
- **AC2:** On the playground, **Load data** shows a loading spinner, then the list **Results** with Alpha,
  Bravo and Charlie, and the spinner disappears.
- **AC3:** **Show notification** shows "Saved!" after a moment, and the message disappears by itself.
- **AC4:** **Submit** is disabled when the playground opens, becomes enabled, and clicking it shows
  "Submitted."
- **AC5:** With `?delay=3000`, the items request completes successfully and the list still shows three items.
