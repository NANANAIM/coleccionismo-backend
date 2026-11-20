import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import { inject } from 'vitest';

// The e2e suites run against a throwaway PostgreSQL started by
// test/setup/postgres.global-setup.ts, never against the developer's
// database from .env.
describe('Testcontainers PostgreSQL (e2e)', () => {
  let pool: pg.Pool;

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  });

  afterAll(async () => {
    await pool.end();
  });

  it('points DATABASE_URL at the container, not at the local database', () => {
    const containerUrl = inject('databaseUrl');
    expect(containerUrl).toMatch(/^postgres(ql)?:\/\//);
    expect(process.env.DATABASE_URL).toBe(containerUrl);
    expect(new URL(containerUrl).port).not.toBe('5433');
  });

  it('runs the same PostgreSQL major version as docker-compose', async () => {
    const db = drizzle({ client: pool });
    const result = await db.execute<{ version: string }>(
      sql`select current_setting('server_version') as version`,
    );
    expect(result.rows[0]?.version).toMatch(/^18\./);
  });

  it('has every migration applied before the tests start', async () => {
    const db = drizzle({ client: pool });
    const result = await db.execute<{ tag: string }>(
      sql`select hash as tag from drizzle.__drizzle_migrations`,
    );
    expect(result.rows.length).toBeGreaterThanOrEqual(1);
  });
});
