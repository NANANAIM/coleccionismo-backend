import { ApiProperty } from '@nestjs/swagger';
import type { ComponentState, HealthReport } from '../domain/health-report.js';

export class HealthResponseDto implements HealthReport {
  @ApiProperty({ enum: ['ok', 'error'], example: 'ok' })
  readonly status: 'ok' | 'error';

  @ApiProperty({ enum: ['up', 'down'], example: 'up' })
  readonly database: ComponentState;
}
