import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import { ExpensesProvider } from "@/components/ExpensesContext";
import Nav from "@/components/Nav";
import StatusBanner from "@/components/StatusBanner";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "Tally: personal expense tracker",
  description: "Track spending, filter by date and category, and see where your money goes.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <ExpensesProvider>
          <Nav />
          <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            <StatusBanner />
            {children}
          </main>
        </ExpensesProvider>
      </body>
    </html>
  );
}
