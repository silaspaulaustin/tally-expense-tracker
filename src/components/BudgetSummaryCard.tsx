"use client";

import Link from "next/link";
import { useMemo } from "react";
import { budgetLines } from "@/lib/budgets";
import { CATEGORY_COLORS, type Expense } from "@/lib/types";
import { monthLabel } from "@/lib/utils";
import { useBudgets } from "./BudgetsContext";
import BudgetProgress from "./BudgetProgress";

/** This month's budgets at a glance, for the dashboard. */
export default function BudgetSummaryCard({ expenses, month }: { expenses: Expense[]; month: string }) {
  const { budgets, status } = useBudgets();
  const lines = useMemo(() => budgetLines(expenses, budgets, month), [expenses, budgets, month]);
  const categoryLines = lines.categories.filter((l) => l.status);
  const hasAny = lines.overall.status || categoryLines.length > 0;

  return (
    <section className="card p-6 lg:col-span-3" aria-labelledby="budget-heading">
      <div className="flex items-center justify-between gap-3">
        <h2 id="budget-heading" className="font-display text-lg font-semibold">
          Budget for {monthLabel(month, true)}
        </h2>
        <Link href="/budgets" className="text-sm font-semibold text-brand hover:underline">
          {hasAny ? "Manage budgets" : "Set a budget"}
        </Link>
      </div>

      {status === "loading" ? (
        <p className="mt-4 text-sm text-muted">Loading budgets...</p>
      ) : !hasAny ? (
        <p className="mt-4 text-sm text-muted">
          No budget set for this month. Set a monthly limit to see how much you have left.
        </p>
      ) : (
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          {lines.overall.status && (
            <div className="md:col-span-2">
              <p className="mb-2 text-sm font-medium">All spending</p>
              <BudgetProgress status={lines.overall.status} label="Overall monthly budget" />
            </div>
          )}
          {categoryLines.map((l) => (
            <div key={l.category}>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_COLORS[l.category!] }} />
                {l.category}
              </p>
              <BudgetProgress status={l.status!} label={`${l.category} budget`} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
