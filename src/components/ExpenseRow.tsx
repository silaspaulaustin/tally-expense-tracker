import { CATEGORY_COLORS, type Expense } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PencilIcon, TrashIcon } from "./icons";

export default function ExpenseRow({
  expense,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  onEdit?: (e: Expense) => void;
  onDelete?: (id: string) => void;
}) {
  const color = CATEGORY_COLORS[expense.category];
  return (
    <li className="flex items-center gap-3 py-3 sm:gap-4">
      <span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
        style={{ background: `${color}22` }}
      >
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{expense.description}</p>
        <p className="text-sm text-muted">
          {expense.category}, {formatDate(expense.date)}
        </p>
      </div>
      <p className="font-display text-lg font-semibold tabular-nums">{formatCurrency(expense.cents)}</p>
      {onEdit && onDelete && (
        <div className="flex gap-1">
          <button
            onClick={() => onEdit(expense)}
            aria-label={`Edit ${expense.description}`}
            className="rounded-md p-2 text-muted hover:bg-canvas hover:text-ink"
          >
            <PencilIcon className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDelete(expense.id)}
            aria-label={`Delete ${expense.description}`}
            className="rounded-md p-2 text-muted hover:bg-red-50 hover:text-danger"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      )}
    </li>
  );
}
