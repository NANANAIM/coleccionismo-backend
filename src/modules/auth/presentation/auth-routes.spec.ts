import { isAllowedAuthPath } from './auth-routes.js';

describe('isAllowedAuthPath', () => {
  it.each([
    '/sign-up/email',
    '/sign-in/email',
    '/sign-out',
    '/get-session',
    '/verify-email',
    '/send-verification-email',
    '/request-password-reset',
    '/reset-password',
    '/reset-password/AbC123_-x',
  ])('lets the contract route %s through', (path) => {
    expect(isAllowedAuthPath(path)).toBe(true);
  });

  it.each([
    // Disabled by contract: account changes go through /me.
    '/delete-user',
    '/delete-user/callback',
    '/update-user',
    '/change-email',
    // Not in the contract yet.
    '/change-password',
    '/list-sessions',
    '/revoke-session',
    '/revoke-sessions',
    '/revoke-other-sessions',
    '/update-session',
    '/verify-password',
    '/list-accounts',
    '/account-info',
    '/link-social',
    '/unlink-account',
    '/get-access-token',
    '/refresh-token',
    '/sign-in/social',
    '/callback/google',
    // Any route a future Better Auth version adds.
    '/some-new-route',
    '/',
    '',
  ])('blocks %s', (path) => {
    expect(isAllowedAuthPath(path)).toBe(false);
  });

  it('blocks tricks around the allowed routes', () => {
    expect(isAllowedAuthPath('/get-session/')).toBe(false);
    expect(isAllowedAuthPath('/sign-up/email/extra')).toBe(false);
    expect(isAllowedAuthPath('/reset-password/')).toBe(false);
    expect(isAllowedAuthPath('/reset-password/a/b')).toBe(false);
    expect(isAllowedAuthPath('/reset-password/../list-sessions')).toBe(false);
    expect(isAllowedAuthPath('/GET-SESSION')).toBe(false);
  });
});
