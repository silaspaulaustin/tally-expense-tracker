import type { Dated, Expense, ExpenseDraft, IncomeDraft } from "./types";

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

/* Field validators: each returns an error message, or undefined when the value is fine. */

export function validateAmount(amount: string): string | undefined {
  if (!amount.trim()) return "Enter an amount.";
  const cents = parseAmountToCents(amount);
  if (cents === null) return "Use a number like 12.50.";
  if (cents <= 0) return "Amount must be greater than $0.";
  if (cents > 100_000_000) return "Amount is too large.";
  return undefined;
}

export function validateDate(date: string): string | undefined {
  if (!date) return "Pick a date.";
  if (!isValidISO(date)) return "Enter a valid date.";
  const year = Number(date.slice(0, 4));
  if (year < 2000 || year > 2100) return "Choose a date between 2000 and 2100.";
  return undefined;
}

export function validateText(value: string, emptyMessage: string, max = 80): string | undefined {
  const text = value.trim();
  if (!text) return emptyMessage;
  if (text.length > max) return `Keep it under ${max} characters.`;
  return undefined;
}

/** Drops undefined entries so `Object.keys(errors).length === 0` means "valid". */
function compact<K extends string>(errors: Record<K, string | undefined>): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {};
  for (const key of Object.keys(errors) as K[]) {
    if (errors[key]) out[key] = errors[key];
  }
  return out;
}

export type DraftErrors = Partial<Record<keyof ExpenseDraft, string>>;

export function validateDraft(draft: ExpenseDraft): DraftErrors {
  return compact({
    amount: validateAmount(draft.amount),
    date: validateDate(draft.date),
    category: undefined,
    description: validateText(draft.description, "Add a short description."),
  });
}

export type IncomeDraftErrors = Partial<Record<keyof IncomeDraft, string>>;

export function validateIncomeDraft(draft: IncomeDraft): IncomeDraftErrors {
  return compact({
    amount: validateAmount(draft.amount),
    date: validateDate(draft.date),
    source: validateText(draft.source, "Say where the money came from."),
  });
}

/* ---------- sorting & export ---------- */

export type SortKey = "newest" | "oldest" | "highest" | "lowest";

export const SORTERS: Record<SortKey, (a: Dated, b: Dated) => number> = {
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
  [e.date, e.category, (e.cents / 100).toFixed(2), csvCell(e.description)].join(",")
  );
  return ["Date,Category,Amount,Description", ...rows].join("\r\n");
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
