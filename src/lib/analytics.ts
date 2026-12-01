import type { Category, Dated, Expense } from "./types";
import { addMonths, monthKey, monthLabel, todayISO } from "./utils";

export interface CategoryTotal {
  category: Category;
  cents: number;
  count: number;
}

export type Period = "month" | "3months" | "all";

/** Works for expenses, income, or anything else with an amount. */
export const sum = (list: { cents: number }[]) => list.reduce((s, e) => s + e.cents, 0);

export function byCategory(list: Expense[]): CategoryTotal[] {
  const map = new Map<Category, CategoryTotal>();
  for (const e of list) {
    const cur = map.get(e.category) ?? { category: e.category, cents: 0, count: 0 };
    cur.cents += e.cents;
    cur.count += 1;
    map.set(e.category, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.cents - a.cents);
}

export function inMonth<T extends Dated>(list: T[], key: string): T[] {
  return list.filter((e) => monthKey(e.date) === key);
}

export function inPeriod<T extends Dated>(list: T[], period: Period): T[] {
  if (period === "all") return list;
  const current = monthKey(todayISO());
  const start = period === "month" ? current : addMonths(current, -2);
  return list.filter((e) => {
    const k = monthKey(e.date);
    return k >= start && k <= current;
  });
}

export function monthlyTotals(list: Dated[], endKey: string, n = 6) {
  const totals = new Map<string, number>();
  for (const e of list) {
    const k = monthKey(e.date);
    totals.set(k, (totals.get(k) ?? 0) + e.cents);
  }
  return Array.from({ length: n }, (_, i) => {
    const key = addMonths(endKey, i - (n - 1));
    return { key, label: monthLabel(key), cents: totals.get(key) ?? 0 };
  });
}

export interface Balance {
  income: number;
  expenses: number;
  balance: number;
}

export function balanceOf(income: { cents: number }[], expenses: { cents: number }[]): Balance {
  const totalIncome = sum(income);
  const totalExpenses = sum(expenses);
  return { income: totalIncome, expenses: totalExpenses, balance: totalIncome - totalExpenses };
}
