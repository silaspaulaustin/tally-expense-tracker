"use client";

import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { useToast } from "./ToastProvider";

/** Avatar button with the signed-in email and a Sign out action. */
export default function AccountMenu({ email }: { email: string }) {
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const result = await signOut();
      if (result.redirectTo) {
        window.location.assign(result.redirectTo);
        return;
      }
      notify(result.error ?? "Couldn't sign you out. Try again.", "error");
    } catch {
      notify("Couldn't reach the server. Check your connection and try again.", "error");
    }
    setSigningOut(false);
  }

  const initial = (email.trim()[0] ?? "?").toUpperCase();

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account"
        className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft font-semibold text-brand hover:bg-brand hover:text-white"
      >
        {initial}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-40 w-64 rounded-xl border border-line bg-white p-2 shadow-lg"
        >
          <p className="truncate px-3 py-2 text-sm text-muted" title={email}>
            Signed in as <span className="font-medium text-ink">{email}</span>
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-canvas disabled:opacity-50"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}
