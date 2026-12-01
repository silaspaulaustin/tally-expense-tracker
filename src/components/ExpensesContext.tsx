"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import {
  addSampleExpenses,
  createExpense,
  deleteAllExpenses,
  deleteExpense,
  importExpenses as importExpensesAction,
  listExpenses,
  updateExpense,
} from "@/app/actions/expenses";
import { useRecordManager } from "@/hooks/useRecordManager";
import type { LoadStatus, RecordGateway } from "@/hooks/useRecordStore";
import type { Expense, ExpenseInput } from "@/lib/types";
import { MAX_BULK } from "@/lib/validation/schemas";
import ExpenseModal from "./ExpenseModal";

/** Server actions that back the expense list. */
const gateway: RecordGateway<Expense, ExpenseInput> = {
  list: listExpenses,
  create: createExpense,
  update: updateExpense,
  remove: deleteExpense,
};

const LABELS = { singular: "expense", plural: "expenses" };

interface ExpensesContextValue {
  expenses: Expense[];
  status: LoadStatus;
  loadError: string | null;
  dismissLoadError: () => void;
  retryLoad: () => void;
  busy: boolean;
  openForm: (expense?: Expense) => void;
  removeExpense: (id: string) => void;
  loadSample: () => Promise<boolean>;
  clearAll: () => Promise<boolean>;
  importExpenses: (inputs: ExpenseInput[]) => Promise<boolean>;
}

const Ctx = createContext<ExpensesContextValue | null>(null);

export function useExpenses(): ExpensesContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useExpenses must be used inside <ExpensesProvider>");
  return ctx;
}

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const m = useRecordManager(gateway, LABELS);
  const { runBulk } = m;

  const loadSample = useCallback(() => runBulk(addSampleExpenses, "Added sample expenses"), [runBulk]);
  const clearAll = useCallback(() => runBulk(deleteAllExpenses, "All expenses deleted", "info"), [runBulk]);

  const importExpenses = useCallback(
    async (inputs: ExpenseInput[]) => {
      for (let i = 0; i < inputs.length; i += MAX_BULK) {
        const chunk = inputs.slice(i, i + MAX_BULK);
        const last = i + MAX_BULK >= inputs.length;
        const ok = await runBulk(
          () => importExpensesAction(chunk),
          last ? `Imported ${inputs.length} expense${inputs.length === 1 ? "" : "s"}` : "Importing..."
        );
        if (!ok) return false;
      }
      return true;
    },
    [runBulk]
  );

  const value = useMemo<ExpensesContextValue>(
    () => ({
      expenses: m.items,
      status: m.status,
      loadError: m.loadError,
      dismissLoadError: m.dismissLoadError,
      retryLoad: () => void m.reload(),
      busy: m.busy,
      openForm: m.openForm,
      removeExpense: (id) => void m.remove(id),
      loadSample,
      clearAll,
      importExpenses,
    }),
    [m.items, m.status, m.loadError, m.dismissLoadError, m.reload, m.busy, m.openForm, m.remove, loadSample, clearAll, importExpenses]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {m.form && (
        <ExpenseModal
          key={m.form.editing?.id ?? "new"}
          editing={m.form.editing}
          onSubmit={m.submit}
          onClose={m.closeForm}
        />
      )}
    </Ctx.Provider>
  );
}
