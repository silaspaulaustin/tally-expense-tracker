import { CAPTCHA_FIELD } from "./captcha-config";

/** Turnstile tokens are well under this; anything longer is not a real token. */
const MAX_TOKEN_LENGTH = 4096;

/**
 * Reads the CAPTCHA token a form submitted, or undefined when there is none.
 * Supabase verifies the token with Cloudflare; this only rejects obviously bad input.
 */
export function captchaTokenFrom(form: FormData): string | undefined {
  const value = form.get(CAPTCHA_FIELD);
  if (typeof value !== "string") return undefined;
  const token = value.trim();
  return token.length > 0 && token.length <= MAX_TOKEN_LENGTH ? token : undefined;
}
