"use client";

import Link from "next/link";
import { useState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import AuthCard from "@/components/auth/AuthCard";
import CaptchaField from "@/components/auth/CaptchaField";
import { captchaEnabled } from "@/lib/auth/captcha-config";
import FormMessages from "@/components/auth/FormMessages";
import TextField from "@/components/auth/TextField";
import { useFormAction } from "@/hooks/useFormAction";

export default function ForgotPasswordPage() {
  const { state, pending, onSubmit } = useFormAction(requestPasswordReset);
  const [human, setHuman] = useState(!captchaEnabled);

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your email and we'll send you a link to choose a new password."
      footer={
        <Link href="/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>
      }
    >
      {state.message ? (
        <FormMessages state={state} />
      ) : (
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <TextField
            id="email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            error={state.fieldErrors?.email}
          />
          <CaptchaField onVerifiedChange={setHuman} resetSignal={state} />
          <FormMessages state={state} />
          <button type="submit" disabled={pending || !human} className="btn btn-primary w-full">
            {pending ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
