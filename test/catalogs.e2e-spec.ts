import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { authorizedClient, createBffApp } from './support/test-app';

describe('US-0 · startup context (fake services)', () => {
  let app: INestApplication;
  let schedule: Awaited<ReturnType<typeof startFakeUpstream>>;
  let notif: Awaited<ReturnType<typeof startFakeUpstream>>;

  beforeAll(async () => {
    schedule = await startFakeUpstream((c) => {
      if (c.url === '/api/v1/users') return { body: [{ id: 'USR-01', role: 'secretary' }] };
      if (c.url === '/api/v1/catalogs/centers') return { body: [{ id: 'CEN-01' }] };
      if (c.url === '/api/v1/catalogs/specialties') return { body: [{ code: 3, name: 'Cardiología' }] };
      if (c.url === '/api/v1/catalogs/now') return { body: { now: '2026-12-16T12:00:00', date: '2026-12-16' } };
      if (c.url === '/health/live') return { body: { status: 'ok' } };
    });
    notif = await startFakeUpstream((c) => (c.url === '/health/live' ? { body: { status: 'ok' } } : undefined));
    app = await createBffApp({ schedule: schedule.url, notifications: notif.url });
  });
  afterAll(async () => {
    await app.close();
    await notif.close();
  });

  it('a single call brings users, centers, specialties and the center time', async () => {
    const { body } = await authorizedClient(app).get('/api/v1/catalogs/context').expect(200);
    expect(body).toEqual({
      users: [{ id: 'USR-01', role: 'secretary' }],
      centers: [{ id: 'CEN-01' }],
      specialties: [{ code: 3, name: 'Cardiología' }],
      now: { now: '2026-12-16T12:00:00', date: '2026-12-16' },
    });
  });

  it('propagates the request id to the service and returns it to the interface', async () => {
    const res = await authorizedClient(app).get('/api/v1/catalogs/context').set('x-request-id', 'req-123').expect(200);
    expect(res.headers['x-request-id']).toBe('req-123');
    expect(schedule.calls.at(-1)?.headers['x-request-id']).toBe('req-123');
  });

  it('health: live always; ready only if both services respond', async () => {
    await request(app.getHttpServer()).get('/health/live').expect(200);
    const ready = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(ready.body.details).toEqual({ 'scheduling-service': 'up', 'notifications-service': 'up' });
  });

  it('if scheduling-service becomes unavailable it answers 503 without leaking internal details', async () => {
    await schedule.close();
    const res = await authorizedClient(app).get('/api/v1/catalogs/context').expect(503);
    expect(res.body).toMatchObject({ code: 'SERVICE_NOT_AVAILABLE', service: 'scheduling-service' });
    expect(JSON.stringify(res.body)).not.toContain('127.0.0.1');
    await request(app.getHttpServer()).get('/health/ready').expect(503);
  });
});
