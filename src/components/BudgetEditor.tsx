"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { parseAmountToCents, validateAmount } from "@/lib/utils";

/** Inline amount form used to set or change a budget. */
export default function BudgetEditor({
  id,
  label,
  initialCents,
  onSave,
  onCancel,
}: {
  id: string;
  label: string;
  initialCents?: number;
  /** Resolves to an error message, or null when saved. */
  onSave: (cents: number) => Promise<string | null>;
  onCancel?: () => void;
}) {
  const [amount, setAmount] = useState(initialCents ? (initialCents / 100).toFixed(2) : "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus only when opened as an editor (it has Cancel), not for the always-visible form.
  const focusOnOpen = useRef(!!onCancel);
  useEffect(() => {
    if (focusOnOpen.current) inputRef.current?.focus();
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = validateAmount(amount);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError(null);
    const serverError = await onSave(parseAmountToCents(amount)!);
    setSaving(false);
    if (serverError) setError(serverError);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-wrap items-start gap-2">
      <div className="relative min-w-0 flex-1">
        <label htmlFor={id} className="sr-only">{label}</label>
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
        <input
          id={id}
          ref={inputRef}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && onCancel?.()}
          className="input pl-7 tabular-nums"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>
      <button type="submit" disabled={saving} className="btn btn-primary">
        {saving ? "Saving..." : "Save"}
      </button>
      {onCancel && (
        <button type="button" onClick={onCancel} className="btn btn-ghost">Cancel</button>
      )}
      {error && <p id={`${id}-error`} className="w-full text-sm text-danger">{error}</p>}
    </form>
  );
}
