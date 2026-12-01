import type { SupabaseClient } from "@supabase/supabase-js";
import type { Repositories } from "./types";
import { SupabaseBudgetRepository } from "./supabase/budget-repository";
import { expenseMapper, incomeMapper } from "./supabase/mappers";
import { SupabaseRecordRepository } from "./supabase/record-repository";

/** Composition root: the one place that knows which storage implementation is used. */
export function createRepositories(db: SupabaseClient, userId: string): Repositories {
  return {
    expenses: new SupabaseRecordRepository(db, "expenses", userId, expenseMapper),
    income: new SupabaseRecordRepository(db, "income", userId, incomeMapper),
    budgets: new SupabaseBudgetRepository(db, userId),
  };
}

export type { Repositories } from "./types";
