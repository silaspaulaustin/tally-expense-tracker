interface AuthErrorLike {
  code?: string;
  status?: number;
  message: string;
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match.",
  email_not_confirmed: "Confirm your email first. Check your inbox for the link we sent.",
  user_already_exists: "An account with that email already exists. Try signing in.",
  email_exists: "An account with that email already exists. Try signing in.",
  weak_password: "Choose a stronger password: at least 8 characters with a letter and a number.",
  same_password: "Choose a password that's different from your current one.",
  over_email_send_rate_limit: "Too many emails sent. Wait a minute and try again.",
  over_request_rate_limit: "Too many attempts. Wait a minute and try again.",
  signup_disabled: "New sign-ups are turned off for this app.",
  captcha_failed: "We couldn't confirm you're human. Complete the check below and try again.",
  email_address_not_authorized:
    "We couldn't send a confirmation email to that address. The app's email service isn't set up for public sign-ups yet.",
  session_not_found: "Your session has ended. Request a new link.",
};

/** Maps Supabase Auth errors to friendly text without leaking internal details. */
export function authErrorMessage(error: AuthErrorLike, fallback: string): string {
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.status === 429) return MESSAGES.over_request_rate_limit;
  return fallback;
}

/** Messages for ?error= values set by the email-link handlers. */
export const LINK_ERRORS: Record<string, string> = {
  link: "That link is invalid or has expired. Request a new one.",
  session: "Your session has ended. Sign in again.",
};
