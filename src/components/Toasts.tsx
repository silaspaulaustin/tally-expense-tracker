"use client";

import { XIcon } from "./icons";

export interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
  action?: { label: string; run: () => void };
}

const DOT = { success: "bg-emerald-400", error: "bg-red-400", info: "bg-slate-300" };

export default function Toasts({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-lg"
        >
          <span className={`h-2 w-2 shrink-0 rounded-full ${DOT[t.tone]}`} />
          <span className="flex-1">{t.message}</span>
          {t.action && (
            <button
              className="font-semibold underline underline-offset-2"
              onClick={() => {
                t.action!.run();
                onDismiss(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
          <button
            aria-label="Dismiss notification"
            onClick={() => onDismiss(t.id)}
            className="text-white/70 hover:text-white"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
