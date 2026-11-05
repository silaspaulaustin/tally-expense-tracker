"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useExpenses } from "./ExpensesContext";
import { PlusIcon } from "./icons";

const LINKS = [
  { href: "/", label: "Overview" },
  { href: "/expenses", label: "Expenses" },
];

export default function Nav() {
  const pathname = usePathname();
  const { openForm } = useExpenses();

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <Link href="/" className="font-display text-xl font-bold tracking-tight">
          Tally
        </Link>
        <nav aria-label="Main" className="flex gap-1">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-brand-soft text-brand" : "text-muted hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <button className="btn btn-primary ml-auto" onClick={() => openForm()}>
          <PlusIcon className="h-4 w-4" />
          <span className="hidden sm:inline">Add expense</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>
    </header>
  );
}
