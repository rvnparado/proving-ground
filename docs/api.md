# Kaha Bank practice API

The site's own HTTP API (Next.js route handlers under `app/src/app/api/`). It is stateless: everything lives in
cookies, so it behaves the same on `localhost` and on Vercel. Nothing you send is stored.

All bodies are JSON. Errors look like `{ "error": "message" }` (or `{ "errors": { field: message } }` for forms).

## Practice controls (query params on any page)

| Param | Values | Effect | Stored as |
|---|---|---|---|
| `?now=` | `YYYY-MM-DD` | Freezes the practice clock: all dates are relative to that day (noon, Manila time). Tests should always pass it. | `pg_now` cookie |
| `?motion=` | `on` / `off` | `off` disables every animation and transition. | `pg_motion` cookie |
| `?niche=` | `fintech` (others coming soon) | Picks the skin. Unknown or disabled skins fall back to fintech. | `pg_niche` cookie |
| `?delay=` | milliseconds, `0`–`10000` | `/playground/dynamic` only: how long "Load data" takes. Not stored. | — |

Invalid values are ignored. `POST /api/reset` (or the **Reset practice data** button) clears the three cookies.

## Practice users

Password for all: `practice123`.

| Username | Behaviour |
|---|---|
| `alex.santos` | Standard user |
| `locked.user` | Login rejected (403) |
| `slow.user` | Every data request (`/api/accounts`, `/api/transactions`) takes 2500 ms |
| `otp.user` | Needs one-time code `246810` after the password |

## Endpoints

| Route | Request | Responses |
|---|---|---|
| `POST /api/login` | `{ "username", "password" }` | `200 {"ok":true}` + session cookie · `200 {"otpRequired":true}` for otp.user (no session yet) · `401 {"error":"Username or password is incorrect."}` · `403 {"error":"This account is locked. Please contact support."}` |
| `POST /api/login/otp` | `{ "code" }` | `200 {"ok":true}` + session cookie · `401 {"error":"That code is not valid."}` · `401 {"error":"Log in with your password first."}` if the password step didn't just happen |
| `POST /api/logout` | — | `200 {"ok":true}`, clears the session |
| `GET /api/me` | — | `200 {"username","displayName"}` · `401` |
| `GET /api/accounts` | — | `200 Account[]` · `401` |
| `GET /api/transactions?limit=8` | `limit` 1–8 (invalid → 8) | `200 Transaction[]`, newest first · `401` |
| `POST /api/signup` | `{ fullName, email, password, accountType: "personal"\|"business", country: "PH"\|"SG"\|"US", dateOfBirth: "YYYY-MM-DD", terms: true }` | `201 {"ok":true,"id":"PG-0001"}` · `422 {"errors":{field: message}}` |
| `POST /api/reset` | — | `200 {"ok":true}`, clears `pg_now`, `pg_motion`, `pg_niche` |
| `GET /api/playground/items?delay=1500` | `delay` ms, clamped 0–10000 | `200 ["Alpha","Bravo","Charlie"]` after the delay; header `X-Applied-Delay` |

### Shapes

```ts
Account = {
  id: string; name: string;
  kind: "everyday" | "savings" | "credit";
  last4: string; balance: number;          // credit balance is negative (amount owed)
  status: "Active" | "Frozen";
}

Transaction = {
  id: string; date: string;                // ISO timestamp
  description: string; accountId: string;
  amount: number;                          // negative = money out
  status: "Completed" | "Pending" | "Failed";
}
```

### Seed values (with `?now=2026-01-15`)

- Total balance (Everyday + Savings): **₱173,250.75**
- Accounts: Everyday Account ••4821 ₱48,250.75 · Savings ••1093 ₱125,000.00 · Kaha Credit Card ••7756 owes ₱6,480.20
- First transaction: Jan 15, 2026, Kape Corner, −₱385.00, Completed. "Metro Power bill" is the Pending one.

## Session

Cookie `pg_session` = base64url JSON `{"u": "<username>"}`, unsigned on purpose (practice site, no secrets).
Anything that does not decode to a known practice user is treated as logged out.
