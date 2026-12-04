**TC-100 · Practice site smoke test** · Precondition: the site is running at the base URL.

| Step | Action | Test data | Expected result |
|---|---|---|---|
| 1 | Open the home page | `/` | The browser tab title contains "Proving Ground" (AC1) |
| 2 | Click the **Start Module 0** link | – | The address ends with `/learn/module-00` and the page heading says "Module 0" (AC2) |
| 3 | Go back to the home page and click **Learn** in the main navigation | – | The address ends with `/learn` (AC3) |
| 4 | Look at the green strip at the top of the page | – | It says "Practice environment — not a real bank" (AC3) |
