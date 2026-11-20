import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { resolve } from 'node:path';
import { DATABASE, type Database } from '../src/db/database.js';
import { DatabaseModule } from '../src/db/database.module.js';

// Uses the local PostgreSQL from docker-compose (DATABASE_URL in .env).
// Will move to Testcontainers in its own Phase 0 task.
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

  it('applies the migrations in src/db/migrations', async () => {
    await migrate(db, {
      migrationsFolder: resolve(import.meta.dirname, '../src/db/migrations'),
    });
    const result = await db.execute<{ count: number }>(
      sql`select count(*)::int as count from drizzle.__drizzle_migrations`,
    );
    expect(result.rows[0]?.count).toBeGreaterThanOrEqual(1);
  });
});
