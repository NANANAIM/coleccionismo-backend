import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import type { Database } from '../../../db/database.js';
import * as schema from '../../../db/schema.js';
import type { AuthLink } from '../application/send-auth-emails.use-case.js';
import type { AuthConfig } from './auth-config.js';

export const AUTH = Symbol('AUTH');

export const AUTH_BASE_PATH = '/auth';

/** Contract (PLAN.md, 2026-12-16): passwords of 10 to 128 characters. */
export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

/** DELETE /me requires a session younger than this. */
export const FRESH_SESSION_SECONDS = 5 * 60;

export interface AuthDependencies {
  readonly db: Database;
  readonly config: AuthConfig;
  readonly sendVerificationEmail: (link: AuthLink) => Promise<void>;
  readonly sendPasswordResetEmail: (link: AuthLink) => Promise<void>;
  /** Called when an email fails; must not log the link or the address. */
  readonly onEmailError: (kind: 'verification' | 'password-reset') => void;
}

/**
 * The only place that configures Better Auth. Its routes are served on
 * /auth/* by mountAuth and stay out of openapi.json.
 */
// The return type is inferred on purpose: Better Auth derives its typed API
// (auth.api.*) from these options, and a hand-written type would lose it.
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export function createAuth(deps: AuthDependencies) {
  const { db, config } = deps;

  // Emails are not awaited: a slow provider would reveal, by response time,
  // whether an address has an account.
  const sendInBackground = (
    kind: 'verification' | 'password-reset',
    send: Promise<void>,
  ): void => {
    send.catch(() => {
      deps.onEmailError(kind);
    });
  };

  return betterAuth({
    basePath: AUTH_BASE_PATH,
    baseURL: config.baseURL,
    secret: config.secret,
    trustedOrigins: config.trustedOrigins,
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    advanced: {
      database: { generateId: 'uuid' },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: MAX_PASSWORD_LENGTH,
      // Decision 2026-12-16: an unverified email can sign in and catalogue;
      // verification is required later to publish public content.
      requireEmailVerification: false,
      // A reset ends every open session: whoever had the old password is out.
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) => {
        sendInBackground(
          'password-reset',
          deps.sendPasswordResetEmail({ email: user.email, url }),
        );
        return Promise.resolve();
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: ({ user, url }) => {
        sendInBackground(
          'verification',
          deps.sendVerificationEmail({ email: user.email, url }),
        );
        return Promise.resolve();
      },
    },
    session: {
      freshAge: FRESH_SESSION_SECONDS,
    },
    // Account changes go through our own endpoints (/me), with their rules.
    disabledPaths: ['/delete-user', '/update-user', '/change-email'],
  });
}

export type Auth = ReturnType<typeof createAuth>;
