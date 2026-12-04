**TC-101 · Login and signup** · Precondition: not logged in. Password for every practice user: `practice123`.

| Step | Action | Test data | Expected result |
|---|---|---|---|
| 1 | Open the login page | `/login` | Username and Password fields and a **Log in** button are shown |
| 2 | Enter username and password, click **Log in** | alex.santos / practice123 | The dashboard opens; the header shows "Alex Santos" (AC1) |
| 3 | Log out, then log in again | locked.user / practice123 | Still on `/login`; message "This account is locked. Please contact support." (AC2) |
| 4 | Open **Create an account** | `/signup` | The form is shown |
| 5 | Fill in every field and tick the terms box | Maria Cruz, maria@example.com, practice123, Personal, Philippines, 1995-03-14 | Fields show the data |
| 6 | Click **Create account** | – | "Account created (practice only). Your reference is PG-0001." (AC3) |
| 7 | Repeat step 2 on `/login?niche=fintech` | alex.santos / practice123 | Same result as step 2 (AC4) |
