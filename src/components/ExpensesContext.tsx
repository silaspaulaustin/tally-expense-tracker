"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { isExpense, type Expense, type ExpenseInput } from "@/lib/types";
import { generateSample } from "@/lib/sample";
import { uid } from "@/lib/utils";
import ExpenseModal from "./ExpenseModal";
import Toasts, { type ToastItem } from "./Toasts";

const STORAGE_KEY = "tally:expenses:v1";

interface ExpensesContextValue {
  expenses: Expense[];
  status: "loading" | "ready";
  loadError: string | null;
  dismissLoadError: () => void;
  openForm: (expense?: Expense) => void;
  removeExpense: (id: string) => void;
  loadSample: () => void;
  clearAll: () => void;
  notify: (message: string, tone?: ToastItem["tone"]) => void;
}

const Ctx = createContext<ExpensesContextValue | null>(null);

export function useExpenses(): ExpensesContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useExpenses must be used inside <ExpensesProvider>");
  return ctx;
}

export function ExpensesProvider({ children }: { children: ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState<{ editing: Expense | null } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toastId = useRef(1);
  const expensesRef = useRef(expenses);
  expensesRef.current = expenses;

  /* ----- toasts ----- */
  const dismissToast = useCallback(
    (id: number) => setToasts((t) => t.filter((x) => x.id !== id)),
    []
  );
  const pushToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = toastId.current++;
      setToasts((t) => [...t.slice(-2), { ...toast, id }]);
      setTimeout(() => dismissToast(id), toast.action ? 7000 : 3500);
    },
    [dismissToast]
  );
  const notify = useCallback(
    (message: string, tone: ToastItem["tone"] = "success") => pushToast({ message, tone }),
    [pushToast]
  );

  /* ----- load from localStorage once on the client ----- */
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error("Unexpected data shape");
        setExpenses(parsed.filter(isExpense));
      }
    } catch {
      setLoadError(
        "Your saved expenses couldn't be read, so Tally started empty. A backup of the unreadable data was kept in this browser."
      );
      try {
        if (raw) localStorage.setItem(`${STORAGE_KEY}:backup`, raw);
      } catch {
        /* ignore */
      }
    }
    setStatus("ready");
  }, []);

  /* ----- save on every change (after the first load) ----- */
  useEffect(() => {
    if (status !== "ready") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch {
      notify("Couldn't save to this browser. Storage may be full or blocked.", "error");
    }
  }, [expenses, status, notify]);

  /* ----- keep multiple tabs in sync ----- */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed: unknown = JSON.parse(e.newValue);
        if (Array.isArray(parsed)) setExpenses(parsed.filter(isExpense));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  /* ----- actions ----- */
  const openForm = useCallback(
    (expense?: Expense) => setForm({ editing: expense ?? null }),
    []
  );
  const closeForm = useCallback(() => setForm(null), []);

  const handleSubmit = (input: ExpenseInput) => {
    const editing = form?.editing;
    if (editing) {
      setExpenses((p) => p.map((e) => (e.id === editing.id ? { ...input, id: editing.id } : e)));
      notify("Expense updated");
    } else {
      setExpenses((p) => [{ ...input, id: uid() }, ...p]);
      notify("Expense added");
    }
    closeForm();
  };

  const removeExpense = useCallback(
    (id: string) => {
      const target = expensesRef.current.find((e) => e.id === id);
      if (!target) return;
      setExpenses((p) => p.filter((e) => e.id !== id));
      pushToast({
        message: "Expense deleted",
        tone: "info",
        action: {
          label: "Undo",
          run: () => setExpenses((p) => (p.some((e) => e.id === id) ? p : [target, ...p])),
        },
      });
    },
    [pushToast]
  );

  const loadSample = useCallback(() => {
    setExpenses((p) => [...generateSample(), ...p]);
    notify("Added sample expenses");
  }, [notify]);

  const clearAll = useCallback(() => {
    setExpenses([]);
    notify("All expenses deleted", "info");
  }, [notify]);

  const value = useMemo<ExpensesContextValue>(
    () => ({
      expenses,
      status,
      loadError,
      dismissLoadError: () => setLoadError(null),
      openForm,
      removeExpense,
      loadSample,
      clearAll,
      notify,
    }),
    [expenses, status, loadError, openForm, removeExpense, loadSample, clearAll, notify]
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      {form && (
        <ExpenseModal
          key={form.editing?.id ?? "new"}
          editing={form.editing}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      )}
      <Toasts toasts={toasts} onDismiss={dismissToast} />
    </Ctx.Provider>
  );
}
