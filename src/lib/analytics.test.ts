import { describe, expect, it } from "vitest";
import { balanceOf, byCategory, inMonth, monthlyTotals, sum } from "./analytics";
import type { Expense, Income } from "./types";

const expenses: Expense[] = [
  { id: "1", date: "2026-11-01", cents: 1000, category: "Food", description: "a" },
  { id: "2", date: "2026-11-15", cents: 3000, category: "Bills", description: "b" },
  { id: "3", date: "2026-09-10", cents: 500, category: "Food", description: "c" },
];
const income: Income[] = [
  { id: "i1", date: "2026-11-01", cents: 10000, source: "Salary" },
  { id: "i2", date: "2026-10-01", cents: 10000, source: "Salary" },
];

describe("analytics", () => {
  it("balances income against expenses", () => {
    expect(balanceOf(income, expenses)).toEqual({ income: 20000, expenses: 4500, balance: 15500 });
  });

  it("filters by month for both record types", () => {
    expect(sum(inMonth(expenses, "2026-11"))).toBe(4000);
    expect(sum(inMonth(income, "2026-10"))).toBe(10000);
  });

  it("groups by category, largest first", () => {
    expect(byCategory(expenses).map((c) => [c.category, c.cents])).toEqual([
      ["Bills", 3000],
      ["Food", 1500],
    ]);
  });

  it("produces one bucket per month including empty months", () => {
    const trend = monthlyTotals(expenses, "2026-11", 3);
    expect(trend.map((t) => [t.key, t.cents])).toEqual([
      ["2026-09", 500],
      ["2026-10", 0],
      ["2026-11", 4000],
    ]);
  });
});
