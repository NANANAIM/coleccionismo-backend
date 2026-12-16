import { Logger } from '@nestjs/common';
import {
  LoggingEmailSender,
  logsEmailContent,
} from './logging-email-sender.js';

const EMAIL = {
  to: 'ana@example.com',
  subject: 'Cambia tu contraseña',
  text: 'http://localhost:3000/auth/reset-password/secret-token',
};

describe('logsEmailContent', () => {
  it('is on only for development and test', () => {
    expect(logsEmailContent('development')).toBe(true);
    expect(logsEmailContent('test')).toBe(true);
  });

  it('is off for production, any other value and a missing NODE_ENV', () => {
    expect(logsEmailContent('production')).toBe(false);
    expect(logsEmailContent('staging')).toBe(false);
    expect(logsEmailContent(undefined)).toBe(false);
    expect(logsEmailContent('')).toBe(false);
  });
});

describe('LoggingEmailSender', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes the email to the log when content logging is on', async () => {
    const log = vi
      .spyOn(Logger.prototype, 'log')
      .mockImplementation(() => undefined);
    await new LoggingEmailSender(true).send(EMAIL);
    expect(String(log.mock.calls[0]?.[0])).toContain(EMAIL.text);
  });

  it('never writes the address or the link when it is off', async () => {
    const calls: unknown[] = [];
    for (const level of ['log', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(Logger.prototype, level).mockImplementation(
        (...args: unknown[]) => {
          calls.push(...args);
        },
      );
    }
    await new LoggingEmailSender(false).send(EMAIL);
    const written = JSON.stringify(calls);
    expect(written).not.toContain('ana@example.com');
    expect(written).not.toContain('secret-token');
    expect(calls.length).toBeGreaterThan(0);
  });
});
