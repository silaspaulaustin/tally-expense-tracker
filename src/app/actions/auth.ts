"use server";

import type { AuthFormState } from "@/lib/auth/form-state";
import { captchaTokenFrom } from "@/lib/auth/captcha-token";
import { authErrorMessage } from "@/lib/auth/messages";
import { safeNext } from "@/lib/auth/routes";
import { getSiteUrl, MissingEnvError } from "@/lib/supabase/env";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  emailSchema,
  fieldErrors,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/schemas";

/** Catches configuration and network failures so a form always gets a readable answer. */
async function guarded(work: () => Promise<AuthFormState>): Promise<AuthFormState> {
  try {
    return await work();
  } catch (e) {
    if (e instanceof MissingEnvError) return { error: e.message };
    console.error("[auth]", e);
    return { error: "We couldn't reach the sign-in service. Check your connection and try again." };
  }
}

export async function signIn(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  return guarded(async () => {
    const { error } = await createServerSupabase().auth.signInWithPassword({
      ...parsed.data,
      options: { captchaToken: captchaTokenFrom(form) },
    });
    if (error) return { error: authErrorMessage(error, "Couldn't sign you in. Try again.") };
    return { redirectTo: safeNext(form.get("next")) };
  });
}

export async function signUp(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    displayName: form.get("displayName") ?? "",
    email: form.get("email"),
    password: form.get("password"),
    confirm: form.get("confirm"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };
  const { email, password, displayName } = parsed.data;

  return guarded(async () => {
    const { data, error } = await createServerSupabase().auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${getSiteUrl()}/auth/callback?next=/`,
        data: { display_name: displayName },
        captchaToken: captchaTokenFrom(form),
      },
    });
    if (error) {
      console.error("[auth] sign-up failed:", error.code, error.status, error.message);
      return { error: authErrorMessage(error, "Couldn't create your account. Try again.") };
    }
    // With email confirmation off, Supabase signs the user in straight away.
    if (data.session) return { redirectTo: "/" };
    return {
      message: `We sent a confirmation link to ${email}. Open it to finish creating your account.`,
    };
  });
}

export async function requestPasswordReset(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse(form.get("email"));
  if (!parsed.success) return { fieldErrors: { email: parsed.error.issues[0]?.message ?? "Enter a valid email address." } };

  return guarded(async () => {
    const { error } = await createServerSupabase().auth.resetPasswordForEmail(parsed.data, {
      redirectTo: `${getSiteUrl()}/auth/callback?next=/reset-password`,
      captchaToken: captchaTokenFrom(form),
    });
    // Same answer whether or not the account exists, so emails can't be probed.
    // Only rate limits and a failed human check are reported, since they say nothing about the account.
    if (error && (error.status === 429 || error.code === "captcha_failed")) {
      return { error: authErrorMessage(error, "") };
    }
    if (error) console.error("[auth] reset", error.code, error.message);
    return { message: "If an account exists for that email, we've sent a link to reset the password." };
  });
}

export async function updatePassword(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  return guarded(async () => {
    const supabase = createServerSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Your reset link has expired. Request a new one." };

    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) return { error: authErrorMessage(error, "Couldn't update your password. Try again.") };
    return { message: "Your password has been updated." };
  });
}

export async function signOut(): Promise<AuthFormState> {
  return guarded(async () => {
    const { error } = await createServerSupabase().auth.signOut();
    if (error) return { error: "Couldn't sign you out. Try again." };
    return { redirectTo: "/login" };
  });
}
