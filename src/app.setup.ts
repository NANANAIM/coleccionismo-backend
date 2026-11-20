import type { NestExpressApplication } from '@nestjs/platform-express';

/** Settings shared by main.ts and the e2e tests. */
export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.enableShutdownHooks();
}
