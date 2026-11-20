import type { DatabasePing } from './database-ping.js';
import { CheckHealth } from './check-health.use-case.js';

function pingReturning(impl: () => Promise<void>): DatabasePing {
  return { ping: vi.fn(impl) };
}

describe('CheckHealth', () => {
  it('reports ok when the database answers', async () => {
    const ping = pingReturning(() => Promise.resolve());
    const report = await new CheckHealth(ping).execute();
    expect(report).toEqual({ status: 'ok', database: 'up' });
    expect(ping.ping).toHaveBeenCalledOnce();
  });

  it('reports the database down when the ping fails', async () => {
    const ping = pingReturning(() =>
      Promise.reject(new Error('connection refused')),
    );
    const report = await new CheckHealth(ping).execute();
    expect(report).toEqual({ status: 'error', database: 'down' });
  });

  it('reports the database down when the ping takes too long', async () => {
    vi.useFakeTimers();
    try {
      const ping = pingReturning(() => new Promise<void>(() => undefined));
      const pending = new CheckHealth(ping, 3000).execute();
      await vi.advanceTimersByTimeAsync(3000);
      await expect(pending).resolves.toEqual({
        status: 'error',
        database: 'down',
      });
    } finally {
      vi.useRealTimers();
    }
  });
});
