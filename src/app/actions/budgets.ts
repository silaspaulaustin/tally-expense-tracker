"use server";

import { ValidationError } from "@/lib/errors";
import { runAction } from "@/lib/server/run-action";
import { budgetInputSchema, idSchema, monthSchema } from "@/lib/validation/schemas";
import { validate } from "@/lib/validation/validate";

export async function listBudgets() {
  return runAction(({ repos }) => repos.budgets.list());
}

export async function saveBudget(input: unknown) {
  return runAction(({ repos }) => repos.budgets.save(validate(budgetInputSchema, input)));
}

export async function deleteBudget(id: unknown) {
  return runAction(async ({ repos }) => {
    await repos.budgets.remove(validate(idSchema, id));
    return null;
  });
}

/** Copies one month's budgets into another and returns the full, updated list. */
export async function copyBudgets(fromMonth: unknown, toMonth: unknown) {
  return runAction(async ({ repos }) => {
    const from = validate(monthSchema, fromMonth);
    const to = validate(monthSchema, toMonth);
    if (from === to) throw new ValidationError("Choose a different month to copy from.");
    const copied = await repos.budgets.copyMonth(from, to);
    if (copied === 0) throw new ValidationError("There are no budgets in that month to copy.");
    return repos.budgets.list();
  });
}
