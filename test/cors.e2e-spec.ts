import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';

const ALLOWED = 'http://localhost:8081';
const OTHER = 'https://evil.example';

async function createApp(
  env: NodeJS.ProcessEnv,
): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app, env);
  await app.init();
  return app;
}

describe('CORS (e2e)', () => {
  describe('with CORS_ORIGINS set', () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
      app = await createApp({ CORS_ORIGINS: ALLOWED });
    });

    afterAll(async () => {
      await app.close();
    });

    it('lets a listed origin read the response', async () => {
      const response = await request(app.getHttpServer())
        .get('/health')
        .set('Origin', ALLOWED);
      expect(response.headers['access-control-allow-origin']).toBe(ALLOWED);
    });

    it('answers the preflight of a listed origin', async () => {
      const response = await request(app.getHttpServer())
        .options('/health')
        .set('Origin', ALLOWED)
        .set('Access-Control-Request-Method', 'GET');
      expect(response.status).toBeLessThan(300);
      expect(response.headers['access-control-allow-origin']).toBe(ALLOWED);
    });

    it('lets a listed origin send the session cookie (credentials)', async () => {
      const response = await request(app.getHttpServer())
        .options('/auth/get-session')
        .set('Origin', ALLOWED)
        .set('Access-Control-Request-Method', 'GET');
      expect(response.headers['access-control-allow-origin']).toBe(ALLOWED);
      expect(response.headers['access-control-allow-credentials']).toBe('true');
    });

    it('gives no CORS permission to any other origin', async () => {
      const response = await request(app.getHttpServer())
        .get('/health')
        .set('Origin', OTHER);
      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('without CORS_ORIGINS', () => {
    let app: INestApplication<App>;

    beforeAll(async () => {
      app = await createApp({});
    });

    afterAll(async () => {
      await app.close();
    });

    it('gives no CORS permission to anyone', async () => {
      const response = await request(app.getHttpServer())
        .get('/health')
        .set('Origin', ALLOWED);
      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
  });
});
