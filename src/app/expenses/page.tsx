"use client";

import { useEffect, useMemo, useState } from "react";
import { useExpenses } from "@/components/ExpensesContext";
import EmptyState from "@/components/EmptyState";
import ExpenseRow from "@/components/ExpenseRow";
import ExportDialog from "@/components/ExportDialog";
import ShareDialog from "@/components/ShareDialog";
import { DownloadIcon, SearchIcon } from "@/components/icons";
import Skeleton from "@/components/Skeleton";
import { sum } from "@/lib/analytics";
import { CATEGORIES, type Category } from "@/lib/types";
import { SORTERS, formatCurrency, type SortKey } from "@/lib/utils";

const PAGE_SIZE = 50;

export default function ExpensesPage() {
  const { expenses, status, openForm, removeExpense, loadSample, clearAll, busy } = useExpenses();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "All">("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [exportOpen, setExportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => setVisible(PAGE_SIZE), [query, category, from, to, sort]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return expenses
      .filter(
        (e) =>
          (category === "All" || e.category === category) &&
          (!from || e.date >= from) &&
          (!to || e.date <= to) &&
          (!q ||
            e.description.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q) ||
            formatCurrency(e.cents).includes(q))
      )
      .sort(SORTERS[sort]);
  }, [expenses, query, category, from, to, sort]);

  const filtersActive = query !== "" || category !== "All" || from !== "" || to !== "";
  const rangeInvalid = from !== "" && to !== "" && from > to;

  const clearFilters = () => {
    setQuery("");
    setCategory("All");
    setFrom("");
    setTo("");
  };

  if (status === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading expenses">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="mt-6 h-32" />
        <Skeleton className="mt-6 h-96" />
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <EmptyState
        title="No expenses yet"
        body="Add an expense to start tracking, or load sample data to try filtering and exporting."
      >
        <button className="btn btn-primary" onClick={() => openForm()}>Add expense</button>
        <button className="btn btn-ghost" onClick={loadSample} disabled={busy}>
          {busy ? "Loading sample data..." : "Load sample data"}
        </button>
      </EmptyState>
    );
  }

  const shown = filtered.slice(0, visible);

  return (
    <div>
      <h1 className="font-display text-3xl font-bold tracking-tight">Expenses</h1>

      {/* Filters */}
      <section aria-label="Filters" className="card mt-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="search" className="label">Search</label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="search"
              type="search"
              placeholder="Description, category, or amount"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input pl-9"
            />
          </div>
        </div>
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category | "All")}
            className="input"
          >
            <option value="All">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="from" className="label">From</label>
          <input
            id="from"
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="to" className="label">To</label>
          <input
            id="to"
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            className="input"
          />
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
          <p role="alert" className="text-sm text-danger sm:col-span-2 lg:col-span-6">
            The start date is after the end date. Change one of them to see results.
          </p>
        )}
      </section>

      {/* Results bar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {filtered.length} of {expenses.length} expenses, totaling{" "}
          <span className="font-semibold tabular-nums text-ink">{formatCurrency(sum(filtered))}</span>
        </p>
        <div className="flex gap-2">
          {filtersActive && (
            <button className="btn btn-ghost" onClick={clearFilters}>Clear filters</button>
          )}
          <button className="btn btn-ghost" onClick={() => setExportOpen(true)}>
            <DownloadIcon className="h-4 w-4" />
            Export
          </button>
          <button className="btn btn-primary" onClick={() => setShareOpen(true)}>Share</button>
        </div>
      </div>

      {/* List */}
      <section className="card mt-4 px-4 sm:px-6">
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-medium">No expenses match these filters</p>
            <p className="mt-1 text-sm text-muted">Try a different search, category, or date range.</p>
            {filtersActive && (
              <button className="btn btn-ghost mt-4" onClick={clearFilters}>Clear filters</button>
            )}
          </div>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {shown.map((e) => (
                <ExpenseRow key={e.id} expense={e} onEdit={openForm} onDelete={removeExpense} />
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
            if (window.confirm("Delete all expenses from your account? This can't be undone.")) void clearAll();
          }}
        >
          {busy ? "Deleting..." : "Delete all expenses"}
        </button>
      </div>

      {exportOpen && <ExportDialog expenses={expenses} onClose={() => setExportOpen(false)} />}
      {shareOpen && <ShareDialog expenses={expenses} onClose={() => setShareOpen(false)} />}
    </div>
  );
}
