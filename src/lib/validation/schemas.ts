import { z } from "zod";
import { CATEGORIES } from "@/lib/types";
import { isValidISO } from "@/lib/utils";
import { cleanText } from "./sanitize";

/* ---------- building blocks ---------- */

export const MAX_CENTS = 100_000_000;

const text = (what: string, max: number) =>
  z
    .string({ error: `Add ${what}.` })
    .transform(cleanText)
    .pipe(z.string().min(1, `Add ${what}.`).max(max, `Keep it under ${max} characters.`));

const isoDate = z
  .string({ error: "Pick a date." })
  .refine(isValidISO, "Enter a valid date.")
  .refine((d) => d >= "2000-01-01" && d <= "2100-12-31", "Choose a date between 2000 and 2100.");

const monthKey = z
  .string({ error: "Pick a month." })
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Pick a valid month.")
  .refine((m) => m >= "2000-01" && m <= "2100-12", "Choose a month between 2000 and 2100.");

const cents = z
  .number({ error: "Enter an amount." })
  .int("Amount must be in whole cents.")
  .positive("Amount must be greater than $0.")
  .max(MAX_CENTS, "Amount is too large.");

const category = z.enum(CATEGORIES, { error: "Choose a category." });

/* ---------- records ---------- */

export const idSchema = z.uuid({ error: "That record id isn't valid." });

export const expenseInputSchema = z.object({
  date: isoDate,
  cents,
  category,
  description: text("a short description", 80),
});

export const incomeInputSchema = z.object({
  date: isoDate,
  cents,
  source: text("where the money came from", 80),
});

export const budgetInputSchema = z.object({
  month: monthKey,
  category: category.nullable(),
  cents,
});

export const monthSchema = monthKey;

/** Upper bound for bulk inserts (sample data, browser import). */
export const MAX_BULK = 2000;

/* ---------- auth ---------- */

export const emailSchema = z
  .string({ error: "Enter your email address." })
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));

export const passwordSchema = z
  .string({ error: "Enter a password." })
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.")
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Use at least one letter and one number.");

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password."),
});

export const signUpSchema = z
  .object({
    displayName: z
      .string()
      .transform(cleanText)
      .pipe(z.string().max(80, "Keep your name under 80 characters.")),
    email: emailSchema,
    password: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "The passwords don't match.", path: ["confirm"] });

export const resetPasswordSchema = z
  .object({ password: passwordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "The passwords don't match.", path: ["confirm"] });

/* ---------- helpers ---------- */

export type FieldErrors = Record<string, string>;

/** First message per field, for showing next to inputs. */
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.length ? String(issue.path[0]) : "form";
    out[key] ??= issue.message;
  }
  return out;
}

export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}
