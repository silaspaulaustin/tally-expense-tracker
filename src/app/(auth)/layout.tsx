import Link from "next/link";
import type { ReactNode } from "react";

/** Centered layout for sign-in, sign-up and password pages. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-12 sm:justify-center">
      <Link href="/login" className="font-display text-3xl font-bold tracking-tight">
        Tally
      </Link>
      <p className="mt-1 text-sm text-muted">Know where your money goes.</p>
      <div className="mt-8 w-full max-w-sm">{children}</div>
    </main>
  );
}
