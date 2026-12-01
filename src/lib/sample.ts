import { CATEGORIES, type Category, type ExpenseInput, type IncomeInput } from "./types";
import { toISO } from "./utils";

const POOL: Record<Category, [string, number, number][]> = {
  Food: [["Groceries", 45, 130], ["Lunch with coworkers", 12, 28], ["Coffee beans", 11, 18], ["Takeout dinner", 22, 48]],
  Transportation: [["Gas", 35, 62], ["Rideshare", 9, 26], ["Parking", 5, 18], ["Transit pass", 30, 30]],
  Entertainment: [["Movie tickets", 24, 36], ["Streaming subscription", 11, 16], ["Concert", 55, 120]],
  Shopping: [["Running shoes", 60, 120], ["Books", 14, 40], ["Kitchen supplies", 15, 60]],
  Bills: [["Electric bill", 60, 110], ["Internet", 65, 65], ["Phone plan", 45, 45]],
  Other: [["Gift", 20, 60], ["Pharmacy", 8, 30], ["Haircut", 25, 40]],
};

/** Small repeatable pseudo-random generator, so sample data looks the same every time. */
function seeded(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

/** ~50 repeatable demo expenses spread over the last five months. */
export function generateSampleExpenses(today = new Date()): ExpenseInput[] {
  const rnd = seeded(42);
  const out: ExpenseInput[] = [];

  for (let i = 0; i < 50; i++) {
    const daysAgo = Math.floor(rnd() * 150);
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysAgo);
    const category = CATEGORIES[Math.floor(rnd() * CATEGORIES.length)];
    const options = POOL[category];
    const [description, min, max] = options[Math.floor(rnd() * options.length)];
    const dollars = min + rnd() * (max - min);
    out.push({ date: toISO(date), cents: Math.round(dollars * 100), category, description });
  }
  return out;
}

/** A monthly salary plus occasional side income for the last five months. */
export function generateSampleIncome(today = new Date()): IncomeInput[] {
  const rnd = seeded(7);
  const out: IncomeInput[] = [];

  for (let m = 0; m < 5; m++) {
    const payday = new Date(today.getFullYear(), today.getMonth() - m, 1);
    if (payday <= today) out.push({ date: toISO(payday), cents: 420_000, source: "Salary" });
    if (rnd() > 0.4) {
      const day = new Date(today.getFullYear(), today.getMonth() - m, 10 + Math.floor(rnd() * 15));
      if (day <= today) {
        out.push({ date: toISO(day), cents: Math.round((150 + rnd() * 450) * 100), source: "Freelance project" });
      }
    }
  }
  return out;
}
