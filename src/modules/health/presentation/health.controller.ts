import {
  Controller,
  Get,
  Inject,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '../../../shared/presentation/public.decorator.js';
import { CheckHealth } from '../application/check-health.use-case.js';
import type { HealthReport } from '../domain/health-report.js';
import { HealthResponseDto } from './health-response.dto.js';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(@Inject(CheckHealth) private readonly checkHealth: CheckHealth) {}

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Estado de la API',
    description:
      'Público. Lo usa Railway para saber si la instancia está sana.',
  })
  @ApiOkResponse({ type: HealthResponseDto })
  @ApiServiceUnavailableResponse({
    type: HealthResponseDto,
    description: 'La base de datos no responde.',
  })
  async check(): Promise<HealthReport> {
    const report = await this.checkHealth.execute();
    if (report.status !== 'ok') {
      throw new ServiceUnavailableException(report);
    }
    return report;
  }
}
