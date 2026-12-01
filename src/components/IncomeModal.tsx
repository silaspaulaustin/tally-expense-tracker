"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Income, IncomeDraft, IncomeInput } from "@/lib/types";
import { parseAmountToCents, todayISO, validateIncomeDraft } from "@/lib/utils";
import { useDraftForm } from "@/hooks/useDraftForm";
import Dialog from "./Dialog";
import Field from "./Field";

const SUGGESTIONS = ["Salary", "Freelance project", "Bonus", "Refund", "Interest", "Gift"];

export default function IncomeModal({
  editing,
  onSubmit,
  onClose,
}: {
  editing: Income | null;
  onSubmit: (input: IncomeInput) => Promise<string | null>;
  onClose: () => void;
}) {
  const { draft, set, touch, shown, a11y, attemptSubmit } = useDraftForm<IncomeDraft>(
    () =>
      editing
        ? { date: editing.date, amount: (editing.cents / 100).toFixed(2), source: editing.source }
        : { date: todayISO(), amount: "", source: "" },
    validateIncomeDraft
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
      source: draft.source.trim(),
    });
    if (error) {
      setServerError(error);
      setSaving(false);
    }
  }

  return (
    <Dialog id="income-form" title={editing ? "Edit income" : "Add income"} onClose={onClose}>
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

        <Field id="source" label="Source" error={shown("source")}>
          <input
            id="source"
            autoComplete="off"
            list="income-sources"
            maxLength={120}
            placeholder="Salary, freelance, refund..."
            value={draft.source}
            onChange={(e) => set("source", e.target.value)}
            onBlur={() => touch("source")}
            className="input"
            {...a11y("source")}
          />
          <datalist id="income-sources">
            {SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>

        {serverError && <p role="alert" className="text-sm text-danger">{serverError}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? "Saving..." : editing ? "Save changes" : "Add income"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
