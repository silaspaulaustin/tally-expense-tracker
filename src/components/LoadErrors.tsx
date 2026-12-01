"use client";

import { useBudgets } from "./BudgetsContext";
import { useExpenses } from "./ExpensesContext";
import { useIncome } from "./IncomeContext";
import StatusBanner from "./StatusBanner";

/** Shows a banner for each data source that failed to load. */
export default function LoadErrors() {
  const sources = [useExpenses(), useIncome(), useBudgets()];
  return (
    <>
      {sources.map((s, i) =>
        s.loadError ? (
          <StatusBanner
            key={i}
            message={s.loadError}
            onDismiss={s.dismissLoadError}
            onRetry={() => {
              s.dismissLoadError();
              s.retryLoad();
            }}
          />
        ) : null
      )}
    </>
  );
}
