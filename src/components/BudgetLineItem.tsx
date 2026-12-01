"use client";

import { useState } from "react";
import type { BudgetLine } from "@/lib/budgets";
import { CATEGORY_COLORS } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import BudgetEditor from "./BudgetEditor";
import BudgetProgress from "./BudgetProgress";

/** One category's budget: spending, progress, and set / edit / remove controls. */
export default function BudgetLineItem({
  line,
  onSave,
  onRemove,
}: {
  line: BudgetLine;
  onSave: (cents: number) => Promise<string | null>;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const name = line.category ?? "All spending";
  const color = line.category ? CATEGORY_COLORS[line.category] : "#0F5E50";
  const slug = (line.category ?? "overall").toLowerCase();

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-medium">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
          {name}
        </p>
        <div className="flex items-center gap-3 text-sm">
          {!line.budget && (
            <span className="tabular-nums text-muted">Spent {formatCurrency(line.spent)}</span>
          )}
          {!editing && (
            <>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="font-semibold text-brand hover:underline"
              >
                {line.budget ? "Edit" : "Set budget"}
              </button>
              {line.budget && (
                <button
                  type="button"
                  onClick={onRemove}
                  className="font-semibold text-danger hover:underline"
                >
                  Remove
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {editing ? (
        <div className="mt-3">
          <BudgetEditor
            id={`budget-${slug}`}
            label={`Monthly budget for ${name}`}
            initialCents={line.budget?.cents}
            onCancel={() => setEditing(false)}
            onSave={async (cents) => {
              const error = await onSave(cents);
              if (!error) setEditing(false);
              return error;
            }}
          />
        </div>
      ) : (
        line.status && (
          <div className="mt-3">
            <BudgetProgress status={line.status} label={`${name} budget`} />
          </div>
        )
      )}
    </li>
  );
}
