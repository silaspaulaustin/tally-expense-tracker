"use client";

import { useExpenses } from "./ExpensesContext";

export default function StatusBanner() {
  const { loadError, dismissLoadError } = useExpenses();
  if (!loadError) return null;
  return (
    <div
      role="alert"
      className="mb-6 flex items-start gap-4 rounded-xl border border-danger/30 bg-red-50 p-4 text-sm text-danger"
    >
      <p className="flex-1">{loadError}</p>
      <button onClick={dismissLoadError} className="font-semibold underline underline-offset-2">
        Dismiss
      </button>
    </div>
  );
}
