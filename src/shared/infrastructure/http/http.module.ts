import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from '../config/env';
import { UpstreamClient } from './upstream-client';

export const AGENDA_CLIENT = Symbol('AGENDA_CLIENT');
export const NOTIFICACIONES_CLIENT = Symbol('NOTIFICACIONES_CLIENT');

const crear = (servicio: string, urlKey: 'AGENDA_SERVICE_URL' | 'NOTIFICACIONES_SERVICE_URL') => ({
  inject: [ConfigService],
  useFactory: (config: ConfigService<Env, true>) =>
    new UpstreamClient(servicio, config.get(urlKey, { infer: true }), {
      timeoutMs: config.get('UPSTREAM_TIMEOUT_MS', { infer: true }),
      retries: config.get('UPSTREAM_RETRIES', { infer: true }),
    }),
});

@Global()
@Module({
  providers: [
    { provide: AGENDA_CLIENT, ...crear('agenda-service', 'AGENDA_SERVICE_URL') },
    { provide: NOTIFICACIONES_CLIENT, ...crear('notificaciones-service', 'NOTIFICACIONES_SERVICE_URL') },
  ],
  exports: [AGENDA_CLIENT, NOTIFICACIONES_CLIENT],
})
export class HttpModule {}
