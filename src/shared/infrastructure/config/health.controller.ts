import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { AGENDA_CLIENT, NOTIFICACIONES_CLIENT } from '../http/http.module';
import { UpstreamClient } from '../http/upstream-client';

@ApiExcludeController()
@Controller('health')
export class HealthController {
  constructor(
    @Inject(AGENDA_CLIENT) private readonly agenda: UpstreamClient,
    @Inject(NOTIFICACIONES_CLIENT) private readonly notificaciones: UpstreamClient,
  ) {}

  /** Liveness: el proceso responde. */
  @Get('live')
  live() {
    return { status: 'ok' };
  }

  /** Readiness: además los dos servicios de los que depende responden. */
  @Get('ready')
  async ready() {
    const [agenda, notificaciones] = await Promise.all([this.agenda.estaVivo(), this.notificaciones.estaVivo()]);
    const detalle = { 'agenda-service': agenda ? 'up' : 'down', 'notificaciones-service': notificaciones ? 'up' : 'down' };
    if (!agenda || !notificaciones) throw new ServiceUnavailableException({ status: 'error', details: detalle });
    return { status: 'ok', details: detalle };
  }
}
