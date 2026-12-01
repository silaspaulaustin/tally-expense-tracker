"use client";

/** A dismissible error banner, with an optional "Try again" action. */
export default function StatusBanner({
  message,
  onDismiss,
  onRetry,
}: {
  message: string;
  onDismiss: () => void;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="mb-6 flex items-start gap-4 rounded-xl border border-danger/30 bg-red-50 p-4 text-sm text-danger"
    >
      <p className="flex-1">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="font-semibold underline underline-offset-2">
          Try again
        </button>
      )}
      <button onClick={onDismiss} className="font-semibold underline underline-offset-2">
        Dismiss
      </button>
    </div>
  );
}
