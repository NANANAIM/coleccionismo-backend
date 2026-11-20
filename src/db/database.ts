import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

export type Database = NodePgDatabase<typeof schema>;

/** Injection tokens. Only infrastructure code may inject them. */
export const DATABASE = Symbol('DATABASE');
export const DATABASE_POOL = Symbol('DATABASE_POOL');

export type IdleErrorHandler = (error: Error) => void;

/**
 * pg emits 'error' on the pool when the server closes an idle connection
 * (restart, failover, pg_terminate_backend). Without a listener Node exits,
 * so one is always attached. The pool replaces the dropped connection on
 * the next query.
 */
export function createPool(
  connectionString: string,
  onIdleError: IdleErrorHandler = () => undefined,
): pg.Pool {
  // Fail fast instead of waiting forever when PostgreSQL is unreachable.
  const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 5000 });
  pool.on('error', onIdleError);
  return pool;
}

export function createDatabase(pool: pg.Pool): Database {
  return drizzle({ client: pool, schema, casing: 'snake_case' });
}
