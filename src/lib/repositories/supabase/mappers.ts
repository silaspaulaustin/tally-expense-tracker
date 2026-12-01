import type {
  Budget,
  BudgetInput,
  Category,
  Expense,
  ExpenseInput,
  Income,
  IncomeInput,
} from "@/lib/types";

export type Row = Record<string, unknown>;

/** Converts between a table's rows and a domain object. One mapper per table. */
export interface RowMapper<T, TInput> {
  readonly columns: string;
  toDomain(row: Row): T;
  toRow(input: TInput): Row;
}

export const expenseMapper: RowMapper<Expense, ExpenseInput> = {
  columns: "id, date, cents, category, description",
  toDomain: (r) => ({
    id: String(r.id),
    date: String(r.date),
    cents: Number(r.cents),
    category: r.category as Category,
    description: String(r.description),
  }),
  toRow: (i) => ({ date: i.date, cents: i.cents, category: i.category, description: i.description }),
};

export const incomeMapper: RowMapper<Income, IncomeInput> = {
  columns: "id, date, cents, source",
  toDomain: (r) => ({
    id: String(r.id),
    date: String(r.date),
    cents: Number(r.cents),
    source: String(r.source),
  }),
  toRow: (i) => ({ date: i.date, cents: i.cents, source: i.source }),
};

/** Budgets store the month as the first day of the month (a date column). */
export const budgetMapper: RowMapper<Budget, BudgetInput> = {
  columns: "id, month, category, cents",
  toDomain: (r) => ({
    id: String(r.id),
    month: String(r.month).slice(0, 7),
    category: (r.category ?? null) as Category | null,
    cents: Number(r.cents),
  }),
  toRow: (i) => ({ month: `${i.month}-01`, category: i.category, cents: i.cents }),
};
