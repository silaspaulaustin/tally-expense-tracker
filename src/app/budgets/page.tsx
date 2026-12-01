"use client";

import { useMemo, useState } from "react";
import { useBudgets } from "@/components/BudgetsContext";
import { useExpenses } from "@/components/ExpensesContext";
import BudgetEditor from "@/components/BudgetEditor";
import BudgetLineItem from "@/components/BudgetLineItem";
import BudgetProgress from "@/components/BudgetProgress";
import Skeleton from "@/components/Skeleton";
import { budgetLines, hasBudgets } from "@/lib/budgets";
import type { Category } from "@/lib/types";
import { addMonths, formatCurrency, monthKey, monthLabel, todayISO } from "@/lib/utils";

export default function BudgetsPage() {
  const { expenses, status: expensesStatus } = useExpenses();
  const { budgets, status, save, remove, copy } = useBudgets();
  const currentMonth = monthKey(todayISO());
  const [month, setMonth] = useState(currentMonth);
  const [copying, setCopying] = useState(false);
  const [editingOverall, setEditingOverall] = useState(false);

  const lines = useMemo(() => budgetLines(expenses, budgets, month), [expenses, budgets, month]);
  const previous = addMonths(month, -1);
  const canCopy = hasBudgets(budgets, previous);

  const saveFor = (category: Category | null) => (cents: number) => save({ month, category, cents });

  if (status === "loading" || expensesStatus === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading budgets">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="mt-6 h-40" />
        <Skeleton className="mt-6 h-96" />
      </div>
    );
  }

  const overall = lines.overall;
  const categoryBudgetTotal = lines.categories.reduce((s, l) => s + (l.budget ? l.budget.cents : 0), 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight">Budgets</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn btn-ghost px-3"
            aria-label="Previous month"
            onClick={() => setMonth((m) => addMonths(m, -1))}
          >
            &larr;
          </button>
          <p className="min-w-[9rem] text-center font-medium" aria-live="polite">{monthLabel(month, true)}</p>
          <button
            type="button"
            className="btn btn-ghost px-3"
            aria-label="Next month"
            onClick={() => setMonth((m) => addMonths(m, 1))}
          >
            &rarr;
          </button>
          {month !== currentMonth && (
            <button type="button" className="btn btn-ghost" onClick={() => setMonth(currentMonth)}>
              This month
            </button>
          )}
        </div>
      </div>

      {/* Overall */}
      <section className="card mt-6 p-6 sm:p-8" aria-labelledby="overall-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="overall-heading" className="text-sm font-medium text-muted">
              Monthly budget for {monthLabel(month, true)}
            </h2>
            <p className="mt-2 font-display text-5xl font-bold tracking-tight tabular-nums">
              {overall.budget ? formatCurrency(overall.budget.cents) : formatCurrency(overall.spent)}
            </p>
            <p className="mt-1 text-sm text-muted">
              {overall.budget
                ? `${formatCurrency(overall.spent)} spent so far`
                : "spent so far. No overall budget set."}
            </p>
          </div>
          {overall.budget && !editingOverall && (
            <div className="flex gap-3 text-sm">
              <button type="button" onClick={() => setEditingOverall(true)} className="font-semibold text-brand hover:underline">
                Edit
              </button>
              <button type="button" onClick={() => remove(overall.budget!)} className="font-semibold text-danger hover:underline">
                Remove
              </button>
            </div>
          )}
        </div>

        <div className="mt-6">
          {overall.budget && !editingOverall ? (
            <BudgetProgress status={overall.status!} label="Overall monthly budget" />
          ) : (
            <div className="max-w-md">
              <p className="label">{overall.budget ? "Change the monthly limit" : "Set a limit for all spending this month"}</p>
              <BudgetEditor
                key={`${month}-overall`}
                id="budget-overall-amount"
                label="Overall monthly budget"
                initialCents={overall.budget?.cents}
                onCancel={overall.budget ? () => setEditingOverall(false) : undefined}
                onSave={async (cents) => {
                  const error = await saveFor(null)(cents);
                  if (!error) setEditingOverall(false);
                  return error;
                }}
              />
            </div>
          )}
        </div>

        {!hasBudgets(budgets, month) && canCopy && (
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
            <p className="flex-1 text-muted">You had budgets in {monthLabel(previous, true)}.</p>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={copying}
              onClick={async () => {
                setCopying(true);
                await copy(previous, month);
                setCopying(false);
              }}
            >
              {copying ? "Copying..." : `Copy from ${monthLabel(previous, true)}`}
            </button>
          </div>
        )}
      </section>

      {/* Per category */}
      <section className="card mt-6 px-4 sm:px-6" aria-labelledby="category-budgets-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pt-5">
          <h2 id="category-budgets-heading" className="font-display text-lg font-semibold">By category</h2>
          {categoryBudgetTotal > 0 && (
            <p className="text-sm text-muted">
              Category budgets add up to <span className="tabular-nums text-ink">{formatCurrency(categoryBudgetTotal)}</span>
            </p>
          )}
        </div>
        <ul className="divide-y divide-line">
          {lines.categories.map((line) => (
            <BudgetLineItem
              key={`${month}-${line.category}`}
              line={line}
              onSave={saveFor(line.category)}
              onRemove={() => line.budget && remove(line.budget)}
            />
          ))}
        </ul>
      </section>
    </div>
  );
}
