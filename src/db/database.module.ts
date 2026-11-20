import {
  Global,
  Inject,
  Logger,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type pg from 'pg';
import {
  createDatabase,
  createPool,
  DATABASE,
  DATABASE_POOL,
} from './database.js';
import { readDatabaseUrl } from './database-url.js';

@Global()
@Module({
  providers: [
    {
      provide: DATABASE_POOL,
      useFactory: (): pg.Pool => {
        const logger = new Logger('Database');
        // Log only the code: the error object carries the connection
        // parameters, password included.
        return createPool(readDatabaseUrl(process.env), (error) => {
          const code =
            'code' in error && typeof error.code === 'string'
              ? error.code
              : 'unknown';
          logger.warn(`Conexión inactiva cerrada por PostgreSQL (${code})`);
        });
      },
    },
    {
      provide: DATABASE,
      useFactory: createDatabase,
      inject: [DATABASE_POOL],
    },
  ],
  exports: [DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_POOL) private readonly pool: pg.Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
