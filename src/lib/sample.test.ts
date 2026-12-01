import { describe, expect, it } from "vitest";
import { generateSampleExpenses, generateSampleIncome } from "./sample";
import { expenseInputSchema, incomeInputSchema } from "./validation/schemas";

describe("sample data", () => {
  const today = new Date(2026, 10, 30);

  it("only produces expenses the server will accept", () => {
    const sample = generateSampleExpenses(today);
    expect(sample).toHaveLength(50);
    for (const e of sample) expect(expenseInputSchema.safeParse(e).success).toBe(true);
  });

  it("only produces income the server will accept, never in the future", () => {
    const sample = generateSampleIncome(today);
    expect(sample.length).toBeGreaterThan(0);
    for (const i of sample) {
      expect(incomeInputSchema.safeParse(i).success).toBe(true);
      expect(i.date <= "2026-11-30").toBe(true);
    }
  });
});
