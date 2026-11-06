"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useExpenses } from "./ExpensesContext";
import { XIcon } from "./icons";
import { cloud, CloudError, type Role, type SharedCollection } from "@/lib/cloud";
import type { Expense } from "@/lib/types";

const messageFor = (e: unknown) =>
  e instanceof CloudError ? e.message : "Something went wrong. Try again.";

type Run = (action: () => Promise<unknown>, success?: string) => void;

function ShareCard({
  share,
  expenses,
  busy,
  run,
}: {
  share: SharedCollection;
  expenses: Expense[];
  busy: boolean;
  run: Run;
}) {
  const { notify } = useExpenses();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("viewer");
  const link = `${window.location.origin}/shared/${share.id}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      notify("Link copied");
    } catch {
      notify("Couldn't copy. Select the link and copy it by hand.", "error");
    }
  }

  function addCollaborator(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await cloud.addCollaborator(share.id, email, role);
      setEmail("");
    }, "Collaborator added");
  }

  return (
    <section className="rounded-xl border border-line p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-lg font-semibold">{share.name}</h3>
        <p className="text-xs text-muted">
          {share.expenses.length} expense{share.expenses.length === 1 ? "" : "s"}
        </p>
      </div>

      <div className="mt-3 flex gap-2">
        <input readOnly value={link} aria-label="Share link" className="input text-xs" onFocus={(e) => e.target.select()} />
        <button type="button" onClick={copy} className="btn btn-ghost">Copy</button>
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4 accent-brand"
          checked={share.linkAccess === "view"}
          disabled={busy}
          onChange={(e) =>
            run(() => cloud.setLinkAccess(share.id, e.target.checked ? "view" : "off"))
          }
        />
        Anyone with the link can view
      </label>

      <div className="mt-4">
        <p className="label">Collaborators</p>
        {share.collaborators.length === 0 ? (
          <p className="text-sm text-muted">Nobody has been invited yet.</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {share.collaborators.map((c) => (
              <li key={c.email} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 flex-1 truncate">{c.email}</span>
                <span className="text-muted">{c.role === "editor" ? "Can edit" : "Can view"}</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => cloud.removeCollaborator(share.id, c.email), "Collaborator removed")}
                  className="font-semibold text-danger hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={addCollaborator} className="mt-3 flex flex-wrap gap-2">
          <input
            type="email"
            placeholder="name@example.com"
            aria-label="Collaborator email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input min-w-0 flex-1"
          />
          <select
            aria-label="Permission"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            className="input w-auto"
          >
            <option value="viewer">Can view</option>
            <option value="editor">Can edit</option>
          </select>
          <button type="submit" disabled={busy} className="btn btn-ghost">Invite</button>
        </form>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => cloud.updateExpenses(share.id, expenses), "Shared copy updated")}
          className="btn btn-ghost"
        >
          Update from my expenses
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (window.confirm(`Stop sharing "${share.name}"? Its link will stop working.`)) {
              run(() => cloud.deleteShare(share.id), "Sharing stopped");
            }
          }}
          className="btn btn-ghost text-danger"
        >
          Stop sharing
        </button>
      </div>
    </section>
  );
}

export default function ShareDialog({
  expenses,
  onClose,
}: {
  expenses: Expense[];
  onClose: () => void;
}) {
  const { notify } = useExpenses();
  const [shares, setShares] = useState<SharedCollection[] | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setShares(await cloud.listShares());
    } catch (e) {
      setError(messageFor(e));
      setShares([]);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const run: Run = async (action, success) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      await refresh();
      if (success) notify(success);
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  };

  function create(e: FormEvent) {
    e.preventDefault();
    run(async () => {
      await cloud.createShare(name, expenses);
      setName("");
    }, "Share link created");
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-title"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-xl sm:max-w-xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between">
          <h2 id="share-title" className="font-display text-2xl font-bold">Share expenses</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-muted hover:bg-canvas hover:text-ink"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-1 text-sm text-muted">
          A share is a copy of your {expenses.length} expense{expenses.length === 1 ? "" : "s"} as they are right
          now. Use &ldquo;Update from my expenses&rdquo; to refresh it later.
        </p>

        <form onSubmit={create} className="mt-5 flex gap-2">
          <input
            aria-label="Name for the shared collection"
            placeholder="Name, for example Household budget"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input flex-1"
          />
          <button type="submit" disabled={busy || expenses.length === 0} className="btn btn-primary">
            Create link
          </button>
        </form>

        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">{error}</p>
        )}

        <div className="mt-6 space-y-4">
          {shares === null ? (
            <p className="text-sm text-muted">Loading shares...</p>
          ) : shares.length === 0 ? (
            <p className="text-sm text-muted">Nothing is shared yet. Create a link above to start.</p>
          ) : (
            shares.map((s) => (
              <ShareCard key={s.id} share={s} expenses={expenses} busy={busy} run={run} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}