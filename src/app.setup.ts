import type { NestExpressApplication } from '@nestjs/platform-express';
import { parseCorsOrigins } from './shared/presentation/cors.js';

/**
 * Settings shared by main.ts and the e2e tests. `env` defaults to
 * process.env; tests pass their own values.
 */
export function configureApp(
  app: NestExpressApplication,
  env: NodeJS.ProcessEnv = process.env,
): void {
  app.disable('x-powered-by');
  app.enableShutdownHooks();

  // Only the listed browser origins (the web app) may read responses.
  const origins = parseCorsOrigins(env.CORS_ORIGINS);
  if (origins.length > 0) {
    app.enableCors({ origin: origins });
  }
}
