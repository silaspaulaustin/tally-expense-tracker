/** What every server action returns. Errors are plain, user-readable messages. */
export type ActionErrorCode = "unauthenticated" | "invalid" | "not_found" | "forbidden" | "failed";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: ActionErrorCode };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });

export const fail = <T = never>(error: string, code: ActionErrorCode = "failed"): ActionResult<T> => ({
  ok: false,
  error,
  code,
});
