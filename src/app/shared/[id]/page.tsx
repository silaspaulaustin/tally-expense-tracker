"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { SegmentBar } from "@/components/Charts";
import EmptyState from "@/components/EmptyState";
import ExpenseRow from "@/components/ExpenseRow";
import Skeleton from "@/components/Skeleton";
import { byCategory, sum } from "@/lib/analytics";
import { cloud, CloudError, type SharedCollection } from "@/lib/cloud";
import { CATEGORIES, type Category, type Expense } from "@/lib/types";
import {
  SORTERS,
  formatCurrency,
  parseAmountToCents,
  todayISO,
  uid,
  validateDraft,
  type DraftErrors,
} from "@/lib/utils";

type Load =
  | { state: "loading" }
  | { state: "missing" }
  | { state: "error"; message: string }
  | { state: "ready"; share: SharedCollection };

type Access = "editor" | "viewer" | "none";

function accessFor(share: SharedCollection, email: string): Access {
  const clean = email.trim().toLowerCase();
  const invited = clean ? share.collaborators.find((c) => c.email === clean) : undefined;
  if (invited) return invited.role;
  return share.linkAccess === "view" ? "viewer" : "none";
}

const blankForm = () => ({
  amount: "",
  date: todayISO(),
  category: "Food" as Category,
  description: "",
});

export default function SharedPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [email, setEmail] = useState("");

  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<DraftErrors>({});
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const refresh = () =>
      cloud
        .getShare(id)
        .then((share) => {
          if (!cancelled) setLoad(share ? { state: "ready", share } : { state: "missing" });
        })
        .catch((err) => {
          if (!cancelled) {
            setLoad({ state: "error", message: err instanceof Error ? err.message : "Something went wrong." });
          }
        });
    refresh();
    const onStorage = (e: StorageEvent) => {
      if (e.key === "tally:cloud:v1") refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
    };
  }, [id]);

  const share = load.state === "ready" ? load.share : null;
  const sorted = useMemo(() => (share ? [...share.expenses].sort(SORTERS.newest) : []), [share]);

  /** Reads the latest copy first, so a change made in another tab isn't overwritten. */
  async function applyChange(change: (current: Expense[]) => Expense[]): Promise<boolean> {
    setSaving(true);
    setActionError(null);
    try {
      const latest = await cloud.getShare(id);
      if (!latest) throw new CloudError("This shared collection no longer exists.");
      const updated = await cloud.updateExpenses(id, change(latest.expenses));
      setLoad({ state: "ready", share: updated });
      return true;
    } catch (err) {
      setActionError(err instanceof CloudError ? err.message : "Couldn't save the change. Try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setEditingId(null);
    setForm(blankForm());
    setFormErrors({});
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errors = validateDraft(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;
    const item: Expense = {
      id: editingId ?? uid(),
      date: form.date,
      cents: parseAmountToCents(form.amount)!,
      category: form.category,
      description: form.description.trim(),
    };
    const ok = await applyChange((cur) =>
      editingId ? cur.map((x) => (x.id === editingId ? item : x)) : [item, ...cur]
    );
    if (ok) resetForm();
  }

  function startEdit(expense: Expense) {
    setEditingId(expense.id);
    setForm({
      amount: (expense.cents / 100).toFixed(2),
      date: expense.date,
      category: expense.category,
      description: expense.description,
    });
    setFormErrors({});
    setActionError(null);
  }

  async function remove(expenseId: string) {
    if (!window.confirm("Delete this expense from the shared collection?")) return;
    const ok = await applyChange((cur) => cur.filter((x) => x.id !== expenseId));
    if (ok && editingId === expenseId) resetForm();
  }

  if (load.state === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading shared expenses">
        <Skeleton className="h-9 w-60" />
        <Skeleton className="mt-6 h-48" />
      </div>
    );
  }

  if (load.state === "missing") {
    return (
      <EmptyState
        title="This link doesn't work"
        body="The shared collection was removed, or this link was shared from a different browser. In this demo, shared data lives in the browser that created it."
      >
        <Link href="/" className="btn btn-primary">Back to Tally</Link>
      </EmptyState>
    );
  }

  if (load.state === "error") {
    return (
      <EmptyState title="Couldn't open this share" body={load.message}>
        <Link href="/" className="btn btn-primary">Back to Tally</Link>
      </EmptyState>
    );
  }

  const data = load.share;
  const access = accessFor(data, email);
  const canEdit = access === "editor";
  const total = sum(data.expenses);

  const emailBox = (
    <div className="max-w-sm">
      <label htmlFor="viewer-email" className="label">Your email (if you were invited)</label>
      <input
        id="viewer-email"
        type="email"
        placeholder="name@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="input"
      />
    </div>
  );

  if (access === "none") {
    return (
      <div className="card mx-auto max-w-lg p-8">
        <h1 className="font-display text-2xl font-bold">Link sharing is off</h1>
        <p className="mt-2 text-sm text-muted">
          The owner only shares this with invited people. Enter the email address you were invited with.
        </p>
        <div className="mt-5">{emailBox}</div>
        {email.trim() !== "" && (
          <p role="alert" className="mt-3 text-sm text-danger">That email hasn&apos;t been invited.</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">{data.name}</h1>
          <p className="mt-1 text-sm text-muted">
            Shared copy, updated {new Date(data.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.
            {" "}You have {canEdit ? "edit" : "view"} access.
          </p>
        </div>
        {emailBox}
      </div>

      <section className="card mt-6 p-6 sm:p-8" aria-labelledby="shared-total">
        <h2 id="shared-total" className="text-sm font-medium text-muted">Total in this collection</h2>
        <p className="mt-2 font-display text-5xl font-bold tracking-tight tabular-nums">
          {formatCurrency(total)}
        </p>
        <div className="mt-6">
          <SegmentBar items={byCategory(data.expenses)} total={total} />
        </div>
      </section>

      {canEdit && (
        <section className="card mt-6 p-6" aria-labelledby="edit-heading">
          <h2 id="edit-heading" className="font-display text-lg font-semibold">
            {editingId ? "Edit expense" : "Add an expense"}
          </h2>
          <form onSubmit={submit} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="s-amount" className="label">Amount</label>
              <input
                id="s-amount"
                inputMode="decimal"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="input tabular-nums"
                aria-invalid={!!formErrors.amount}
              />
              {formErrors.amount && <p className="mt-1 text-sm text-danger">{formErrors.amount}</p>}
            </div>
            <div>
              <label htmlFor="s-date" className="label">Date</label>
              <input
                id="s-date"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="input"
                aria-invalid={!!formErrors.date}
              />
              {formErrors.date && <p className="mt-1 text-sm text-danger">{formErrors.date}</p>}
            </div>
            <div>
              <label htmlFor="s-category" className="label">Category</label>
              <select
                id="s-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
                className="input"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="s-description" className="label">Description</label>
              <input
                id="s-description"
                placeholder="What was it for?"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="input"
                aria-invalid={!!formErrors.description}
              />
              {formErrors.description && <p className="mt-1 text-sm text-danger">{formErrors.description}</p>}
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <button type="submit" disabled={saving} className="btn btn-primary">
                {saving ? "Saving..." : editingId ? "Save changes" : "Add expense"}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="btn btn-ghost">Cancel</button>
              )}
            </div>
            {actionError && (
              <p role="alert" className="text-sm text-danger sm:col-span-2">{actionError}</p>
            )}
          </form>
        </section>
      )}

      <section className="card mt-6 px-4 sm:px-6" aria-label="Expenses">
        {sorted.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted">This collection has no expenses.</p>
        ) : (
          <ul className="divide-y divide-line">
            {sorted.map((e) => (
              <ExpenseRow
                key={e.id}
                expense={e}
                onEdit={canEdit ? startEdit : undefined}
                onDelete={canEdit ? remove : undefined}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}