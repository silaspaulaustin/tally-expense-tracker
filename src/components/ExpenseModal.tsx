"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CATEGORIES, CATEGORY_COLORS, type Expense, type ExpenseDraft, type ExpenseInput } from "@/lib/types";
import { parseAmountToCents, todayISO, validateDraft } from "@/lib/utils";
import { useDraftForm } from "@/hooks/useDraftForm";
import Dialog from "./Dialog";
import Field from "./Field";

export default function ExpenseModal({
  editing,
  onSubmit,
  onClose,
}: {
  editing: Expense | null;
  /** Resolves to an error message, or null when saved. */
  onSubmit: (input: ExpenseInput) => Promise<string | null>;
  onClose: () => void;
}) {
  const { draft, set, touch, shown, a11y, attemptSubmit } = useDraftForm<ExpenseDraft>(
    () =>
      editing
        ? {
            date: editing.date,
            amount: (editing.cents / 100).toFixed(2),
            category: editing.category,
            description: editing.description,
          }
        : { date: todayISO(), amount: "", category: "Food", description: "" },
    validateDraft
  );
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const amountRef = useRef<HTMLInputElement>(null);
  useEffect(() => amountRef.current?.focus(), []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving || !attemptSubmit()) return;
    setSaving(true);
    setServerError(null);
    const error = await onSubmit({
      date: draft.date,
      cents: parseAmountToCents(draft.amount)!,
      category: draft.category,
      description: draft.description.trim(),
    });
    // On success the provider closes (unmounts) this modal.
    if (error) {
      setServerError(error);
      setSaving(false);
    }
  }

  return (
    <Dialog id="expense-form" title={editing ? "Edit expense" : "Add expense"} onClose={onClose}>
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
            maxLength={120}
            placeholder="What was it for?"
            value={draft.description}
            onChange={(e) => set("description", e.target.value)}
            onBlur={() => touch("description")}
            className="input"
            {...a11y("description")}
          />
        </Field>

        {serverError && <p role="alert" className="text-sm text-danger">{serverError}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? "Saving..." : editing ? "Save changes" : "Add expense"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
