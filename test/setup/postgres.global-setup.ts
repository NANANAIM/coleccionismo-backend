import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { resolve } from 'node:path';
import pg from 'pg';
import type { TestProject } from 'vitest/node';

// Same image as docker-compose.yml, so tests and development match.
const POSTGRES_IMAGE = 'postgres:18.7-alpine';
const MIGRATIONS_FOLDER = resolve(
  import.meta.dirname,
  '../../src/db/migrations',
);

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

/**
 * Starts a throwaway PostgreSQL for the whole e2e run, applies the
 * migrations and hands its URL to the test workers. Stopped at the end;
 * Ryuk removes it too if the run is killed.
 */
export default async function setup(
  project: TestProject,
): Promise<() => Promise<void>> {
  const container = await new PostgreSqlContainer(POSTGRES_IMAGE)
    .start()
    .catch((error: unknown) => {
      throw new Error(
        'No se pudo iniciar PostgreSQL con Testcontainers. ¿Está abierto Docker Desktop?',
        { cause: error },
      );
    });

  const databaseUrl = container.getConnectionUri();
  const pool = new pg.Pool({ connectionString: databaseUrl });
  try {
    await migrate(drizzle({ client: pool }), {
      migrationsFolder: MIGRATIONS_FOLDER,
    });
  } finally {
    await pool.end();
  }

  project.provide('databaseUrl', databaseUrl);

  return async () => {
    await container.stop();
  };
}
