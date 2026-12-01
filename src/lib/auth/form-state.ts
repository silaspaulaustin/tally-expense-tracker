import type { FieldErrors } from "@/lib/validation/schemas";

/** Result of an auth form submission. */
export interface AuthFormState {
  error?: string;
  fieldErrors?: FieldErrors;
  /** Neutral confirmation, e.g. "check your email". */
  message?: string;
  /** Where to send the browser next. A full page load is used so the app reloads with the new session. */
  redirectTo?: string;
}

export const EMPTY_FORM_STATE: AuthFormState = {};
