import { readDatabaseUrl } from './database-url.js';

describe('readDatabaseUrl', () => {
  it('returns DATABASE_URL when it is a postgres URL', () => {
    const url = 'postgres://vitivo:vitivo@localhost:5433/vitivo';
    expect(readDatabaseUrl({ DATABASE_URL: url })).toBe(url);
  });

  it('accepts the postgresql:// scheme', () => {
    const url = 'postgresql://u:p@db.internal:5432/app';
    expect(readDatabaseUrl({ DATABASE_URL: url })).toBe(url);
  });

  it('throws when DATABASE_URL is missing', () => {
    expect(() => readDatabaseUrl({})).toThrow(/DATABASE_URL/);
  });

  it('throws when DATABASE_URL is empty', () => {
    expect(() => readDatabaseUrl({ DATABASE_URL: '  ' })).toThrow(
      /DATABASE_URL/,
    );
  });

  it('throws when DATABASE_URL is not a postgres URL', () => {
    expect(() =>
      readDatabaseUrl({ DATABASE_URL: 'mysql://u:p@localhost/app' }),
    ).toThrow(/postgres/);
  });

  it('does not leak the password in the error message', () => {
    try {
      readDatabaseUrl({ DATABASE_URL: 'mysql://u:s3cret@localhost/app' });
      expect.unreachable();
    } catch (error) {
      expect(String(error)).not.toContain('s3cret');
    }
  });
});
