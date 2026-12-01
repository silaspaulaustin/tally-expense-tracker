import type { ReactNode } from "react";
import { PencilIcon, TrashIcon } from "./icons";

/** One line in a transaction list: colored marker, title, subtitle, amount, and optional edit/delete. */
export default function TransactionRow({
  color,
  title,
  subtitle,
  amount,
  onEdit,
  onDelete,
}: {
  color: string;
  title: string;
  subtitle: ReactNode;
  amount: ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  return (
    <li className="flex items-center gap-3 py-3 sm:gap-4">
      <span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
        style={{ background: `${color}22` }}
      >
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{title}</p>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
      <p className="font-display text-lg font-semibold tabular-nums">{amount}</p>
      {onEdit && onDelete && (
        <div className="flex gap-1">
          <button
            onClick={onEdit}
            aria-label={`Edit ${title}`}
            className="rounded-md p-2 text-muted hover:bg-canvas hover:text-ink"
          >
            <PencilIcon className="h-4 w-4" />
          </button>
          <button
            onClick={onDelete}
            aria-label={`Delete ${title}`}
            className="rounded-md p-2 text-muted hover:bg-red-50 hover:text-danger"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      )}
    </li>
  );
}
