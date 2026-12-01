"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useExpenses } from "./ExpensesContext";
import AccountMenu from "./AccountMenu";
import { PlusIcon } from "./icons";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/expenses", label: "Expenses" },
  { href: "/income", label: "Income" },
  { href: "/budgets", label: "Budgets" },
];

export default function Nav({ email }: { email: string }) {
  const pathname = usePathname();
  const { openForm } = useExpenses();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <Link href="/" className="font-display text-xl font-bold tracking-tight">
          Tally
        </Link>
        <nav aria-label="Main" className="-mx-1 flex min-w-0 gap-1 overflow-x-auto px-1">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-brand-soft text-brand" : "text-muted hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-3">
          <button className="btn btn-primary" onClick={() => openForm()}>
            <PlusIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Add expense</span>
            <span className="sr-only sm:hidden">Add expense</span>
          </button>
          <AccountMenu email={email} />
        </div>
      </div>
    </header>
  );
}
