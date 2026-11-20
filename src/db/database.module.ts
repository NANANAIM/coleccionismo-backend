import {
  Global,
  Inject,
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
      useFactory: (): pg.Pool => createPool(readDatabaseUrl(process.env)),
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
