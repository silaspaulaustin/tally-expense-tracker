"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useExpenses } from "@/components/ExpensesContext";
import { CategoryBars, MonthlyTrend, SegmentBar } from "@/components/Charts";
import EmptyState from "@/components/EmptyState";
import ExpenseRow from "@/components/ExpenseRow";
import Skeleton from "@/components/Skeleton";
import { DownloadIcon } from "@/components/icons";
import { buildExport, downloadFile } from "@/lib/export";
import { byCategory, inPeriod, monthlyTotals, sum, type Period } from "@/lib/analytics";
import { SORTERS, addMonths, formatCurrency, monthKey, monthLabel, todayISO } from "@/lib/utils";

const PERIODS: { value: Period; label: string }[] = [
  { value: "month", label: "This month" },
  { value: "3months", label: "Last 3 months" },
  { value: "all", label: "All time" },
];

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading expenses">
      <Skeleton className="h-9 w-40" />
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-64 lg:col-span-2" />
        <Skeleton className="h-64" />
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { expenses, status, openForm, loadSample, notify } = useExpenses();
  const [period, setPeriod] = useState<Period>("month");

  const data = useMemo(() => {
    const nowKey = monthKey(todayISO());
    const thisMonth = expenses.filter((e) => monthKey(e.date) === nowKey);
    const lastMonth = expenses.filter((e) => monthKey(e.date) === addMonths(nowKey, -1));
    return {
      nowKey,
      monthTotal: sum(thisMonth),
      lastTotal: sum(lastMonth),
      monthCount: thisMonth.length,
      monthCats: byCategory(thisMonth),
      total: sum(expenses),
      trend: monthlyTotals(expenses, nowKey, 6),
      recent: [...expenses].sort(SORTERS.newest).slice(0, 5),
    };
  }, [expenses]);

  const periodCats = useMemo(() => byCategory(inPeriod(expenses, period)), [expenses, period]);

  if (status === "loading") return <DashboardSkeleton />;

  if (expenses.length === 0) {
    return (
      <EmptyState
        title="No expenses yet"
        body="Add your first expense to see spending summaries here, or load sample data to explore the app."
      >
        <button className="btn btn-primary" onClick={() => openForm()}>Add expense</button>
        <button className="btn btn-ghost" onClick={loadSample}>Load sample data</button>
      </EmptyState>
    );
  }

  const { monthTotal, lastTotal } = data;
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

  const periodTotal = sum(inPeriod(expenses, period));
    const exportData = () => {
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

        {/* All time */}
        <section className="card flex flex-col justify-between p-6" aria-labelledby="total-heading">
          <div>
            <h2 id="total-heading" className="text-sm font-medium text-muted">Total spending</h2>
            <p className="mt-2 font-display text-4xl font-bold tracking-tight tabular-nums">
              {formatCurrency(data.total)}
            </p>
          </div>
          <p className="mt-6 text-sm text-muted">
            {expenses.length} expense{expenses.length === 1 ? "" : "s"}, averaging{" "}
            <span className="tabular-nums text-ink">{formatCurrency(Math.round(data.total / expenses.length))}</span>{" "}
            each. {data.monthCount} this month.
          </p>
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

        {/* Recent */}
        <section className="card p-6 lg:col-span-3" aria-labelledby="recent-heading">
          <div className="flex items-center justify-between">
            <h2 id="recent-heading" className="font-display text-lg font-semibold">Recent expenses</h2>
            <Link href="/expenses" className="text-sm font-semibold text-brand hover:underline">
              View all expenses
            </Link>
          </div>
          <ul className="mt-2 divide-y divide-line">
            {data.recent.map((e) => (
              <ExpenseRow key={e.id} expense={e} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
