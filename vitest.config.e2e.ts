import { configDefaults, defineConfig } from 'vitest/config';

// e2e suites never read .env: their database comes from Testcontainers
// (test/setup/postgres.global-setup.ts), so they cannot touch the
// developer's database. They only need Docker running.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    exclude: [...configDefaults.exclude, '.stryker-tmp/**'],
    globalSetup: ['./test/setup/postgres.global-setup.ts'],
    setupFiles: ['./test/setup/database-env.ts'],
    // Starting the container can take a while on the first run (image pull).
    hookTimeout: 120_000,
    // e2e suites share one PostgreSQL; run files one at a time.
    fileParallelism: false,
  },
});
