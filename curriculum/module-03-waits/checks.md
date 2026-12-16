# Checks for the browser runner's Submit (format: see module-00-setup/checks.md)

## Exercise 1
- must uses-text "slow.user" | Log in as slow.user. | AC1 is about the slow account. | nudge
- must uses-text "Loading" | Check the "Loading accounts" announcement is shown (AC1). | It shows the page tells the user to wait. | tool
- must asserts-text "₱173,250.75" | Check the total balance once it arrives (AC1). | expect() waits for it; no sleep needed. | tool

## Exercise 2
- must uses-text "Load data" | Click "Load data". | AC2 starts with that button. | nudge
- must asserts to_be_visible | Check the spinner is shown (AC2). | It proves the page shows it is busy. | tool
- must asserts-text "Alpha" | Check the Results list: Alpha, Bravo, Charlie (AC2). | The list is what the user came for. | tool
- tip asserts to_be_hidden | Check the spinner goes away at the end. | A spinner that never stops is a bug too. | tool

## Exercise 3
- must uses-text "Show notification" | Click "Show notification". | AC3 starts with that button. | nudge
- must asserts to_be_visible | Check "Saved!" appears (AC3). | First prove it shows up. | tool
- must asserts to_be_hidden/not_to_be_visible | Check it disappears by itself (AC3). | Then prove it goes away; expect() waits for that too. | tool

## Exercise 4
- must asserts to_be_disabled | Check Submit starts disabled (AC4). | The first state matters as much as the last. | tool
- must asserts to_be_enabled | Check Submit becomes enabled. | expect() waits for it to wake up. | tool
- must asserts-text "Submitted." | Click it and check the result says "Submitted." (AC4). | It proves the click worked. | tool

## Exercise 5
- must uses-text "delay=3000" | Open /playground/dynamic?delay=3000. | The delay is what makes waiting necessary in AC5. | nudge
- must within expect_response click | Start listening with page.expect_response(...) and click inside its with block. | Listening first means you can't miss a fast response. | tool
- must uses-attr ok/status | Check the response succeeded (AC5). | A finished request can still have failed. | tool
- must asserts to_have_count/to_have_text | Check the list shows three items (AC5). | The data must still arrive on screen. | tool
