import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { createBffApp } from './support/test-app';

describe('HU-0 · contexto de arranque (servicios de mentira)', () => {
  let app: INestApplication;
  let agenda: Awaited<ReturnType<typeof startFakeUpstream>>;
  let notif: Awaited<ReturnType<typeof startFakeUpstream>>;

  beforeAll(async () => {
    agenda = await startFakeUpstream((c) => {
      if (c.url === '/api/v1/usuarios') return { body: [{ id: 'USR-01', rol: 'secretaria' }] };
      if (c.url === '/api/v1/catalogos/centros') return { body: [{ id: 'CEN-01' }] };
      if (c.url === '/api/v1/catalogos/especialidades') return { body: [{ codigo: 3, nombre: 'Cardiología' }] };
      if (c.url === '/api/v1/catalogos/ahora') return { body: { ahora: '2026-12-16T12:00:00', fecha: '2026-12-16' } };
      if (c.url === '/health/live') return { body: { status: 'ok' } };
    });
    notif = await startFakeUpstream((c) => (c.url === '/health/live' ? { body: { status: 'ok' } } : undefined));
    app = await createBffApp({ agenda: agenda.url, notificaciones: notif.url });
  });
  afterAll(async () => {
    await app.close();
    await notif.close();
  });

  it('una sola llamada trae usuarios, centros, especialidades y la hora del centro', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/v1/catalogos/contexto').expect(200);
    expect(body).toEqual({
      usuarios: [{ id: 'USR-01', rol: 'secretaria' }],
      centros: [{ id: 'CEN-01' }],
      especialidades: [{ codigo: 3, nombre: 'Cardiología' }],
      ahora: { ahora: '2026-12-16T12:00:00', fecha: '2026-12-16' },
    });
  });

  it('propaga el id de la petición al servicio y lo devuelve a la interfaz', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/catalogos/contexto').set('x-request-id', 'req-123').expect(200);
    expect(res.headers['x-request-id']).toBe('req-123');
    expect(agenda.calls.at(-1)?.headers['x-request-id']).toBe('req-123');
  });

  it('health: live siempre; ready solo si los dos servicios responden', async () => {
    await request(app.getHttpServer()).get('/health/live').expect(200);
    const ready = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(ready.body.details).toEqual({ 'agenda-service': 'up', 'notificaciones-service': 'up' });
  });

  it('si agenda-service deja de estar disponible responde 503 sin filtrar detalles internos', async () => {
    await agenda.close();
    const res = await request(app.getHttpServer()).get('/api/v1/catalogos/contexto').expect(503);
    expect(res.body).toMatchObject({ code: 'SERVICIO_NO_DISPONIBLE', servicio: 'agenda-service' });
    expect(JSON.stringify(res.body)).not.toContain('127.0.0.1');
    await request(app.getHttpServer()).get('/health/ready').expect(503);
  });
});
