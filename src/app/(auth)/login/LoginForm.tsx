"use client";

import Link from "next/link";
import { useState } from "react";
import { signIn } from "@/app/actions/auth";
import AuthCard from "@/components/auth/AuthCard";
import CaptchaField from "@/components/auth/CaptchaField";
import { captchaEnabled } from "@/lib/auth/captcha-config";
import FormMessages from "@/components/auth/FormMessages";
import TextField from "@/components/auth/TextField";
import { useFormAction } from "@/hooks/useFormAction";

export default function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const { state, pending, onSubmit } = useFormAction(signIn);
  const [human, setHuman] = useState(!captchaEnabled);
  const shownState = state.error || state.message || !notice ? state : { error: notice };

  return (
    <AuthCard
      title="Sign in"
      subtitle="Welcome back."
      footer={
        <>
          New to Tally?{" "}
          <Link href="/signup" className="font-semibold text-brand hover:underline">Create an account</Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <input type="hidden" name="next" value={next} />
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
          autoComplete="current-password"
          required
          error={state.fieldErrors?.password}
        />
        <div className="text-right text-sm">
          <Link href="/forgot-password" className="font-semibold text-brand hover:underline">
            Forgot password?
          </Link>
        </div>
        <CaptchaField onVerifiedChange={setHuman} resetSignal={state} />
        <FormMessages state={shownState} />
        <button type="submit" disabled={pending || !human} className="btn btn-primary w-full">
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </AuthCard>
  );
}
