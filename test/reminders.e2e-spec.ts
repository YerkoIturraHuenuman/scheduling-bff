import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { authorizedClient, createBffApp } from './support/test-app';

const appointment = (n: number) => ({ appointmentId: `CIT-${n}`, patientId: `PAC-${n}`, noShows90d: n % 3 });

describe('Prioritized reminders: the BFF orchestrates scheduling → notifications (fake services)', () => {
  let app: INestApplication;
  let schedule: Awaited<ReturnType<typeof startFakeUpstream>>;
  let notif: Awaited<ReturnType<typeof startFakeUpstream>>;
  let candidates: unknown[] = [];
  let notifResponds: { status: number; body: unknown } | null = null;
  const http = () => authorizedClient(app, 'secretary');

  beforeAll(async () => {
    schedule = await startFakeUpstream((c) => (c.url.startsWith('/api/v1/reminders/candidates') ? { body: candidates } : undefined));
    notif = await startFakeUpstream((c) => {
      if (notifResponds) return notifResponds;
      if (c.url === '/api/v1/reminders/generate') return { body: { received: c.body.appointments.length, created: c.body.appointments.length, updated: 0, skippedBySent: 0 } };
      if (c.url.startsWith('/api/v1/reminders?')) return { body: { items: [{ id: 1, position: 1 }], total: 1 } };
      if (c.url.endsWith('/send')) return { body: { id: 1, status: 'sent', sentBy: 'USR-01' } };
    });
    app = await createBffApp({ schedule: schedule.url, notifications: notif.url });
  });
  afterAll(async () => {
    await app.close();
    await schedule.close();
    await notif.close();
  });
  beforeEach(() => {
    schedule.calls.splice(0);
    notif.calls.splice(0);
    notifResponds = null;
  });

  it('generate: takes the candidates from scheduling and delivers them to notifications', async () => {
    candidates = [appointment(1), appointment(2)];
    const { body } = await http().post('/api/v1/reminders/generate').send({ centerId: 'CEN-01', date: '2026-12-17' }).expect(200);
    expect(body).toEqual({ centerId: 'CEN-01', date: '2026-12-17', candidates: 2, created: 2, updated: 0, skippedBySent: 0 });
    expect(schedule.calls[0].url).toBe('/api/v1/reminders/candidates?centerId=CEN-01&date=2026-12-17');
    expect(notif.calls[0].body).toMatchObject({ centerId: 'CEN-01', appointments: [{ appointmentId: 'CIT-1' }, { appointmentId: 'CIT-2' }] });
  });

  it('generate: with no appointments to confirm it does not call notifications (it would reject an empty list)', async () => {
    candidates = [];
    const { body } = await http().post('/api/v1/reminders/generate').send({ centerId: 'CEN-01', date: '2026-12-17' }).expect(200);
    expect(body).toMatchObject({ candidates: 0, created: 0 });
    expect(notif.calls).toHaveLength(0);
  });

  it('generate: splits the delivery into batches of 500 and sums the results', async () => {
    candidates = Array.from({ length: 1200 }, (_, i) => appointment(i));
    const { body } = await http().post('/api/v1/reminders/generate').send({ centerId: 'CEN-01', date: '2026-12-17' }).expect(200);
    expect(notif.calls.map((c) => c.body.appointments.length)).toEqual([500, 500, 200]);
    expect(body).toMatchObject({ candidates: 1200, created: 1200 });
  });

  it('list: returns the queue as ordered by notifications, with its filters', async () => {
    const { body } = await http().get('/api/v1/reminders?centerId=CEN-01&date=2026-12-17&status=pending&page=1&pageSize=50').expect(200);
    expect(body.items[0].position).toBe(1);
    expect(notif.calls[0].url).toBe('/api/v1/reminders?centerId=CEN-01&date=2026-12-17&status=pending&page=1&pageSize=50');
  });

  it('send: passes who sends it; the 409 for "already sent" arrives with its code', async () => {
    const ok = await http().post('/api/v1/reminders/1/send').send({}).expect(200);
    expect(ok.body).toMatchObject({ status: 'sent', sentBy: 'USR-01' });

    notifResponds = { status: 409, body: { statusCode: 409, code: 'REMINDER_ALREADY_SENT', message: 'already sent' } };
    const dup = await http().post('/api/v1/reminders/1/send').send({}).expect(409);
    expect(dup.body.code).toBe('REMINDER_ALREADY_SENT');
  });

  it('validates the input before calling any service', async () => {
    await http().post('/api/v1/reminders/generate').send({ centerId: 'CEN-01' }).expect(400);
    await http().get('/api/v1/reminders?centerId=CEN-01&date=today').expect(400);
    await http().post('/api/v1/reminders/x/send').send({}).expect(400);
    expect(schedule.calls).toHaveLength(0);
    expect(notif.calls).toHaveLength(0);
  });

  it('generate: if notifications fails, the error is reported without leaking details', async () => {
    candidates = [appointment(1)];
    notifResponds = { status: 500, body: { detail: 'internal stack' } };
    const res = await http().post('/api/v1/reminders/generate').send({ centerId: 'CEN-01', date: '2026-12-17' }).expect(502);
    expect(res.body).toMatchObject({ code: 'SERVICE_WITH_ERROR', service: 'notifications-service' });
    expect(JSON.stringify(res.body)).not.toContain('internal stack');
  });

  it('generate: if scheduling-service stops responding, notifications is not called', async () => {
    await schedule.close();
    await http().post('/api/v1/reminders/generate').send({ centerId: 'CEN-01', date: '2026-12-17' }).expect(503);
    expect(notif.calls).toHaveLength(0);
  });
});
