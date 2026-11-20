import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DATABASE, type Database } from '../../../db/database.js';
import type { DatabasePing } from '../application/database-ping.js';

@Injectable()
export class DrizzleDatabasePing implements DatabasePing {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async ping(): Promise<void> {
    await this.db.execute(sql`select 1`);
  }
}
