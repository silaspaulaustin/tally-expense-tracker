"use client";

import { useState, type FormEvent } from "react";
import type { AuthFormState } from "@/lib/auth/form-state";

type FormAction = (prev: AuthFormState, form: FormData) => Promise<AuthFormState>;

/**
 * Submits a form to a server action and tracks pending state and the result.
 * When the result asks for a redirect, does a full page load so the app restarts with the new session.
 */
export function useFormAction(action: FormAction) {
  const [state, setState] = useState<AuthFormState>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      const result = await action(state, form);
      setState(result);
      if (result.redirectTo) {
        window.location.assign(result.redirectTo);
        return; // stay "pending" while the page changes
      }
    } catch {
      setState({ error: "Something went wrong. Check your connection and try again." });
    }
    setPending(false);
  }

  return { state, pending, onSubmit };
}
