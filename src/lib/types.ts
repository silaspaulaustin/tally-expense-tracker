export const CATEGORIES = [
  "Food",
  "Transportation",
  "Entertainment",
  "Shopping",
  "Bills",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_COLORS: Record<Category, string> = {
  Food: "#E0892B",
  Transportation: "#2A9DB5",
  Entertainment: "#8B5CD6",
  Shopping: "#D6457A",
  Bills: "#4C5FD5",
  Other: "#7C8A86",
};

/** Anything with a date and an amount. Analytics and sorting work on this shape. */
export interface Dated {
  date: string; // YYYY-MM-DD (local date)
  cents: number;
}

/** Amounts are stored as integer cents to avoid floating-point drift. */
export interface Expense extends Dated {
  id: string;
  category: Category;
  description: string;
}

export type ExpenseInput = Omit<Expense, "id">;

/** Form values as typed by the user. */
export interface ExpenseDraft {
  date: string;
  amount: string;
  category: Category;
  description: string;
}

export interface Income extends Dated {
  id: string;
  source: string;
}

export type IncomeInput = Omit<Income, "id">;

export interface IncomeDraft {
  date: string;
  amount: string;
  source: string;
}

/** A spending limit for one month. category = null is the overall monthly budget. */
export interface Budget {
  id: string;
  month: string; // YYYY-MM
  category: Category | null;
  cents: number;
}

export type BudgetInput = Omit<Budget, "id">;

export function isExpense(x: unknown): x is Expense {
  if (typeof x !== "object" || x === null) return false;
  const e = x as Record<string, unknown>;
  return (
    typeof e.id === "string" &&
    typeof e.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
    typeof e.cents === "number" &&
    Number.isFinite(e.cents) &&
    typeof e.description === "string" &&
    typeof e.category === "string" &&
    (CATEGORIES as readonly string[]).includes(e.category)
  );
}
