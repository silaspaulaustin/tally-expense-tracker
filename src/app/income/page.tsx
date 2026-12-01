"use client";

import { useEffect, useMemo, useState } from "react";
import { useIncome } from "@/components/IncomeContext";
import EmptyState from "@/components/EmptyState";
import IncomeRow from "@/components/IncomeRow";
import { PlusIcon, SearchIcon } from "@/components/icons";
import Skeleton from "@/components/Skeleton";
import { inMonth, sum } from "@/lib/analytics";
import { SORTERS, formatCurrency, monthKey, monthLabel, todayISO, type SortKey } from "@/lib/utils";

const PAGE_SIZE = 50;

export default function IncomePage() {
  const { income, status, openForm, removeIncome, loadSample, clearAll, busy } = useIncome();

  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [visible, setVisible] = useState(PAGE_SIZE);

  useEffect(() => setVisible(PAGE_SIZE), [query, from, to, sort]);

  const nowKey = monthKey(todayISO());
  const thisMonth = useMemo(() => sum(inMonth(income, nowKey)), [income, nowKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return income
      .filter(
        (i) =>
          (!from || i.date >= from) &&
          (!to || i.date <= to) &&
          (!q || i.source.toLowerCase().includes(q) || formatCurrency(i.cents).includes(q))
      )
      .sort(SORTERS[sort]);
  }, [income, query, from, to, sort]);

  const filtersActive = query !== "" || from !== "" || to !== "";
  const rangeInvalid = from !== "" && to !== "" && from > to;
  const clearFilters = () => {
    setQuery("");
    setFrom("");
    setTo("");
  };

  if (status === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading income">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="mt-6 h-32" />
        <Skeleton className="mt-6 h-96" />
      </div>
    );
  }

  if (income.length === 0) {
    return (
      <EmptyState
        title="No income yet"
        body="Record your salary and other money coming in to see your remaining balance on the overview."
      >
        <button className="btn btn-primary" onClick={() => openForm()}>Add income</button>
        <button className="btn btn-ghost" onClick={loadSample} disabled={busy}>
          {busy ? "Loading sample income..." : "Load sample income"}
        </button>
      </EmptyState>
    );
  }

  const shown = filtered.slice(0, visible);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold tracking-tight">Income</h1>
        <button className="btn btn-primary" onClick={() => openForm()}>
          <PlusIcon className="h-4 w-4" />
          Add income
        </button>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section className="card p-6" aria-labelledby="income-total">
          <h2 id="income-total" className="text-sm font-medium text-muted">Total income</h2>
          <p className="mt-2 font-display text-4xl font-bold tracking-tight tabular-nums text-brand">
            {formatCurrency(sum(income))}
          </p>
          <p className="mt-2 text-sm text-muted">
            {income.length} record{income.length === 1 ? "" : "s"}
          </p>
        </section>
        <section className="card p-6" aria-labelledby="income-month">
          <h2 id="income-month" className="text-sm font-medium text-muted">
            Received in {monthLabel(nowKey, true)}
          </h2>
          <p className="mt-2 font-display text-4xl font-bold tracking-tight tabular-nums">
            {formatCurrency(thisMonth)}
          </p>
        </section>
      </div>

      {/* Filters */}
      <section aria-label="Filters" className="card mt-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label htmlFor="search" className="label">Search</label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="search"
              type="search"
              placeholder="Source or amount"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input pl-9"
            />
          </div>
        </div>
        <div>
          <label htmlFor="from" className="label">From</label>
          <input id="from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor="to" className="label">To</label>
          <input id="to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="input" />
        </div>
        <div>
          <label htmlFor="sort" className="label">Sort by</label>
          <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className="input">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="highest">Highest amount</option>
            <option value="lowest">Lowest amount</option>
          </select>
        </div>
        {rangeInvalid && (
          <p role="alert" className="text-sm text-danger sm:col-span-2 lg:col-span-5">
            The start date is after the end date. Change one of them to see results.
          </p>
        )}
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {filtered.length} of {income.length} records, totaling{" "}
          <span className="font-semibold tabular-nums text-ink">{formatCurrency(sum(filtered))}</span>
        </p>
        {filtersActive && (
          <button className="btn btn-ghost" onClick={clearFilters}>Clear filters</button>
        )}
      </div>

      <section className="card mt-4 px-4 sm:px-6">
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-medium">No income matches these filters</p>
            <p className="mt-1 text-sm text-muted">Try a different search or date range.</p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {shown.map((i) => (
                <IncomeRow key={i.id} income={i} onEdit={openForm} onDelete={removeIncome} />
              ))}
            </ul>
            {filtered.length > shown.length && (
              <div className="border-t border-line py-4 text-center">
                <button className="btn btn-ghost" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                  Show more ({filtered.length - shown.length} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <div className="mt-8 text-center">
        <button
          className="text-sm text-muted underline underline-offset-2 hover:text-danger disabled:opacity-50"
          disabled={busy}
          onClick={() => {
            if (window.confirm("Delete all income records from your account? This can't be undone.")) void clearAll();
          }}
        >
          {busy ? "Deleting..." : "Delete all income"}
        </button>
      </div>
    </div>
  );
}
