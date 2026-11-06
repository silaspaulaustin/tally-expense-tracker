"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SegmentBar } from "@/components/Charts";
import EmptyState from "@/components/EmptyState";
import ExpenseRow from "@/components/ExpenseRow";
import Skeleton from "@/components/Skeleton";
import { byCategory, sum } from "@/lib/analytics";
import { cloud, type SharedCollection } from "@/lib/cloud";
import { SORTERS, formatCurrency } from "@/lib/utils";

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

export default function SharedPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [email, setEmail] = useState("");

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
            {" "}You have {access === "editor" ? "edit" : "view"} access.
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

      <section className="card mt-6 px-4 sm:px-6" aria-label="Expenses">
        {sorted.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted">This collection has no expenses.</p>
        ) : (
          <ul className="divide-y divide-line">
            {sorted.map((e) => (
              <ExpenseRow key={e.id} expense={e} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}