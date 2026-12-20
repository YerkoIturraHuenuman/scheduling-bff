import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';

/** Levanta el BFF apuntando a los servicios (reales o de mentira) que se indiquen. */
export async function createBffApp(urls: { agenda: string; notificaciones: string }, extra: Record<string, string> = {}): Promise<INestApplication> {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    AGENDA_SERVICE_URL: urls.agenda,
    NOTIFICACIONES_SERVICE_URL: urls.notificaciones,
    UPSTREAM_TIMEOUT_MS: '600',
    UPSTREAM_RETRIES: '2',
    ...extra,
  });
  const { AppModule } = await import('@/app.module');
  const { configureApp } = await import('@/shared/infrastructure/config/configure-app');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}
