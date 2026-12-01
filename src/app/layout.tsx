import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { ToastProvider } from "@/components/ToastProvider";
import { getCurrentUser } from "@/lib/auth/session";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });

// Every page depends on who is signed in (read from cookies), so nothing may be prerendered at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tally: personal expense tracker",
  description: "Track spending and income, set budgets, and see where your money goes.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Middleware already keeps signed-out visitors on the auth pages; this only picks the chrome.
  const user = await getCurrentUser();

  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <ToastProvider>
          {user ? <AppShell email={user.email ?? ""}>{children}</AppShell> : children}
        </ToastProvider>
      </body>
    </html>
  );
}
