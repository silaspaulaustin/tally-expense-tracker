import type { Budget, BudgetInput, Expense, ExpenseInput, Income, IncomeInput } from "@/lib/types";

/**
 * Storage contracts. Server actions depend on these, never on Supabase directly,
 * so the database can be swapped or faked in tests without touching business logic.
 * Every implementation is scoped to one user.
 */
export interface RecordRepository<T extends { id: string }, TInput> {
  list(): Promise<T[]>;
  create(input: TInput): Promise<T>;
  createMany(inputs: TInput[]): Promise<number>;
  update(id: string, input: TInput): Promise<T>;
  remove(id: string): Promise<void>;
  removeAll(): Promise<void>;
}

export type ExpenseRepository = RecordRepository<Expense, ExpenseInput>;
export type IncomeRepository = RecordRepository<Income, IncomeInput>;

export interface BudgetRepository {
  list(): Promise<Budget[]>;
  /** Creates or replaces the budget for that month and category. */
  save(input: BudgetInput): Promise<Budget>;
  remove(id: string): Promise<void>;
  /** Copies budgets from one month to another, keeping any already set in the target month. */
  copyMonth(fromMonth: string, toMonth: string): Promise<number>;
}

export interface Repositories {
  expenses: ExpenseRepository;
  income: IncomeRepository;
  budgets: BudgetRepository;
}
