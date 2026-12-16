import { parseCorsOrigins } from '../../../shared/presentation/cors.js';

export interface AuthConfig {
  readonly secret: string;
  readonly baseURL: string;
  /** Browser origins allowed to use the session cookie: same as CORS. */
  readonly trustedOrigins: string[];
}

const MIN_SECRET_LENGTH = 32;

/**
 * Reads the Better Auth settings at startup. Error messages never include
 * the values, because the secret signs every session.
 */
export function readAuthConfig(
  env: Readonly<Record<string, string | undefined>>,
): AuthConfig {
  const secret = env.BETTER_AUTH_SECRET?.trim() ?? '';
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `BETTER_AUTH_SECRET debe tener al menos ${String(MIN_SECRET_LENGTH)} caracteres. Genera uno con: openssl rand -base64 32`,
    );
  }

  const baseURL = env.BETTER_AUTH_URL?.trim() ?? '';
  if (!isHttpUrl(baseURL)) {
    throw new Error(
      'BETTER_AUTH_URL debe ser la URL http(s) pública de la API, como http://localhost:3000.',
    );
  }

  // Session cookies are Secure only over https.
  if (env.NODE_ENV === 'production' && new URL(baseURL).protocol !== 'https:') {
    throw new Error('BETTER_AUTH_URL debe usar https en producción.');
  }

  return {
    secret,
    baseURL,
    trustedOrigins: parseCorsOrigins(env.CORS_ORIGINS),
  };
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
