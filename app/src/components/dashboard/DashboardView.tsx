"use client";

import { useEffect, useState } from "react";
import { type Account, type Transaction, totalBalance } from "@/data/fintech";
import { formatDate, formatMoney } from "@/lib/format";
import { TESTIDS } from "@/lib/testids";

type Load<T> = { state: "loading" } | { state: "error" } | { state: "ready"; data: T };

function useJson<T>(url: string): Load<T> {
  const [result, setResult] = useState<Load<T>>({ state: "loading" });
  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: T) => !cancelled && setResult({ state: "ready", data }))
      .catch(() => !cancelled && setResult({ state: "error" }));
    return () => {
      cancelled = true;
    };
  }, [url]);
  return result;
}

function signedMoney(amount: number): string {
  return amount > 0 ? `+${formatMoney(amount)}` : formatMoney(amount);
}

export function DashboardView({ displayName }: { displayName: string }) {
  const accounts = useJson<Account[]>("/api/accounts");
  const transactions = useJson<Transaction[]>("/api/transactions?limit=8");
  const accountName = (id: string) =>
    accounts.state === "ready" ? (accounts.data.find((a) => a.id === id)?.name ?? "") : "";

  return (
    <div className="dashboard">
      <section className="dash-summary" aria-labelledby="dash-title">
        <p className="dash-greeting">Hello, {displayName}</p>
        <h1 id="dash-title">Total balance</h1>
        {accounts.state === "ready" ? (
          <p className="dash-total" data-testid={TESTIDS.dashboard.totalBalance}>
            {formatMoney(totalBalance(accounts.data))}
          </p>
        ) : (
          <p className="dash-total dash-total--loading" aria-hidden>
            ₱ ———
          </p>
        )}
        <p className="dash-note">Everyday Account and Savings combined. Credit card spending is shown on its card.</p>
      </section>

      <section className="dash-accounts" aria-label="Accounts">
        {accounts.state === "loading" && (
          <div role="status" className="skeleton-row">
            <span className="sr-only">Loading accounts…</span>
            <span className="skeleton" aria-hidden />
            <span className="skeleton" aria-hidden />
            <span className="skeleton" aria-hidden />
          </div>
        )}
        {accounts.state === "error" && (
          <p role="alert" className="form-alert" data-testid={TESTIDS.dashboard.accountsError}>
            Accounts could not be loaded. Reload the page to try again.
          </p>
        )}
        {accounts.state === "ready" &&
          accounts.data.map((a) => (
            <article
              key={a.id}
              className={`account-card account-card--${a.kind}`}
              aria-labelledby={`${a.id}-name`}
              data-testid={TESTIDS.dashboard.accountCard(a.id)}
            >
              <header>
                <h2 id={`${a.id}-name`}>{a.name}</h2>
                <span className="account-last4">••{a.last4}</span>
              </header>
              <p className="account-balance">{formatMoney(a.kind === "credit" ? Math.abs(a.balance) : a.balance)}</p>
              <p className="account-meta">
                {a.kind === "credit" ? "Amount owed" : "Available balance"}
                <span className={`badge badge--${a.status.toLowerCase()}`}>{a.status}</span>
              </p>
            </article>
          ))}
      </section>

      <section className="dash-transactions" aria-labelledby="tx-title">
        <h2 id="tx-title">Recent transactions</h2>
        {transactions.state === "loading" && (
          <div role="status" className="skeleton-table">
            <span className="sr-only">Loading transactions…</span>
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="skeleton" aria-hidden />
            ))}
          </div>
        )}
        {transactions.state === "error" && (
          <p role="alert" className="form-alert" data-testid={TESTIDS.dashboard.transactionsError}>
            Transactions could not be loaded. Reload the page to try again.
          </p>
        )}
        {transactions.state === "ready" && (
          <div className="table-wrap">
            <table aria-labelledby="tx-title" className="tx-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Description</th>
                  <th scope="col">Account</th>
                  <th scope="col" className="num">
                    Amount
                  </th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.data.map((tx) => (
                  <tr key={tx.id} data-testid={TESTIDS.dashboard.txRow(tx.id)}>
                    <td>{formatDate(new Date(tx.date))}</td>
                    <td>{tx.description}</td>
                    <td className="muted">{accountName(tx.accountId)}</td>
                    <td className={tx.amount > 0 ? "num amount-in" : "num"}>{signedMoney(tx.amount)}</td>
                    <td>
                      <span className={`badge badge--${tx.status.toLowerCase()}`} data-testid={TESTIDS.dashboard.txStatus(tx.id)}>
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
