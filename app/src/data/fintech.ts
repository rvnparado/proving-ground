/**
 * Kaha Bank seed data. Fixed values; transaction dates are offsets from the
 * practice clock, so `?now=2026-01-15` always yields the same dates.
 * All merchants and people are fictional.
 */
export type AccountKind = "everyday" | "savings" | "credit";
export type TxStatus = "Completed" | "Pending" | "Failed";

export interface Account {
  id: string;
  name: string;
  kind: AccountKind;
  last4: string;
  balance: number;
  status: "Active" | "Frozen";
}

export interface SeedTransaction {
  id: string;
  dayOffset: number; // 0 = today, -1 = yesterday
  description: string;
  accountId: string;
  amount: number;
  status: TxStatus;
}

export interface Transaction extends Omit<SeedTransaction, "dayOffset"> {
  date: string; // ISO timestamp
}

export interface SeedData {
  accounts: Account[];
  transactions: SeedTransaction[];
}

export const FINTECH_SEED: SeedData = {
  accounts: [
    { id: "acc-everyday", name: "Everyday Account", kind: "everyday", last4: "4821", balance: 48250.75, status: "Active" },
    { id: "acc-savings", name: "Savings", kind: "savings", last4: "1093", balance: 125000.0, status: "Active" },
    { id: "acc-credit", name: "Kaha Credit Card", kind: "credit", last4: "7756", balance: -6480.2, status: "Active" },
  ],
  transactions: [
    { id: "tx-001", dayOffset: 0, description: "Kape Corner", accountId: "acc-everyday", amount: -385.0, status: "Completed" },
    { id: "tx-002", dayOffset: -1, description: "Metro Power bill", accountId: "acc-everyday", amount: -3214.6, status: "Pending" },
    { id: "tx-003", dayOffset: -1, description: "Salary from Acme Corp", accountId: "acc-everyday", amount: 45000.0, status: "Completed" },
    { id: "tx-004", dayOffset: -2, description: "Transfer to Mia R.", accountId: "acc-everyday", amount: -2000.0, status: "Completed" },
    { id: "tx-005", dayOffset: -3, description: "StreamFlix", accountId: "acc-credit", amount: -549.0, status: "Failed" },
    { id: "tx-006", dayOffset: -4, description: "Palengke Mart", accountId: "acc-credit", amount: -2876.45, status: "Completed" },
    { id: "tx-007", dayOffset: -6, description: "Interest", accountId: "acc-savings", amount: 62.5, status: "Completed" },
    { id: "tx-008", dayOffset: -7, description: "Sakay ride", accountId: "acc-everyday", amount: -215.0, status: "Completed" },
  ],
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Seed transactions with real dates relative to `now`, newest first. */
export function datedTransactions(seed: SeedData, now: Date, limit: number): Transaction[] {
  return seed.transactions.slice(0, limit).map(({ dayOffset, ...tx }) => ({
    ...tx,
    date: new Date(now.getTime() + dayOffset * DAY_MS).toISOString(),
  }));
}

/** Total of everyday + savings balances (credit card debt is shown separately). */
export function totalBalance(accounts: Account[]): number {
  const cents = accounts.filter((a) => a.kind !== "credit").reduce((sum, a) => sum + Math.round(a.balance * 100), 0);
  return cents / 100;
}
