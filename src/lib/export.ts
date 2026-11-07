import { CATEGORIES, type Category, type Expense } from "./types";
import { parseAmountToCents, toCSV } from "./utils";

export type ExportFormat = "csv" | "json" | "tsv";

export interface ExportOptions {
  format: ExportFormat;
  from: string;
  to: string;
  categories: Category[];
  minAmount: string;
  maxAmount: string;
}

export const FORMATS: Record<ExportFormat, { label: string; ext: string; mime: string; hint: string }> = {
  csv: { label: "CSV", ext: "csv", mime: "text/csv;charset=utf-8", hint: "Works in Excel and Google Sheets" },
  json: { label: "JSON", ext: "json", mime: "application/json", hint: "For developers and other apps" },
  tsv: { label: "TSV", ext: "tsv", mime: "text/tab-separated-values;charset=utf-8", hint: "Tab-separated, opens in Excel" },
};

/** Returns a message describing the first problem, or null when the options are valid. */
export function validateOptions(o: ExportOptions): string | null {
  if (o.from && o.to && o.from > o.to) return "The start date is after the end date.";
  if (o.categories.length === 0) return "Choose at least one category.";
  const min = o.minAmount.trim() ? parseAmountToCents(o.minAmount) : null;
  const max = o.maxAmount.trim() ? parseAmountToCents(o.maxAmount) : null;
  if (o.minAmount.trim() && min === null) return "Minimum amount must be a number like 10.50.";
  if (o.maxAmount.trim() && max === null) return "Maximum amount must be a number like 100.";
  if (min !== null && max !== null && min > max) return "Minimum amount is higher than the maximum.";
  return null;
}

export function filterForExport(expenses: Expense[], o: ExportOptions): Expense[] {
  const min = o.minAmount.trim() ? parseAmountToCents(o.minAmount) : null;
  const max = o.maxAmount.trim() ? parseAmountToCents(o.maxAmount) : null;
  return expenses
    .filter(
      (e) =>
        (!o.from || e.date >= o.from) &&
        (!o.to || e.date <= o.to) &&
        o.categories.includes(e.category) &&
        (min === null || e.cents >= min) &&
        (max === null || e.cents <= max)
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

function toTSV(expenses: Expense[]): string {
    const clean = (s: string) => {
    const flat = s.replace(/[\t\r\n]+/g, " ");
    return /^[=+\-@]/.test(flat) ? `'${flat}` : flat;
  };
  const rows = expenses.map((e) =>
    [e.date, e.category, clean(e.description), (e.cents / 100).toFixed(2)].join("\t")
  );
  return ["Date\tCategory\tDescription\tAmount", ...rows].join("\r\n");
}

function toJSON(expenses: Expense[]): string {
  return JSON.stringify(
    expenses.map((e) => ({
      date: e.date,
      category: e.category,
      description: e.description,
      amount: e.cents / 100,
    })),
    null,
    2
  );
}

export function buildExport(expenses: Expense[], format: ExportFormat) {
  const content = format === "csv" ? toCSV(expenses) : format === "tsv" ? toTSV(expenses) : toJSON(expenses);
  const stamp = new Date().toISOString().slice(0, 10);
  return { content, filename: `tally-expenses-${stamp}.${FORMATS[format].ext}`, mime: FORMATS[format].mime };
}

export function downloadFile(filename: string, content: string, mime: string) {
  // The byte-order mark helps Excel read accented characters in CSV/TSV.
  const prefix = mime.startsWith("application/json") ? "" : "\uFEFF";
  const url = URL.createObjectURL(new Blob([prefix + content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export { CATEGORIES };