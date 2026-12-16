# Checks for the browser runner's Submit (format: see module-00-setup/checks.md)

## Exercise 1
- must uses-text "2026-01-15" | Log in with the practice clock (?now=2026-01-15). | The clock makes the numbers the same every day, so the test can't flake. | nudge
- must asserts-text "₱173,250.75" | Check the total balance (AC1). | AC1 names the exact amount. | tool
- tip asserts to_have_text | Use to_have_text for the amount, not to_contain_text. | An exact check fails if any digit is wrong; a "contains" check can miss it. | tool

## Exercise 2
- must uses-text "Recent transactions" | Find the table by its name, "Recent transactions". | The dashboard has more than one list; the name picks the right one. | nudge
- must asserts-count 9 | Count the table's rows: 8 transactions plus the header row (AC2). | A count is the check that fails if a row goes missing or doubles. | almost

## Exercise 3
- must uses-text "Metro Power bill" | Find the "Metro Power bill" row. | AC3 is about that one transaction. | nudge
- must asserts-text "Pending" | Check the row says Pending (AC3). | The status is what AC3 asks about. | tool
- must asserts-text "Jan 14, 2026" | Add the second check, for the date Jan 14, 2026. | Two checks on one row make sure you found the right row. | tool

## Exercise 4
- must uses-text "Kaha Credit Card" | Find the Kaha Credit Card card. | AC4 is about that card only. | nudge
- must asserts-text "7756" | Check the last four digits (AC4). | They prove it is the right card. | tool
- must asserts-text "Active" | Check the card says Active. | AC4 asks for the card's state. | tool
- must asserts-not-text "Frozen" | Check the card does not say Frozen (AC4). | "Not frozen" is its own check: not_to_contain_text. | tool
