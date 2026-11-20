import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import pg from 'pg';
import { DATABASE, DATABASE_POOL, type Database } from '../src/db/database.js';
import { DatabaseModule } from '../src/db/database.module.js';

// Runs against the Testcontainers PostgreSQL (see test/setup/).
describe('DatabaseModule (e2e)', () => {
  let moduleRef: TestingModule;
  let db: Database;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [DatabaseModule],
    }).compile();
    await moduleRef.init();
    db = moduleRef.get<Database>(DATABASE);
  });

  afterAll(async () => {
    await moduleRef.close();
  });

  it('connects to PostgreSQL', async () => {
    const result = await db.execute<{ ok: number }>(sql`select 1 as ok`);
    expect(result.rows).toEqual([{ ok: 1 }]);
  });

  it('keeps working after PostgreSQL drops an idle connection', async () => {
    const pool = moduleRef.get<pg.Pool>(DATABASE_POOL);
    const pidResult = await db.execute<{ pid: number }>(
      sql`select pg_backend_pid() as pid`,
    );
    const pid = pidResult.rows[0]?.pid;
    expect(pid).toBeTypeOf('number');
    expect(pool.idleCount).toBeGreaterThanOrEqual(1);

    // Kill the pooled connection from another session, as a restart would.
    const admin = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await admin.connect();
    try {
      await admin.query('select pg_terminate_backend($1)', [pid]);
    } finally {
      await admin.end();
    }
    await new Promise((resolve) => setTimeout(resolve, 200));

    const result = await db.execute<{ ok: number }>(sql`select 1 as ok`);
    expect(result.rows).toEqual([{ ok: 1 }]);
  });
});
