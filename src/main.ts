import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './app.setup.js';
import { loadEnvFile } from './db/load-env.js';
import { setupOpenApi } from './shared/presentation/openapi.js';

async function bootstrap(): Promise<void> {
  loadEnvFile();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  if (process.env.NODE_ENV !== 'production') {
    setupOpenApi(app);
  }
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
