"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import Toasts, { type ToastItem } from "./Toasts";

interface ToastContextValue {
  notify: (message: string, tone?: ToastItem["tone"]) => void;
  pushToast: (toast: Omit<ToastItem, "id">) => void;
}

const Ctx = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-2), { ...toast, id }]);
      setTimeout(() => dismiss(id), toast.action ? 7000 : toast.tone === "error" ? 6000 : 3500);
    },
    [dismiss]
  );

  const notify = useCallback(
    (message: string, tone: ToastItem["tone"] = "success") => pushToast({ message, tone }),
    [pushToast]
  );

  const value = useMemo(() => ({ notify, pushToast }), [notify, pushToast]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Toasts toasts={toasts} onDismiss={dismiss} />
    </Ctx.Provider>
  );
}
