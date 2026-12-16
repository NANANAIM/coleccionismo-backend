import { inject } from 'vitest';

// Runs in every e2e worker before the test files. The app reads its
// settings from process.env (never from .env in e2e), so set them here:
// the database is the test container; the auth values are test-only.
process.env.DATABASE_URL = inject('databaseUrl');
process.env.BETTER_AUTH_SECRET = 'e2e-only-secret-not-used-anywhere-else';
process.env.BETTER_AUTH_URL = 'http://localhost:3000';
// The web app's origin, trusted by Better Auth (cors.e2e-spec.ts passes
// its own env to configureApp).
process.env.CORS_ORIGINS = 'http://localhost:8081';
