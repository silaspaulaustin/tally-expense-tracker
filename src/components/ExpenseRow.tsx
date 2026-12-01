import { CATEGORY_COLORS, type Expense } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import TransactionRow from "./TransactionRow";

export default function ExpenseRow({
  expense,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  onEdit?: (e: Expense) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <TransactionRow
      color={CATEGORY_COLORS[expense.category]}
      title={expense.description}
      subtitle={`${expense.category}, ${formatDate(expense.date)}`}
      amount={formatCurrency(expense.cents)}
      onEdit={onEdit && (() => onEdit(expense))}
      onDelete={onDelete && (() => onDelete(expense.id))}
    />
  );
}
