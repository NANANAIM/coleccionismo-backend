import { inject } from 'vitest';

// Runs in every e2e worker before the test files. The app reads
// DATABASE_URL from process.env, so point it at the test container.
process.env.DATABASE_URL = inject('databaseUrl');
