"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  CATEGORIES,
  CATEGORY_COLORS,
  type Expense,
  type ExpenseDraft,
  type ExpenseInput,
} from "@/lib/types";
import { XIcon } from "./icons";
import { parseAmountToCents, todayISO, validateDraft, type DraftErrors } from "@/lib/utils";

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}

export default function ExpenseModal({
  editing,
  onSubmit,
  onClose,
}: {
  editing: Expense | null;
  onSubmit: (input: ExpenseInput) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<ExpenseDraft>(() =>
    editing
      ? {
          date: editing.date,
          amount: (editing.cents / 100).toFixed(2),
          category: editing.category,
          description: editing.description,
        }
      : { date: todayISO(), amount: "", category: "Food", description: "" }
  );
  const [touched, setTouched] = useState<Partial<Record<keyof ExpenseDraft, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const errors = validateDraft(draft);
  const shown = (k: keyof DraftErrors) => (submitted || touched[k] ? errors[k] : undefined);
  const touch = (k: keyof ExpenseDraft) => setTouched((t) => ({ ...t, [k]: true }));
  const set = <K extends keyof ExpenseDraft>(k: K, v: ExpenseDraft[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));
  const a11y = (k: keyof DraftErrors) => ({
    "aria-invalid": !!shown(k),
    "aria-describedby": shown(k) ? `${k}-error` : undefined,
  });

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    amountRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;
    onSubmit({
      date: draft.date,
      cents: parseAmountToCents(draft.amount)!,
      category: draft.category,
      description: draft.description.trim(),
    });
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="expense-form-title"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:max-w-md sm:rounded-2xl"
      >
        <div className="flex items-start justify-between">
          <h2 id="expense-form-title" className="font-display text-2xl font-bold">
            {editing ? "Edit expense" : "Add expense"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-muted hover:bg-canvas hover:text-ink"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field id="amount" label="Amount" error={shown("amount")}>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted">$</span>
                <input
                  id="amount"
                  ref={amountRef}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  value={draft.amount}
                  onChange={(e) => set("amount", e.target.value)}
                  onBlur={() => touch("amount")}
                  className="input pl-7 tabular-nums"
                  {...a11y("amount")}
                />
              </div>
            </Field>
            <Field id="date" label="Date" error={shown("date")}>
              <input
                id="date"
                type="date"
                value={draft.date}
                onChange={(e) => set("date", e.target.value)}
                onBlur={() => touch("date")}
                className="input"
                {...a11y("date")}
              />
            </Field>
          </div>

          <fieldset>
            <legend className="label">Category</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((c) => (
                <label key={c} className="cursor-pointer">
                  <input
                    type="radio"
                    name="category"
                    value={c}
                    checked={draft.category === c}
                    onChange={() => set("category", c)}
                    className="peer sr-only"
                  />
                  <span className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm peer-checked:border-brand peer-checked:bg-brand-soft peer-checked:font-semibold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[c] }} />
                    {c}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <Field id="description" label="Description" error={shown("description")}>
            <input
              id="description"
              autoComplete="off"
              placeholder="What was it for?"
              value={draft.description}
              onChange={(e) => set("description", e.target.value)}
              onBlur={() => touch("description")}
              className="input"
              {...a11y("description")}
            />
          </Field>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
            <button type="submit" className="btn btn-primary">
              {editing ? "Save changes" : "Add expense"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
