import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { AuthRequiredError } from "@/lib/errors";
import { MissingEnvError } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";

export interface AuthedContext {
  supabase: SupabaseClient;
  user: User;
}

/** The signed-in user and a client scoped to them, or an AuthRequiredError. */
export async function requireUser(): Promise<AuthedContext> {
  const supabase = createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new AuthRequiredError();
  return { supabase, user };
}

/** The signed-in user, or null when signed out or Supabase isn't configured yet. */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const {
      data: { user },
    } = await createServerSupabase().auth.getUser();
    return user;
  } catch (e) {
    if (e instanceof MissingEnvError) return null;
    throw e;
  }
}
