import { sum } from "./analytics";
import { CATEGORIES, type Budget, type Category, type Expense } from "./types";
import { monthKey } from "./utils";

/** Share of the budget used at which a budget counts as "nearly spent". */
export const NEAR_LIMIT_PCT = 80;

export type BudgetState = "under" | "near" | "over";

export interface BudgetStatus {
  budget: number;
  spent: number;
  remaining: number; // negative when over budget
  pct: number; // 0..∞, share of budget used
  state: BudgetState;
}

export function budgetStatus(spent: number, budget: number): BudgetStatus {
  const pct = budget > 0 ? (spent / budget) * 100 : 0;
  const state: BudgetState = spent > budget ? "over" : pct >= NEAR_LIMIT_PCT ? "near" : "under";
  return { budget, spent, remaining: budget - spent, pct, state };
}

/** Spending in a month, optionally limited to one category. */
export function spentInMonth(expenses: Expense[], month: string, category: Category | null = null): number {
  return sum(
    expenses.filter((e) => monthKey(e.date) === month && (category === null || e.category === category))
  );
}

export interface BudgetLine {
  category: Category | null;
  budget: Budget | null;
  spent: number;
  status: BudgetStatus | null;
}

/** One line for the overall budget and one per category, for a given month. */
export function budgetLines(
  expenses: Expense[],
  budgets: Budget[],
  month: string
): { overall: BudgetLine; categories: BudgetLine[] } {
  const forMonth = budgets.filter((b) => b.month === month);
  const line = (category: Category | null): BudgetLine => {
    const budget = forMonth.find((b) => b.category === category) ?? null;
    const spent = spentInMonth(expenses, month, category);
    return { category, budget, spent, status: budget ? budgetStatus(spent, budget.cents) : null };
  };
  return { overall: line(null), categories: CATEGORIES.map(line) };
}

export function hasBudgets(budgets: Budget[], month: string): boolean {
  return budgets.some((b) => b.month === month);
}
