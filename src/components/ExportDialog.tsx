"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useExpenses } from "./ExpensesContext";
import { XIcon } from "./icons";
import { sum } from "@/lib/analytics";
import {
  CATEGORIES,
  CATEGORY_COLORS,
  type Category,
  type Expense,
} from "@/lib/types";
import {
  FORMATS,
  buildExport,
  downloadFile,
  filterForExport,
  validateOptions,
  type ExportFormat,
  type ExportOptions,
} from "@/lib/export";
import { formatCurrency } from "@/lib/utils";

export default function ExportDialog({
  expenses,
  onClose,
}: {
  expenses: Expense[];
  onClose: () => void;
}) {
  const { notify } = useExpenses();
  const [opts, setOpts] = useState<ExportOptions>({
    format: "csv",
    from: "",
    to: "",
    categories: [...CATEGORIES],
    minAmount: "",
    maxAmount: "",
  });

  const error = validateOptions(opts);
  const matched = useMemo(
    () => (error ? [] : filterForExport(expenses, opts)),
    [expenses, opts, error]
  );

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const set = <K extends keyof ExportOptions>(k: K, v: ExportOptions[K]) =>
    setOpts((o) => ({ ...o, [k]: v }));
  const toggle = (c: Category) =>
    setOpts((o) => ({
      ...o,
      categories: o.categories.includes(c)
        ? o.categories.filter((x) => x !== c)
        : [...o.categories, c],
    }));

  function handleExport() {
    try {
      const { content, filename, mime } = buildExport(matched, opts.format);
      downloadFile(filename, content, mime);
      notify(
        `Exported ${matched.length} expense${matched.length === 1 ? "" : "s"} as ${FORMATS[opts.format].label}`
      );
      onClose();
    } catch {
      notify("Couldn't create the file. Try again.", "error");
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:max-w-lg sm:rounded-2xl"
      >
        <div className="flex items-start justify-between">
          <h2 id="export-title" className="font-display text-2xl font-bold">Export expenses</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-muted hover:bg-canvas hover:text-ink"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <fieldset>
            <legend className="label">Format</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(FORMATS) as ExportFormat[]).map((f) => (
                <label key={f} className="cursor-pointer">
                  <input
                    type="radio"
                    name="format"
                    value={f}
                    checked={opts.format === f}
                    onChange={() => set("format", f)}
                    className="peer sr-only"
                  />
                  <span className="block rounded-lg border border-line p-3 text-sm peer-checked:border-brand peer-checked:bg-brand-soft peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand">
                    <span className="block font-semibold">{FORMATS[f].label}</span>
                    <span className="block text-xs text-muted">{FORMATS[f].hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="ex-from" className="label">From</label>
              <input id="ex-from" type="date" value={opts.from} onChange={(e) => set("from", e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="ex-to" className="label">To</label>
              <input id="ex-to" type="date" value={opts.to} onChange={(e) => set("to", e.target.value)} className="input" />
            </div>
            <div>
              <label htmlFor="ex-min" className="label">Minimum amount</label>
              <input id="ex-min" inputMode="decimal" placeholder="0.00" value={opts.minAmount} onChange={(e) => set("minAmount", e.target.value)} className="input tabular-nums" />
            </div>
            <div>
              <label htmlFor="ex-max" className="label">Maximum amount</label>
              <input id="ex-max" inputMode="decimal" placeholder="No limit" value={opts.maxAmount} onChange={(e) => set("maxAmount", e.target.value)} className="input tabular-nums" />
            </div>
          </div>

          <fieldset>
            <legend className="label">Categories</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((c) => (
                <label key={c} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={opts.categories.includes(c)}
                    onChange={() => toggle(c)}
                    className="h-4 w-4 accent-brand"
                  />
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[c] }} />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>

          <p role={error ? "alert" : "status"} className={`text-sm ${error ? "text-danger" : "text-muted"}`}>
            {error ??
              `${matched.length} of ${expenses.length} expenses match, totaling ${formatCurrency(sum(matched))}.`}
          </p>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button
            type="button"
            onClick={handleExport}
            disabled={!!error || matched.length === 0}
            className="btn btn-primary"
          >
            Export {matched.length > 0 && !error ? `${matched.length} expenses` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}