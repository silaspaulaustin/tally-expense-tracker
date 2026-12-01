import type { Income } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import TransactionRow from "./TransactionRow";

const INCOME_COLOR = "#0F5E50"; // brand

export default function IncomeRow({
  income,
  onEdit,
  onDelete,
}: {
  income: Income;
  onEdit?: (i: Income) => void;
  onDelete?: (id: string) => void;
}) {
  return (
    <TransactionRow
      color={INCOME_COLOR}
      title={income.source}
      subtitle={formatDate(income.date)}
      amount={<span className="text-brand">+{formatCurrency(income.cents)}</span>}
      onEdit={onEdit && (() => onEdit(income))}
      onDelete={onDelete && (() => onDelete(income.id))}
    />
  );
}
