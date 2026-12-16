import type { NestExpressApplication } from '@nestjs/platform-express';
import { toNodeHandler } from 'better-auth/node';
import type { NextFunction, Request, Response } from 'express';
import {
  AUTH,
  AUTH_BASE_PATH,
  type Auth,
} from '../infrastructure/better-auth.js';
import { isAllowedAuthPath } from './auth-routes.js';

/**
 * Serves Better Auth's routes on /auth/*. Must run before app.init():
 * Nest registers its JSON body parser during init, and Better Auth needs
 * the unparsed body, so it has to come first in the middleware chain.
 * Only the routes in auth-routes.ts reach Better Auth.
 */
export function mountAuth(app: NestExpressApplication): void {
  const handler = toNodeHandler(app.get<Auth>(AUTH));
  app.use(
    AUTH_BASE_PATH,
    (request: Request, response: Response, next: NextFunction): void => {
      if (!isAllowedAuthPath(request.path)) {
        response.status(404).json({ code: 'not_found' });
        return;
      }
      handler(request, response).catch(next);
    },
  );
}
