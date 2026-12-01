"use client";

import { useState } from "react";

/**
 * Form state for a draft object: values, which fields were touched, and which errors to show.
 * Errors appear after a field loses focus or after the first submit attempt.
 */
export function useDraftForm<D extends { [K in keyof D]: string }>(
  initial: () => D,
  validate: (draft: D) => Partial<Record<keyof D, string>>
) {
  const [draft, setDraft] = useState<D>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof D, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const errors = validate(draft);
  const isValid = Object.keys(errors).length === 0;

  const set = <K extends keyof D>(key: K, value: D[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const touch = (key: keyof D) => setTouched((t) => ({ ...t, [key]: true }));
  const shown = (key: keyof D) => (submitted || touched[key] ? errors[key] : undefined);
  const a11y = (key: keyof D) => ({
    "aria-invalid": !!shown(key),
    "aria-describedby": shown(key) ? `${String(key)}-error` : undefined,
  });

  /** Marks the form as submitted; returns true when it is valid. */
  const attemptSubmit = () => {
    setSubmitted(true);
    return isValid;
  };

  return { draft, set, touch, shown, a11y, attemptSubmit, setDraft };
}
