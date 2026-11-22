import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import {
  buildOpenApiDocument,
  serializeOpenApiDocument,
} from '../src/shared/presentation/openapi.js';

// The app generates its typed client from openapi.json. If the code changes
// the API and the file is not regenerated, the client would lie.
describe('openapi.json (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('matches the document the code generates (run `npm run openapi:export`)', () => {
    const committed = readFileSync(
      join(import.meta.dirname, '..', 'openapi.json'),
      'utf8',
    );
    expect(committed).toBe(serializeOpenApiDocument(buildOpenApiDocument(app)));
  });
});
