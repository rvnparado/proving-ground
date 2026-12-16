# Checks for the browser runner's Submit (format: see module-00-setup/checks.md)

## Exercise 1
- must uses-text "alex.santos" | Log in as alex.santos. | AC1 is about the standard user. | nudge
- must asserts-text "Alex Santos" | Check the header shows "Alex Santos" (AC1). | Without it, the test would pass even if the wrong user were logged in. | tool
- tip asserts to_have_url | Also check the address ends with /dashboard. | It shows the login really took you to the dashboard, not just that a name appeared. | tool

## Exercise 2
- must uses-text "locked.user" | Log in as locked.user. | AC2 is about the locked account. | nudge
- must asserts-text "This account is locked" | Check the error message (AC2). | The message is how the user learns why they can't log in. | tool
- must asserts to_have_url | Check you are still on the login page (AC2). | A rejected login must not open the dashboard. | tool

## Exercise 3
- must calls check | Choose the radio button and tick the checkbox with check(). | check() makes sure the box ends up ticked, even if it already was. | tool
- must calls select_option | Choose the country with select_option(). | A dropdown is not typed into: you pick an option. | tool
- must asserts-text "Account created" | Check the confirmation message (AC3). | The confirmation is the only sign the account was really created. | tool

## Exercise 4
- must uses-text "niche=fintech" | Start at /login?niche=fintech. | AC4 is about the fintech skin chosen explicitly. | nudge
- must asserts-text "Alex Santos" | Check the header shows "Alex Santos" (AC4). | It proves the login worked on the other skin too. | tool
- must calls get_by_label/get_by_role | Find the fields and the button by label or role. | Labels and roles stay the same when the skin changes; CSS ids and classes may not. | tool
