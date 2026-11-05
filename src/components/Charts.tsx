import { CATEGORY_COLORS } from "@/lib/types";
import type { CategoryTotal } from "@/lib/analytics";
import { formatCompact, formatCurrency } from "@/lib/utils";

const Dot = ({ color }: { color: string }) => (
  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
);

/** One stacked bar showing how a total splits across categories, with a legend. */
export function SegmentBar({ items, total }: { items: CategoryTotal[]; total: number }) {
  if (total <= 0) {
    return <div aria-hidden className="h-3 rounded-full bg-canvas" />;
  }
  const label = items.map((i) => `${i.category} ${formatCurrency(i.cents)}`).join(", ");
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={label}>
        {items.map((i) => (
          <div
            key={i.category}
            title={`${i.category}: ${formatCurrency(i.cents)}`}
            style={{ width: `${(i.cents / total) * 100}%`, background: CATEGORY_COLORS[i.category] }}
          />
        ))}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {items.map((i) => (
          <li key={i.category} className="flex items-center gap-2">
            <Dot color={CATEGORY_COLORS[i.category]} />
            {i.category}
            <span className="tabular-nums text-muted">{formatCurrency(i.cents)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked list of categories with share-of-total bars. */
export function CategoryBars({ items, total }: { items: CategoryTotal[]; total: number }) {
  if (items.length === 0 || total <= 0) {
    return <p className="py-6 text-sm text-muted">No spending in this period.</p>;
  }
  return (
    <ul className="space-y-4">
      {items.map((i) => {
        const share = (i.cents / total) * 100;
        return (
          <li key={i.category}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 font-medium">
                <Dot color={CATEGORY_COLORS[i.category]} />
                {i.category}
              </span>
              <span className="tabular-nums">
                {formatCurrency(i.cents)} <span className="text-muted">({Math.round(share)}%)</span>
              </span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-canvas">
              <div
                className="h-full rounded-full"
                style={{ width: `${share}%`, background: CATEGORY_COLORS[i.category] }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Column chart of monthly totals. The current month is highlighted. */
export function MonthlyTrend({
  data,
  currentKey,
}: {
  data: { key: string; label: string; cents: number }[];
  currentKey: string;
}) {
  const max = Math.max(...data.map((d) => d.cents), 1);
  return (
    <div
      className="flex h-52 items-end gap-3 sm:gap-5"
      role="img"
      aria-label={`Monthly spending: ${data.map((d) => `${d.label} ${formatCurrency(d.cents)}`).join(", ")}`}
    >
      {data.map((d) => {
        const current = d.key === currentKey;
        const height = d.cents > 0 ? Math.max(4, Math.round((d.cents / max) * 150)) : 2;
        return (
          <div
            key={d.key}
            title={`${d.label}: ${formatCurrency(d.cents)}`}
            className="flex flex-1 flex-col items-center justify-end gap-2"
          >
            <span className="h-4 text-xs tabular-nums text-muted">
              {d.cents > 0 ? formatCompact(d.cents) : ""}
            </span>
            <div
              className="w-full rounded-t-md"
              style={{ height, background: current ? "#0F5E50" : "#B7CEC8" }}
            />
            <span className={`text-xs ${current ? "font-semibold text-ink" : "text-muted"}`}>
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
