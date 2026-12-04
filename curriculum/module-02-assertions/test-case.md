**TC-102 · Dashboard values** · Precondition: practice clock 2026-01-15; logged in as alex.santos / practice123.

| Step | Action | Test data | Expected result |
|---|---|---|---|
| 1 | Open the login page with the practice clock and log in | `/login?now=2026-01-15`, alex.santos / practice123 | The dashboard opens |
| 2 | Read the total balance | – | ₱173,250.75 (AC1) |
| 3 | Count the rows in **Recent transactions** | – | 8 transactions (AC2) |
| 4 | Find the "Metro Power bill" row | – | Date Jan 14, 2026; status Pending (AC3) |
| 5 | Look at the **Kaha Credit Card** card | – | Shows ••7756 and the status Active, not Frozen (AC4) |
