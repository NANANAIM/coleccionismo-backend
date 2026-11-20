import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { DATABASE_PING } from '../src/modules/health/application/database-ping.js';
import { buildOpenApiDocument } from '../src/shared/presentation/openapi.js';

async function createApp(
  overrideDatabasePing?: () => Promise<void>,
): Promise<INestApplication<App>> {
  let builder = Test.createTestingModule({ imports: [AppModule] });
  if (overrideDatabasePing) {
    builder = builder
      .overrideProvider(DATABASE_PING)
      .useValue({ ping: overrideDatabasePing });
  }
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  return app;
}

describe('GET /health (e2e)', () => {
  describe('with the database up', () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
      app = await createApp();
    });

    afterAll(async () => {
      await app.close();
    });

    it('answers 200 without a session and exposes only status fields', async () => {
      const response = await request(app.getHttpServer())
        .get('/health')
        .expect(200);
      expect(response.body).toStrictEqual({ status: 'ok', database: 'up' });
    });

    it('does not reveal the server framework', async () => {
      const response = await request(app.getHttpServer()).get('/health');
      expect(response.headers['x-powered-by']).toBeUndefined();
    });

    it('is documented in OpenAPI with its 200 and 503 responses', () => {
      const document = buildOpenApiDocument(app);
      const operation = document.paths['/health']?.get;
      expect(operation).toBeDefined();
      expect(Object.keys(operation?.responses ?? {})).toEqual(
        expect.arrayContaining(['200', '503']),
      );
      // Public: neither the operation nor the document requires auth.
      // @nestjs/swagger drops `security: []`, so "no requirement" is the
      // public form. Revisit when Phase 1 adds global session security.
      expect(operation?.security ?? []).toEqual([]);
      expect(document.security ?? []).toEqual([]);
    });
  });

  describe('with the database down', () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
      app = await createApp(() =>
        Promise.reject(
          new Error('password authentication failed for "vitivo"'),
        ),
      );
    });

    afterAll(async () => {
      await app.close();
    });

    it('answers 503 without leaking the error', async () => {
      const response = await request(app.getHttpServer())
        .get('/health')
        .expect(503);
      expect(response.body).toStrictEqual({
        status: 'error',
        database: 'down',
      });
      expect(response.text).not.toContain('vitivo');
    });
  });
});
