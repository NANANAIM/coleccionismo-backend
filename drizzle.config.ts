import { defineConfig } from 'drizzle-kit';
import { loadEnvFile } from './src/db/load-env.js';
import { readDatabaseUrl } from './src/db/database-url.js';

loadEnvFile();

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  casing: 'snake_case',
  dbCredentials: { url: readDatabaseUrl(process.env) },
  strict: true,
  verbose: true,
});
