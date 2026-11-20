import { Module } from '@nestjs/common';
import { CheckHealth } from './application/check-health.use-case.js';
import {
  DATABASE_PING,
  type DatabasePing,
} from './application/database-ping.js';
import { DrizzleDatabasePing } from './infrastructure/drizzle-database-ping.js';
import { HealthController } from './presentation/health.controller.js';

@Module({
  controllers: [HealthController],
  providers: [
    { provide: DATABASE_PING, useClass: DrizzleDatabasePing },
    {
      provide: CheckHealth,
      useFactory: (ping: DatabasePing): CheckHealth => new CheckHealth(ping),
      inject: [DATABASE_PING],
    },
  ],
})
export class HealthModule {}
