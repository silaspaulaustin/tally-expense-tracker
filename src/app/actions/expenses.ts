"use server";

import { z } from "zod";
import { runAction } from "@/lib/server/run-action";
import { generateSampleExpenses } from "@/lib/sample";
import { expenseInputSchema, idSchema, MAX_BULK } from "@/lib/validation/schemas";
import { validate } from "@/lib/validation/validate";

const bulkSchema = z
  .array(expenseInputSchema)
  .min(1, "There's nothing to import.")
  .max(MAX_BULK, `Import at most ${MAX_BULK} expenses at a time.`);

export async function listExpenses() {
  return runAction(({ repos }) => repos.expenses.list());
}

export async function createExpense(input: unknown) {
  return runAction(({ repos }) => repos.expenses.create(validate(expenseInputSchema, input)));
}

export async function updateExpense(id: unknown, input: unknown) {
  return runAction(({ repos }) =>
    repos.expenses.update(validate(idSchema, id), validate(expenseInputSchema, input))
  );
}

export async function deleteExpense(id: unknown) {
  return runAction(async ({ repos }) => {
    await repos.expenses.remove(validate(idSchema, id));
    return null;
  });
}

export async function deleteAllExpenses() {
  return runAction(async ({ repos }) => {
    await repos.expenses.removeAll();
    return [];
  });
}

export async function addSampleExpenses() {
  return runAction(async ({ repos }) => {
    await repos.expenses.createMany(generateSampleExpenses());
    return repos.expenses.list();
  });
}

/** Imports expenses saved in the browser before the user had an account. */
export async function importExpenses(inputs: unknown) {
  return runAction(async ({ repos }) => {
    await repos.expenses.createMany(validate(bulkSchema, inputs));
    return repos.expenses.list();
  });
}
