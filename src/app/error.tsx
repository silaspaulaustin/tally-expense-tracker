"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-2xl border border-line bg-white p-8 text-center">
      <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">
        The page hit an unexpected error. Your expenses are still saved in this browser.
      </p>
      <button className="btn btn-primary mt-6" onClick={reset}>
        Reload this page
      </button>
    </div>
  );
}
