"use client";

import { useEffect, useState } from "react";
import { markLegacyHandled, readLegacyExpenses, type LegacyData } from "@/lib/legacy-storage";
import { useExpenses } from "./ExpensesContext";

/** Offers, once per browser, to move expenses saved before sign-up into the user's account. */
export default function LegacyImportBanner() {
  const { importExpenses, status } = useExpenses();
  const [data, setData] = useState<LegacyData | null>(null);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    const found = readLegacyExpenses();
    if (found.importable.length > 0) setData(found);
  }, []);

  if (!data || status === "loading") return null;
  const count = data.importable.length;

  const dismiss = () => {
    markLegacyHandled();
    setData(null);
  };

  const runImport = async () => {
    setImporting(true);
    const ok = await importExpenses(data.importable);
    setImporting(false);
    if (ok) dismiss();
  };

  return (
    <div className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-brand/30 bg-brand-soft p-4 text-sm">
      <p className="min-w-0 flex-1">
        We found <strong>{count} expense{count === 1 ? "" : "s"}</strong> saved in this browser from before you
        had an account.
        {data.skipped > 0 && ` ${data.skipped} couldn't be read and will be left out.`} Import them into your
        account?
      </p>
      <div className="flex gap-2">
        <button className="btn btn-ghost" onClick={dismiss} disabled={importing}>
          No thanks
        </button>
        <button className="btn btn-primary" onClick={runImport} disabled={importing}>
          {importing ? "Importing..." : `Import ${count}`}
        </button>
      </div>
    </div>
  );
}
