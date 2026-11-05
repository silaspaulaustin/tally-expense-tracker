import type { Expense, ExpenseDraft } from "./types";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usdCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatCurrency = (cents: number) => usd.format(cents / 100);
export const formatCompact = (cents: number) => usdCompact.format(cents / 100);

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/* ---------- dates (all local, stored as YYYY-MM-DD) ---------- */

const pad = (n: number) => String(n).padStart(2, "0");

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayISO = () => toISO(new Date());

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isValidISO(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  return toISO(parseISO(iso)) === iso;
}

export const formatDate = (iso: string) =>
  parseISO(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export const monthKey = (iso: string) => iso.slice(0, 7);

export function addMonths(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthLabel(key: string, long = false): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(
    "en-US",
    long ? { month: "long", year: "numeric" } : { month: "short" }
  );
}

/* ---------- validation ---------- */

/** "12", "12.5", "$1,200.00" -> cents. Returns null when invalid. */
export function parseAmountToCents(input: string): number | null {
  const cleaned = input.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(parseFloat(cleaned) * 100);
}

export type DraftErrors = Partial<Record<keyof ExpenseDraft, string>>;

export function validateDraft(draft: ExpenseDraft): DraftErrors {
  const errors: DraftErrors = {};

  if (!draft.amount.trim()) errors.amount = "Enter an amount.";
  else {
    const cents = parseAmountToCents(draft.amount);
    if (cents === null) errors.amount = "Use a number like 12.50.";
    else if (cents <= 0) errors.amount = "Amount must be greater than $0.";
    else if (cents > 100_000_000) errors.amount = "Amount is too large.";
  }

  if (!draft.date) errors.date = "Pick a date.";
  else if (!isValidISO(draft.date)) errors.date = "Enter a valid date.";
  else {
    const year = Number(draft.date.slice(0, 4));
    if (year < 2000 || year > 2100) errors.date = "Choose a date between 2000 and 2100.";
  }

  const desc = draft.description.trim();
  if (!desc) errors.description = "Add a short description.";
  else if (desc.length > 80) errors.description = "Keep it under 80 characters.";

  return errors;
}

/* ---------- sorting & export ---------- */

export type SortKey = "newest" | "oldest" | "highest" | "lowest";

export const SORTERS: Record<SortKey, (a: Expense, b: Expense) => number> = {
  newest: (a, b) => b.date.localeCompare(a.date),
  oldest: (a, b) => a.date.localeCompare(b.date),
  highest: (a, b) => b.cents - a.cents,
  lowest: (a, b) => a.cents - b.cents,
};

function csvCell(value: string): string {
  // Prefix formula-like text so spreadsheets don't execute it.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCSV(expenses: Expense[]): string {
  const rows = expenses.map((e) =>
    [e.date, e.category, csvCell(e.description), (e.cents / 100).toFixed(2)].join(",")
  );
  return ["Date,Category,Description,Amount", ...rows].join("\r\n");
}

export function downloadCSV(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
