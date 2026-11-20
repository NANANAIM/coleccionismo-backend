import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { loadEnvFile } from './db/load-env.js';

async function bootstrap(): Promise<void> {
  loadEnvFile();
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
