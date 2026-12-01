import type { z } from "zod";
import { ValidationError } from "@/lib/errors";
import { firstError } from "./schemas";

/** Parses untrusted input or throws a ValidationError with a readable message. */
export function validate<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new ValidationError(firstError(result.error));
  return result.data;
}
