import { describe, expect, it } from "vitest";
import { budgetLines, budgetStatus, hasBudgets, spentInMonth } from "./budgets";
import type { Budget, Expense } from "./types";

const exp = (date: string, cents: number, category: Expense["category"] = "Food"): Expense => ({
  id: `${date}-${cents}`,
  date,
  cents,
  category,
  description: "x",
});

const expenses = [
  exp("2026-11-02", 5000, "Food"),
  exp("2026-11-20", 2500, "Bills"),
  exp("2026-10-30", 9999, "Food"),
];

describe("budgetStatus", () => {
  it("is under below 80%", () => {
    expect(budgetStatus(7000, 10000)).toMatchObject({ state: "under", remaining: 3000, pct: 70 });
  });
  it("is near from 80% up to the limit", () => {
    expect(budgetStatus(8000, 10000).state).toBe("near");
    expect(budgetStatus(10000, 10000).state).toBe("near");
  });
  it("is over past the limit, with negative remaining", () => {
    expect(budgetStatus(12000, 10000)).toMatchObject({ state: "over", remaining: -2000 });
  });
});

describe("spentInMonth", () => {
  it("sums only that month, optionally one category", () => {
    expect(spentInMonth(expenses, "2026-11")).toBe(7500);
    expect(spentInMonth(expenses, "2026-11", "Food")).toBe(5000);
    expect(spentInMonth(expenses, "2026-10", "Bills")).toBe(0);
  });
});

describe("budgetLines", () => {
  const budgets: Budget[] = [
    { id: "a", month: "2026-11", category: null, cents: 20000 },
    { id: "b", month: "2026-11", category: "Food", cents: 4000 },
    { id: "c", month: "2026-10", category: "Bills", cents: 1000 },
  ];

  it("builds an overall line and one line per category for the month", () => {
    const { overall, categories } = budgetLines(expenses, budgets, "2026-11");
    expect(overall.status).toMatchObject({ spent: 7500, budget: 20000, state: "under" });
    expect(categories).toHaveLength(6);
    expect(categories.find((l) => l.category === "Food")?.status?.state).toBe("over");
    expect(categories.find((l) => l.category === "Bills")?.budget).toBeNull();
  });

  it("knows whether a month has budgets", () => {
    expect(hasBudgets(budgets, "2026-10")).toBe(true);
    expect(hasBudgets(budgets, "2026-09")).toBe(false);
  });
});
