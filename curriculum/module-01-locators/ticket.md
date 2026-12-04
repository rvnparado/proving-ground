**PG-101 · Log in and create an account**

**User story:** As a Kaha Bank customer, I want to log in with my username and password, and to create a new
account from a form, so that I can reach my dashboard.

**Acceptance criteria**

- **AC1:** Logging in as `alex.santos` with password `practice123` opens the dashboard and shows "Alex Santos"
  in the header.
- **AC2:** Logging in as `locked.user` keeps you on the login page and shows
  "This account is locked. Please contact support."
- **AC3:** Filling in every field of **Create an account** correctly and submitting it shows
  "Account created (practice only). Your reference is PG-0001."
- **AC4:** The login works the same with the fintech skin chosen explicitly (`/login?niche=fintech`): switching
  skins never changes field labels, button names or test IDs.
