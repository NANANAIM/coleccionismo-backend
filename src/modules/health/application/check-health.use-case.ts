import {
  evaluateHealth,
  type ComponentState,
  type HealthReport,
} from '../domain/health-report.js';
import type { DatabasePing } from './database-ping.js';

const DEFAULT_TIMEOUT_MS = 3000;

export class CheckHealth {
  constructor(
    private readonly databasePing: DatabasePing,
    private readonly timeoutMs = DEFAULT_TIMEOUT_MS,
  ) {}

  async execute(): Promise<HealthReport> {
    return evaluateHealth(await this.databaseState());
  }

  private async databaseState(): Promise<ComponentState> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error('database ping timed out'));
      }, this.timeoutMs);
    });
    try {
      await Promise.race([this.databasePing.ping(), timeout]);
      return 'up';
    } catch {
      return 'down';
    } finally {
      clearTimeout(timer);
    }
  }
}
