import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';

export function buildOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Vitivo API')
    .setDescription(
      'API de Vitivo. La app genera su cliente tipado desde aquí.',
    )
    .setVersion('0.0.1')
    .build();
  return SwaggerModule.createDocument(app, config);
}

/**
 * Text written to openapi.json: two-space indentation and a final newline,
 * so the committed file is stable and its diffs are readable.
 */
export function serializeOpenApiDocument(document: OpenAPIObject): string {
  return `${JSON.stringify(document, null, 2)}
`;
}

/** Serves Swagger UI at /docs and the JSON at /docs/json. */
export function setupOpenApi(app: INestApplication): void {
  SwaggerModule.setup('docs', app, () => buildOpenApiDocument(app), {
    jsonDocumentUrl: 'docs/json',
  });
}
