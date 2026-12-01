"use client";

import type { ReactNode } from "react";
import { BudgetsProvider } from "./BudgetsContext";
import { ExpensesProvider } from "./ExpensesContext";
import { IncomeProvider } from "./IncomeContext";
import LegacyImportBanner from "./LegacyImportBanner";
import LoadErrors from "./LoadErrors";
import Nav from "./Nav";

/** Chrome and data providers for signed-in users. */
export default function AppShell({ email, children }: { email: string; children: ReactNode }) {
  return (
    <ExpensesProvider>
      <IncomeProvider>
        <BudgetsProvider>
          <Nav email={email} />
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            <LoadErrors />
            <LegacyImportBanner />
            {children}
          </main>
        </BudgetsProvider>
      </IncomeProvider>
    </ExpensesProvider>
  );
}
