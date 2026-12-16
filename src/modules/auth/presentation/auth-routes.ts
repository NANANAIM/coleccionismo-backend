/**
 * Better Auth routes the API serves, relative to /auth. Everything else
 * answers 404, including any route a future Better Auth version adds: a
 * route is opened on purpose, when the contract (PLAN.md) includes it.
 *
 * Off for now: account changes (`/me` handles them), session listing (it
 * returns session tokens), linked accounts and provider tokens (Google and
 * Apple come in their own task), change-password and verify-password.
 */
const ALLOWED_PATHS: ReadonlySet<string> = new Set([
  '/sign-up/email',
  '/sign-in/email',
  '/sign-out',
  '/get-session',
  '/verify-email',
  '/send-verification-email',
  '/request-password-reset',
  '/reset-password',
]);

/** The emailed reset link: /reset-password/<token>. */
const RESET_LINK = /^\/reset-password\/[A-Za-z0-9_-]+$/;

export function isAllowedAuthPath(path: string): boolean {
  return ALLOWED_PATHS.has(path) || RESET_LINK.test(path);
}
