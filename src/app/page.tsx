"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useExpenses } from "@/components/ExpensesContext";
import { useIncome } from "@/components/IncomeContext";
import { useToast } from "@/components/ToastProvider";
import BudgetSummaryCard from "@/components/BudgetSummaryCard";
import { CategoryBars, MonthlyTrend, SegmentBar } from "@/components/Charts";
import EmptyState from "@/components/EmptyState";
import ExpenseRow from "@/components/ExpenseRow";
import Skeleton from "@/components/Skeleton";
import { DownloadIcon } from "@/components/icons";
import { buildExport, downloadFile } from "@/lib/export";
import { balanceOf, byCategory, inMonth, inPeriod, monthlyTotals, sum, type Period } from "@/lib/analytics";
import { SORTERS, addMonths, formatCurrency, monthKey, monthLabel, todayISO } from "@/lib/utils";

const PERIODS: { value: Period; label: string }[] = [
  { value: "month", label: "This month" },
  { value: "3months", label: "Last 3 months" },
  { value: "all", label: "All time" },
];

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your dashboard">
      <Skeleton className="h-9 w-40" />
      <div className="mt-6 grid gap-6 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

function StatCard({ id, label, value, tone, note }: { id: string; label: string; value: number; tone?: string; note: ReactNode }) {
  return (
    <section className="card p-6" aria-labelledby={id}>
      <h2 id={id} className="text-sm font-medium text-muted">{label}</h2>
      <p className={`mt-2 font-display text-3xl font-bold tracking-tight tabular-nums ${tone ?? ""}`}>
        {formatCurrency(value)}
      </p>
      <p className="mt-2 text-sm text-muted">{note}</p>
    </section>
  );
}

export default function DashboardPage() {
  const { expenses, status, openForm, loadSample: loadSampleExpenses, busy: expensesBusy } = useExpenses();
  const { income, status: incomeStatus, openForm: openIncomeForm, loadSample: loadSampleIncome, busy: incomeBusy } = useIncome();
  const { notify } = useToast();
  const [period, setPeriod] = useState<Period>("month");

  const data = useMemo(() => {
    const nowKey = monthKey(todayISO());
    const thisMonth = inMonth(expenses, nowKey);
    const lastMonth = inMonth(expenses, addMonths(nowKey, -1));
    const incomeThisMonth = sum(inMonth(income, nowKey));
    return {
      nowKey,
      monthTotal: sum(thisMonth),
      lastTotal: sum(lastMonth),
      monthCount: thisMonth.length,
      monthCats: byCategory(thisMonth),
      incomeThisMonth,
      allTime: balanceOf(income, expenses),
      trend: monthlyTotals(expenses, nowKey, 6),
      recent: [...expenses].sort(SORTERS.newest).slice(0, 5),
    };
  }, [expenses, income]);

  const periodCats = useMemo(() => byCategory(inPeriod(expenses, period)), [expenses, period]);

  if (status === "loading" || incomeStatus === "loading") return <DashboardSkeleton />;

  if (expenses.length === 0 && income.length === 0) {
    const loadingSample = expensesBusy || incomeBusy;
    return (
      <EmptyState
        title="Nothing recorded yet"
        body="Add your first expense or income to see summaries here, or load sample data to explore the app."
      >
        <button className="btn btn-primary" onClick={() => openForm()}>Add expense</button>
        <button className="btn btn-ghost" onClick={() => openIncomeForm()}>Add income</button>
        <button
          className="btn btn-ghost"
          disabled={loadingSample}
          onClick={async () => {
            await loadSampleExpenses();
            await loadSampleIncome();
          }}
        >
          {loadingSample ? "Loading sample data..." : "Load sample data"}
        </button>
      </EmptyState>
    );
  }

  const { monthTotal, lastTotal, incomeThisMonth, allTime } = data;
  let delta: ReactNode = null;
  if (lastTotal > 0) {
    const pct = Math.round((Math.abs(monthTotal - lastTotal) / lastTotal) * 100);
    const more = monthTotal > lastTotal;
    delta = (
      <span className={more ? "text-danger" : "text-brand"}>
        {pct === 0
          ? "Same as last month"
          : `${pct}% ${more ? "more" : "less"} than last month (${formatCurrency(lastTotal)})`}
      </span>
    );
  } else if (monthTotal > 0) {
    delta = <span className="text-muted">Nothing recorded last month to compare</span>;
  }

  const monthLeft = incomeThisMonth - monthTotal;
  const periodTotal = sum(inPeriod(expenses, period));
  const exportData = () => {
    if (expenses.length === 0) {
      notify("There are no expenses to export yet.", "info");
      return;
    }
    try {
      const { content, filename, mime } = buildExport([...expenses].sort(SORTERS.newest), "csv");
      downloadFile(filename, content, mime);
      notify(`Exported ${expenses.length} expense${expenses.length === 1 ? "" : "s"}`);
    } catch {
      notify("Couldn't create the CSV file. Try again.", "error");
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight">Overview</h1>
        <button className="btn btn-ghost" onClick={exportData}>
          <DownloadIcon className="h-4 w-4" />
          Export Data
        </button>
      </div>

      {/* All-time totals */}
      <div className="mt-6 grid gap-6 sm:grid-cols-3">
        <StatCard
          id="income-total"
          label="Total income"
          value={allTime.income}
          tone="text-brand"
          note={<>{income.length} record{income.length === 1 ? "" : "s"}. <Link href="/income" className="font-semibold text-brand hover:underline">View income</Link></>}
        />
        <StatCard
          id="expense-total"
          label="Total expenses"
          value={allTime.expenses}
          note={
            expenses.length > 0
              ? `${expenses.length} expense${expenses.length === 1 ? "" : "s"}, averaging ${formatCurrency(Math.round(allTime.expenses / expenses.length))} each.`
              : "No expenses yet."
          }
        />
        <StatCard
          id="balance-total"
          label="Remaining balance"
          value={allTime.balance}
          tone={allTime.balance < 0 ? "text-danger" : undefined}
          note="Total income minus total expenses."
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* This month */}
        <section className="card p-6 sm:p-8 lg:col-span-2" aria-labelledby="month-heading">
          <h2 id="month-heading" className="text-sm font-medium text-muted">
            Spent in {monthLabel(data.nowKey, true)}
          </h2>
          <p className="mt-2 font-display text-5xl font-bold tracking-tight tabular-nums sm:text-6xl">
            {formatCurrency(monthTotal)}
          </p>
          <p className="mt-2 text-sm">
            {monthTotal === 0 ? <span className="text-muted">No spending recorded this month yet.</span> : delta}
          </p>
          <div className="mt-8">
            <SegmentBar items={data.monthCats} total={monthTotal} />
          </div>
        </section>

        {/* This month's balance */}
        <section className="card flex flex-col justify-between p-6" aria-labelledby="left-heading">
          <div>
            <h2 id="left-heading" className="text-sm font-medium text-muted">Left this month</h2>
            <p className={`mt-2 font-display text-4xl font-bold tracking-tight tabular-nums ${monthLeft < 0 ? "text-danger" : ""}`}>
              {formatCurrency(monthLeft)}
            </p>
          </div>
          <dl className="mt-6 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Income</dt>
              <dd className="tabular-nums text-brand">+{formatCurrency(incomeThisMonth)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Spent ({data.monthCount} expense{data.monthCount === 1 ? "" : "s"})</dt>
              <dd className="tabular-nums">-{formatCurrency(monthTotal)}</dd>
            </div>
          </dl>
        </section>

        {/* Trend */}
        <section className="card p-6 lg:col-span-2" aria-labelledby="trend-heading">
          <h2 id="trend-heading" className="font-display text-lg font-semibold">Last 6 months</h2>
          <div className="mt-6">
            <MonthlyTrend data={data.trend} currentKey={data.nowKey} />
          </div>
        </section>

        {/* Categories */}
        <section className="card p-6" aria-labelledby="cats-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="cats-heading" className="font-display text-lg font-semibold">Top categories</h2>
            <select
              aria-label="Period for top categories"
              value={period}
              onChange={(e) => setPeriod(e.target.value as Period)}
              className="input w-auto py-1.5"
            >
              {PERIODS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </div>
          <div className="mt-5">
            <CategoryBars items={periodCats} total={periodTotal} />
          </div>
        </section>

        {/* Budgets */}
        <BudgetSummaryCard expenses={expenses} month={data.nowKey} />

        {/* Recent */}
        <section className="card p-6 lg:col-span-3" aria-labelledby="recent-heading">
          <div className="flex items-center justify-between">
            <h2 id="recent-heading" className="font-display text-lg font-semibold">Recent expenses</h2>
            <Link href="/expenses" className="text-sm font-semibold text-brand hover:underline">
              View all expenses
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <p className="py-6 text-sm text-muted">No expenses yet. Use &ldquo;Add expense&rdquo; to record one.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {data.recent.map((e) => (
                <ExpenseRow key={e.id} expense={e} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
