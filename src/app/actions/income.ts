"use server";

import { runAction } from "@/lib/server/run-action";
import { generateSampleIncome } from "@/lib/sample";
import { idSchema, incomeInputSchema } from "@/lib/validation/schemas";
import { validate } from "@/lib/validation/validate";

export async function listIncome() {
  return runAction(({ repos }) => repos.income.list());
}

export async function createIncome(input: unknown) {
  return runAction(({ repos }) => repos.income.create(validate(incomeInputSchema, input)));
}

export async function updateIncome(id: unknown, input: unknown) {
  return runAction(({ repos }) =>
    repos.income.update(validate(idSchema, id), validate(incomeInputSchema, input))
  );
}

export async function deleteIncome(id: unknown) {
  return runAction(async ({ repos }) => {
    await repos.income.remove(validate(idSchema, id));
    return null;
  });
}

export async function deleteAllIncome() {
  return runAction(async ({ repos }) => {
    await repos.income.removeAll();
    return [];
  });
}

export async function addSampleIncome() {
  return runAction(async ({ repos }) => {
    await repos.income.createMany(generateSampleIncome());
    return repos.income.list();
  });
}
