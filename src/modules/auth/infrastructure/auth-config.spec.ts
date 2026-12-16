import { readAuthConfig } from './auth-config.js';

const SECRET = 'x'.repeat(32);

describe('readAuthConfig', () => {
  it('reads the secret, the base URL and the trusted origins', () => {
    expect(
      readAuthConfig({
        BETTER_AUTH_SECRET: SECRET,
        BETTER_AUTH_URL: 'http://localhost:3000',
        CORS_ORIGINS: 'http://localhost:8081',
      }),
    ).toStrictEqual({
      secret: SECRET,
      baseURL: 'http://localhost:3000',
      trustedOrigins: ['http://localhost:8081'],
    });
  });

  it('trusts no browser origin when CORS_ORIGINS is empty', () => {
    expect(
      readAuthConfig({
        BETTER_AUTH_SECRET: SECRET,
        BETTER_AUTH_URL: 'http://localhost:3000',
      }).trustedOrigins,
    ).toEqual([]);
  });

  it('refuses a missing secret', () => {
    expect(() =>
      readAuthConfig({ BETTER_AUTH_URL: 'http://localhost:3000' }),
    ).toThrow('BETTER_AUTH_SECRET');
  });

  it('refuses a secret shorter than 32 characters without echoing it', () => {
    const short = 'short-secret-value';
    let message = '';
    try {
      readAuthConfig({
        BETTER_AUTH_SECRET: short,
        BETTER_AUTH_URL: 'http://localhost:3000',
      });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toContain('BETTER_AUTH_SECRET');
    expect(message).not.toContain(short);
  });

  it('requires https for the base URL in production', () => {
    expect(() =>
      readAuthConfig({
        NODE_ENV: 'production',
        BETTER_AUTH_SECRET: SECRET,
        BETTER_AUTH_URL: 'http://api.vitivo.app',
      }),
    ).toThrow('https');
    expect(
      readAuthConfig({
        NODE_ENV: 'production',
        BETTER_AUTH_SECRET: SECRET,
        BETTER_AUTH_URL: 'https://api.vitivo.app',
      }).baseURL,
    ).toBe('https://api.vitivo.app');
  });

  it('refuses a missing or non-http base URL', () => {
    expect(() => readAuthConfig({ BETTER_AUTH_SECRET: SECRET })).toThrow(
      'BETTER_AUTH_URL',
    );
    expect(() =>
      readAuthConfig({
        BETTER_AUTH_SECRET: SECRET,
        BETTER_AUTH_URL: 'ftp://localhost',
      }),
    ).toThrow('BETTER_AUTH_URL');
  });
});
