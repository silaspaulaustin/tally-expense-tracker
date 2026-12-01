import { describe, expect, it } from "vitest";
import {
  budgetInputSchema,
  expenseInputSchema,
  fieldErrors,
  idSchema,
  incomeInputSchema,
  signUpSchema,
} from "./schemas";
import { cleanText } from "./sanitize";

const validExpense = { date: "2026-11-30", cents: 1250, category: "Food", description: "Lunch" };

describe("cleanText", () => {
  it("strips control characters and collapses whitespace", () => {
    expect(cleanText("  a\u0000b\n\n c\t ")).toBe("a b c");
  });
});

describe("expenseInputSchema", () => {
  it("accepts a valid expense and trims text", () => {
    const r = expenseInputSchema.parse({ ...validExpense, description: "  Lunch  " });
    expect(r.description).toBe("Lunch");
  });

  const invalid: [Record<string, unknown>, string][] = [
    [{ cents: 0 }, "cents"],
    [{ cents: 12.5 }, "cents"],
    [{ cents: 100_000_001 }, "cents"],
    [{ date: "2026-02-30" }, "date"],
    [{ date: "1999-12-31" }, "date"],
    [{ category: "Rent" }, "category"],
    [{ description: "   " }, "description"],
    [{ description: "x".repeat(81) }, "description"],
  ];

  it.each(invalid)("rejects %o", (patch, field) => {
    const r = expenseInputSchema.safeParse({ ...validExpense, ...patch });
    expect(r.success).toBe(false);
    if (!r.success) expect(Object.keys(fieldErrors(r.error))).toContain(field);
  });

  it("drops unknown keys such as user_id", () => {
    const r = expenseInputSchema.parse({ ...validExpense, user_id: "someone-else" });
    expect(r).not.toHaveProperty("user_id");
  });
});

describe("incomeInputSchema", () => {
  it("requires a source", () => {
    expect(incomeInputSchema.safeParse({ date: "2026-11-01", cents: 500000, source: "" }).success).toBe(false);
    expect(incomeInputSchema.safeParse({ date: "2026-11-01", cents: 500000, source: "Salary" }).success).toBe(true);
  });
});

describe("budgetInputSchema", () => {
  it("allows an overall budget (null category)", () => {
    expect(budgetInputSchema.safeParse({ month: "2026-11", category: null, cents: 200000 }).success).toBe(true);
  });
  it("rejects a bad month", () => {
    expect(budgetInputSchema.safeParse({ month: "2026-13", category: null, cents: 1 }).success).toBe(false);
  });
});

describe("idSchema", () => {
  it("only accepts UUIDs", () => {
    expect(idSchema.safeParse("1; drop table expenses").success).toBe(false);
    expect(idSchema.safeParse("3f2504e0-4f89-41d3-9a0c-0305e82c3301").success).toBe(true);
  });
});

describe("signUpSchema", () => {
  const base = { displayName: "Ada", email: " Ada@Example.com ", password: "secret123", confirm: "secret123" };
  it("normalises the email", () => {
    expect(signUpSchema.parse(base).email).toBe("ada@example.com");
  });
  it("rejects weak or mismatched passwords", () => {
    expect(signUpSchema.safeParse({ ...base, password: "short", confirm: "short" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...base, password: "lettersonly", confirm: "lettersonly" }).success).toBe(false);
    const r = signUpSchema.safeParse({ ...base, confirm: "different1" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error).confirm).toBeDefined();
  });
});
