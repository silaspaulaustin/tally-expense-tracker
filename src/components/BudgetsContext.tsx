"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { copyBudgets, deleteBudget, listBudgets, saveBudget } from "@/app/actions/budgets";
import { call, type LoadStatus } from "@/hooks/useRecordStore";
import type { Budget, BudgetInput } from "@/lib/types";
import { monthLabel } from "@/lib/utils";
import { useToast } from "./ToastProvider";

interface BudgetsContextValue {
  budgets: Budget[];
  status: LoadStatus;
  loadError: string | null;
  dismissLoadError: () => void;
  retryLoad: () => void;
  /** Creates or replaces a budget. Resolves to an error message, or null on success. */
  save: (input: BudgetInput) => Promise<string | null>;
  remove: (budget: Budget) => Promise<void>;
  copy: (fromMonth: string, toMonth: string) => Promise<void>;
}

const Ctx = createContext<BudgetsContextValue | null>(null);

export function useBudgets(): BudgetsContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useBudgets must be used inside <BudgetsProvider>");
  return ctx;
}

const sameSlot = (a: Pick<Budget, "month" | "category">, b: Pick<Budget, "month" | "category">) =>
  a.month === b.month && a.category === b.category;

export function BudgetsProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const result = await call(listBudgets);
    if (result.ok) {
      setBudgets(result.data);
      setLoadError(null);
    } else {
      setLoadError(`Couldn't load your budgets. ${result.error}`);
    }
    setStatus("ready");
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = useCallback(
    async (input: BudgetInput) => {
      const result = await call(() => saveBudget(input));
      if (!result.ok) return result.error;
      setBudgets((prev) => [result.data, ...prev.filter((b) => !sameSlot(b, result.data))]);
      notify("Budget saved");
      return null;
    },
    [notify]
  );

  const remove = useCallback(
    async (budget: Budget) => {
      setBudgets((prev) => prev.filter((b) => b.id !== budget.id));
      const result = await call(() => deleteBudget(budget.id));
      if (result.ok) {
        notify("Budget removed", "info");
      } else {
        setBudgets((prev) => (prev.some((b) => b.id === budget.id) ? prev : [budget, ...prev]));
        notify(result.error, "error");
      }
    },
    [notify]
  );

  const copy = useCallback(
    async (fromMonth: string, toMonth: string) => {
      const result = await call(() => copyBudgets(fromMonth, toMonth));
      if (result.ok) {
        setBudgets(result.data);
        notify(`Copied budgets from ${monthLabel(fromMonth, true)}`);
      } else {
        notify(result.error, "error");
      }
    },
    [notify]
  );

  const dismissLoadError = useCallback(() => setLoadError(null), []);

  const value = useMemo<BudgetsContextValue>(
    () => ({
      budgets,
      status,
      loadError,
      dismissLoadError,
      retryLoad: () => void reload(),
      save,
      remove,
      copy,
    }),
    [budgets, status, loadError, dismissLoadError, reload, save, remove, copy]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
