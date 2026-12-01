import type { BudgetState, BudgetStatus } from "@/lib/budgets";
import { formatCurrency } from "@/lib/utils";

const BAR: Record<BudgetState, string> = {
  under: "bg-brand",
  near: "bg-amber-500",
  over: "bg-danger",
};

const TEXT: Record<BudgetState, string> = {
  under: "text-muted",
  near: "text-amber-700",
  over: "text-danger",
};

/** Progress bar of spending against a budget, with "left" / "over" text. */
export default function BudgetProgress({ status, label }: { status: BudgetStatus; label: string }) {
  const width = Math.min(100, status.pct);
  const pct = Math.round(status.pct);
  return (
    <div>
      <div
        className="h-2 overflow-hidden rounded-full bg-canvas"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, pct)}
        aria-valuetext={`${pct}% of budget used`}
      >
        <div className={`h-full rounded-full ${BAR[status.state]}`} style={{ width: `${width}%` }} />
      </div>
      <p className={`mt-1.5 flex justify-between gap-3 text-xs tabular-nums ${TEXT[status.state]}`}>
        <span>
          {formatCurrency(status.spent)} of {formatCurrency(status.budget)} ({pct}%)
        </span>
        <span className="font-semibold">
          {status.state === "over"
            ? `${formatCurrency(-status.remaining)} over`
            : `${formatCurrency(status.remaining)} left`}
        </span>
      </p>
    </div>
  );
}
