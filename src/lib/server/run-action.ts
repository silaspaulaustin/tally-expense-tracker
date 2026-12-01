import "server-only";
import type { User } from "@supabase/supabase-js";
import { fail, ok, type ActionResult } from "@/lib/actions/result";
import { requireUser } from "@/lib/auth/session";
import { UserFacingError } from "@/lib/errors";
import { createRepositories, type Repositories } from "@/lib/repositories";

export interface ActionContext {
  user: User;
  repos: Repositories;
}

/** Turns any thrown error into an ActionResult. Unexpected errors are logged, never shown. */
export function toFailure<T>(error: unknown): ActionResult<T> {
  if (error instanceof UserFacingError) return fail(error.message, error.code);
  console.error("[action]", error);
  return fail("Something went wrong on our side. Try again in a moment.");
}

/** Runs authenticated work: checks the session, builds user-scoped repositories, and catches errors. */
export async function runAction<T>(work: (ctx: ActionContext) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const { supabase, user } = await requireUser();
    return ok(await work({ user, repos: createRepositories(supabase, user.id) }));
  } catch (error) {
    return toFailure<T>(error);
  }
}
