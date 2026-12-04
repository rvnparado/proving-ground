**TC-103 · Waiting for dynamic content** · Precondition: not logged in.

| Step | Action | Test data | Expected result |
|---|---|---|---|
| 1 | Log in with the practice clock | `/login?now=2026-01-15`, slow.user / practice123 | The dashboard opens and shows a loading placeholder |
| 2 | Wait for the dashboard | – | Total balance ₱173,250.75 (AC1) |
| 3 | Open the playground and click **Load data** | `/playground/dynamic` | A spinner "Loading…" shows, then Alpha, Bravo, Charlie; the spinner is gone (AC2) |
| 4 | Click **Show notification** | – | "Saved!" appears about 1 s later and disappears about 4 s after that (AC3) |
| 5 | Reload the playground and watch **Submit** | – | Disabled at first, enabled about 2 s later; clicking it shows "Submitted." (AC4) |
| 6 | Open the playground with a longer delay and click **Load data** | `/playground/dynamic?delay=3000` | The items request succeeds and three items show (AC5) |
