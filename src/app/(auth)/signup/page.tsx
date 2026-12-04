"use client";

import Link from "next/link";
import { useState } from "react";
import { signUp } from "@/app/actions/auth";
import AuthCard from "@/components/auth/AuthCard";
import CaptchaField from "@/components/auth/CaptchaField";
import { captchaEnabled } from "@/lib/auth/captcha-config";
import FormMessages from "@/components/auth/FormMessages";
import TextField from "@/components/auth/TextField";
import { useFormAction } from "@/hooks/useFormAction";

export default function SignUpPage() {
  const { state, pending, onSubmit } = useFormAction(signUp);
  const [human, setHuman] = useState(!captchaEnabled);
  const done = !!state.message;

  return (
    <AuthCard
      title="Create your account"
      subtitle="Track spending, income and budgets in one place."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand hover:underline">Sign in</Link>
        </>
      }
    >
      {done ? (
        <FormMessages state={state} />
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <TextField
            id="displayName"
            label="Name (optional)"
            autoComplete="name"
            maxLength={80}
            error={state.fieldErrors?.displayName}
          />
          <TextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            error={state.fieldErrors?.email}
          />
          <TextField
            id="password"
            label="Password"
            type="password"
            autoComplete="new-password"
            required
            hint="At least 8 characters, with a letter and a number."
            error={state.fieldErrors?.password}
          />
          <TextField
            id="confirm"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            error={state.fieldErrors?.confirm}
          />
          <CaptchaField onVerifiedChange={setHuman} resetSignal={state} />
          <FormMessages state={state} />
          <button type="submit" disabled={pending || !human} className="btn btn-primary w-full">
            {pending ? "Creating account..." : "Create account"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
