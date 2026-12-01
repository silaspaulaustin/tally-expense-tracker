"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import {
  addSampleIncome,
  createIncome,
  deleteAllIncome,
  deleteIncome,
  listIncome,
  updateIncome,
} from "@/app/actions/income";
import { useRecordManager } from "@/hooks/useRecordManager";
import type { LoadStatus, RecordGateway } from "@/hooks/useRecordStore";
import type { Income, IncomeInput } from "@/lib/types";
import IncomeModal from "./IncomeModal";

const gateway: RecordGateway<Income, IncomeInput> = {
  list: listIncome,
  create: createIncome,
  update: updateIncome,
  remove: deleteIncome,
};

const LABELS = { singular: "income", plural: "income records" };

interface IncomeContextValue {
  income: Income[];
  status: LoadStatus;
  loadError: string | null;
  dismissLoadError: () => void;
  retryLoad: () => void;
  busy: boolean;
  openForm: (income?: Income) => void;
  removeIncome: (id: string) => void;
  loadSample: () => Promise<boolean>;
  clearAll: () => Promise<boolean>;
}

const Ctx = createContext<IncomeContextValue | null>(null);

export function useIncome(): IncomeContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useIncome must be used inside <IncomeProvider>");
  return ctx;
}

export function IncomeProvider({ children }: { children: ReactNode }) {
  const m = useRecordManager(gateway, LABELS);
  const { runBulk } = m;

  const loadSample = useCallback(() => runBulk(addSampleIncome, "Added sample income"), [runBulk]);
  const clearAll = useCallback(() => runBulk(deleteAllIncome, "All income deleted", "info"), [runBulk]);

  const value = useMemo<IncomeContextValue>(
    () => ({
      income: m.items,
      status: m.status,
      loadError: m.loadError,
      dismissLoadError: m.dismissLoadError,
      retryLoad: () => void m.reload(),
      busy: m.busy,
      openForm: m.openForm,
      removeIncome: (id) => void m.remove(id),
      loadSample,
      clearAll,
    }),
    [m.items, m.status, m.loadError, m.dismissLoadError, m.reload, m.busy, m.openForm, m.remove, loadSample, clearAll]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {m.form && (
        <IncomeModal
          key={m.form.editing?.id ?? "new"}
          editing={m.form.editing}
          onSubmit={m.submit}
          onClose={m.closeForm}
        />
      )}
    </Ctx.Provider>
  );
}
