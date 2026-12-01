"use client";

import Link from "next/link";
import { updatePassword } from "@/app/actions/auth";
import AuthCard from "@/components/auth/AuthCard";
import FormMessages from "@/components/auth/FormMessages";
import TextField from "@/components/auth/TextField";
import { useFormAction } from "@/hooks/useFormAction";

/** Reached from the password-reset email, which signs the user in with a recovery session. */
export default function ResetPasswordPage() {
  const { state, pending, onSubmit } = useFormAction(updatePassword);

  return (
    <div className="mx-auto max-w-sm">
      <AuthCard title="Choose a new password">
        {state.message ? (
          <div className="space-y-4">
            <FormMessages state={state} />
            <Link href="/" className="btn btn-primary w-full">Go to overview</Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <TextField
              id="password"
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              hint="At least 8 characters, with a letter and a number."
              error={state.fieldErrors?.password}
            />
            <TextField
              id="confirm"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              required
              error={state.fieldErrors?.confirm}
            />
            <FormMessages state={state} />
            <button type="submit" disabled={pending} className="btn btn-primary w-full">
              {pending ? "Saving..." : "Update password"}
            </button>
          </form>
        )}
      </AuthCard>
    </div>
  );
}
