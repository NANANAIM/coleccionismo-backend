import { parseCorsOrigins } from './cors.js';

describe('parseCorsOrigins', () => {
  it('returns no origins when the variable is missing or empty', () => {
    expect(parseCorsOrigins(undefined)).toEqual([]);
    expect(parseCorsOrigins('')).toEqual([]);
    expect(parseCorsOrigins('  ')).toEqual([]);
  });

  it('reads a comma-separated list and trims spaces', () => {
    expect(
      parseCorsOrigins('http://localhost:8081, https://app.vitivo.dev '),
    ).toEqual(['http://localhost:8081', 'https://app.vitivo.dev']);
  });

  it('ignores empty items from stray commas', () => {
    expect(parseCorsOrigins('http://localhost:8081,,')).toEqual([
      'http://localhost:8081',
    ]);
  });

  it('rejects the wildcard: every origin must be listed on purpose', () => {
    expect(() => parseCorsOrigins('*')).toThrow(/CORS_ORIGINS/);
  });

  it('rejects values that are not a bare http(s) origin', () => {
    for (const value of [
      'localhost:8081',
      'ftp://files.example',
      'http://localhost:8081/',
      'https://app.example/path',
      'https://user:pass@app.example',
    ]) {
      expect(() => parseCorsOrigins(value), value).toThrow(/CORS_ORIGINS/);
    }
  });

  it('never echoes the invalid value back in the error', () => {
    let message = '';
    try {
      parseCorsOrigins('https://user:secret@app.example');
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toMatch(/CORS_ORIGINS/);
    expect(message).not.toContain('secret');
  });
});
