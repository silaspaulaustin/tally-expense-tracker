/**
 * Public Cloudflare Turnstile site key. Empty means CAPTCHA is off: no widget is
 * shown and no token is sent, so the app works before CAPTCHA is set up.
 * The matching *secret* key lives only in Supabase (Authentication → Attack Protection).
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

export const captchaEnabled = TURNSTILE_SITE_KEY.length > 0;

/** Name of the hidden form field Turnstile fills with its token. */
export const CAPTCHA_FIELD = "cf-turnstile-response";
