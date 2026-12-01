import type { AuthFormState } from "@/lib/auth/form-state";

/** The form-level error and confirmation text for an auth form. */
export default function FormMessages({ state }: { state: AuthFormState }) {
  return (
    <>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="rounded-lg bg-brand-soft px-3 py-2 text-sm text-brand">
          {state.message}
        </p>
      )}
    </>
  );
}
