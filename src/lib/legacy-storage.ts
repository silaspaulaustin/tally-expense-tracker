import { isExpense, type ExpenseInput } from "./types";
import { expenseInputSchema } from "./validation/schemas";

/** Where the browser-only version of Tally kept expenses. */
const LEGACY_KEY = "tally:expenses:v1";
/** Set once the user has imported or dismissed the old data, so we only ask once per browser. */
const HANDLED_KEY = "tally:expenses:v1:handled";

export interface LegacyData {
  importable: ExpenseInput[];
  skipped: number;
}

/** Reads expenses saved by the old browser-only app. The original data is never deleted. */
export function readLegacyExpenses(): LegacyData {
  const empty = { importable: [], skipped: 0 };
  try {
    if (localStorage.getItem(HANDLED_KEY)) return empty;
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return empty;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return empty;

    const importable: ExpenseInput[] = [];
    let skipped = 0;
    for (const item of parsed) {
      const check = isExpense(item)
        ? expenseInputSchema.safeParse({
            date: item.date,
            cents: item.cents,
            category: item.category,
            description: item.description,
          })
        : null;
      if (check?.success) importable.push(check.data);
      else skipped++;
    }
    return { importable, skipped };
  } catch {
    return empty;
  }
}

export function markLegacyHandled(): void {
  try {
    localStorage.setItem(HANDLED_KEY, new Date().toISOString());
  } catch {
    /* storage blocked: the banner will simply show again next time */
  }
}
