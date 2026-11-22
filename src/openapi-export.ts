import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import {
  buildOpenApiDocument,
  serializeOpenApiDocument,
} from './shared/presentation/openapi.js';

/**
 * Writes openapi.json at the repository root (`npm run openapi:export`).
 * Preview mode builds the module graph without running providers, so no
 * database or .env is needed.
 */
async function exportOpenApi(): Promise<void> {
  // NestApplicationContextOptions is a field-only class that Nest does not
  // export publicly; a plain object is the documented way to pass options.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
  const app = await NestFactory.create(AppModule, {
    preview: true,
    logger: false,
  });
  const document = buildOpenApiDocument(app);
  const target = join(import.meta.dirname, '..', 'openapi.json');
  writeFileSync(target, serializeOpenApiDocument(document), 'utf8');
  await app.close();
}
await exportOpenApi();
