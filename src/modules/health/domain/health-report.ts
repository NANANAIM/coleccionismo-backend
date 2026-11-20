export type ComponentState = 'up' | 'down';

export interface HealthReport {
  readonly status: 'ok' | 'error';
  readonly database: ComponentState;
}

export function evaluateHealth(database: ComponentState): HealthReport {
  return { status: database === 'up' ? 'ok' : 'error', database };
}
