import { defineConfig } from 'vitest/config';
import { loadEnvFile } from './src/db/load-env.js';

// Local runs read .env; in CI the variables come from the environment.
loadEnvFile();

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // e2e suites share one PostgreSQL; run files one at a time.
    fileParallelism: false,
  },
});
