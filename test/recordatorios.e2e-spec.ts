import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { createBffApp } from './support/test-app';

const cita = (n: number) => ({ citaId: `CIT-${n}`, pacienteId: `PAC-${n}`, inasistencias90d: n % 3 });

describe('Recordatorios priorizados: el BFF orquesta agenda → notificaciones (servicios de mentira)', () => {
  let app: INestApplication;
  let agenda: Awaited<ReturnType<typeof startFakeUpstream>>;
  let notif: Awaited<ReturnType<typeof startFakeUpstream>>;
  let candidatas: unknown[] = [];
  let notifResponde: { status: number; body: unknown } | null = null;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    agenda = await startFakeUpstream((c) => (c.url.startsWith('/api/v1/recordatorios/candidatas') ? { body: candidatas } : undefined));
    notif = await startFakeUpstream((c) => {
      if (notifResponde) return notifResponde;
      if (c.url === '/api/v1/recordatorios/generar') return { body: { recibidos: c.body.citas.length, creados: c.body.citas.length, actualizados: 0, omitidosPorEnviados: 0 } };
      if (c.url.startsWith('/api/v1/recordatorios?')) return { body: { items: [{ id: 1, posicion: 1 }], total: 1 } };
      if (c.url.endsWith('/enviar')) return { body: { id: 1, estado: 'enviado', enviadoPor: c.body.usuarioId } };
    });
    app = await createBffApp({ agenda: agenda.url, notificaciones: notif.url });
  });
  afterAll(async () => {
    await app.close();
    await agenda.close();
    await notif.close();
  });
  beforeEach(() => {
    agenda.calls.splice(0);
    notif.calls.splice(0);
    notifResponde = null;
  });

  it('generar: toma las candidatas de agenda y las entrega a notificaciones', async () => {
    candidatas = [cita(1), cita(2)];
    const { body } = await http().post('/api/v1/recordatorios/generar').send({ centroId: 'CEN-01', fecha: '2026-12-17' }).expect(200);
    expect(body).toEqual({ centroId: 'CEN-01', fecha: '2026-12-17', candidatas: 2, creados: 2, actualizados: 0, omitidosPorEnviados: 0 });
    expect(agenda.calls[0].url).toBe('/api/v1/recordatorios/candidatas?centroId=CEN-01&fecha=2026-12-17');
    expect(notif.calls[0].body).toMatchObject({ centroId: 'CEN-01', citas: [{ citaId: 'CIT-1' }, { citaId: 'CIT-2' }] });
  });

  it('generar: sin citas por confirmar no llama a notificaciones (rechazaría una lista vacía)', async () => {
    candidatas = [];
    const { body } = await http().post('/api/v1/recordatorios/generar').send({ centroId: 'CEN-01', fecha: '2026-12-17' }).expect(200);
    expect(body).toMatchObject({ candidatas: 0, creados: 0 });
    expect(notif.calls).toHaveLength(0);
  });

  it('generar: parte la entrega en lotes de 500 y suma los resultados', async () => {
    candidatas = Array.from({ length: 1200 }, (_, i) => cita(i));
    const { body } = await http().post('/api/v1/recordatorios/generar').send({ centroId: 'CEN-01', fecha: '2026-12-17' }).expect(200);
    expect(notif.calls.map((c) => c.body.citas.length)).toEqual([500, 500, 200]);
    expect(body).toMatchObject({ candidatas: 1200, creados: 1200 });
  });

  it('listar: entrega la cola tal como viene ordenada de notificaciones, con sus filtros', async () => {
    const { body } = await http().get('/api/v1/recordatorios?centroId=CEN-01&fecha=2026-12-17&estado=pendiente&page=1&pageSize=50').expect(200);
    expect(body.items[0].posicion).toBe(1);
    expect(notif.calls[0].url).toBe('/api/v1/recordatorios?centroId=CEN-01&fecha=2026-12-17&estado=pendiente&page=1&pageSize=50');
  });

  it('enviar: pasa quién lo envía; el 409 de «ya enviado» llega con su código', async () => {
    const ok = await http().post('/api/v1/recordatorios/1/enviar').send({ usuarioId: 'USR-01' }).expect(200);
    expect(ok.body).toMatchObject({ estado: 'enviado', enviadoPor: 'USR-01' });

    notifResponde = { status: 409, body: { statusCode: 409, code: 'RECORDATORIO_YA_ENVIADO', message: 'ya enviado' } };
    const dup = await http().post('/api/v1/recordatorios/1/enviar').send({ usuarioId: 'USR-01' }).expect(409);
    expect(dup.body.code).toBe('RECORDATORIO_YA_ENVIADO');
  });

  it('valida la entrada antes de llamar a ningún servicio', async () => {
    await http().post('/api/v1/recordatorios/generar').send({ centroId: 'CEN-01' }).expect(400);
    await http().get('/api/v1/recordatorios?centroId=CEN-01&fecha=hoy').expect(400);
    await http().post('/api/v1/recordatorios/x/enviar').send({ usuarioId: 'USR-01' }).expect(400);
    await http().post('/api/v1/recordatorios/1/enviar').send({}).expect(400);
    expect(agenda.calls).toHaveLength(0);
    expect(notif.calls).toHaveLength(0);
  });

  it('generar: si notificaciones falla, el error se informa sin filtrar detalles', async () => {
    candidatas = [cita(1)];
    notifResponde = { status: 500, body: { detalle: 'stack interno' } };
    const res = await http().post('/api/v1/recordatorios/generar').send({ centroId: 'CEN-01', fecha: '2026-12-17' }).expect(502);
    expect(res.body).toMatchObject({ code: 'SERVICIO_CON_ERROR', servicio: 'notificaciones-service' });
    expect(JSON.stringify(res.body)).not.toContain('stack interno');
  });

  it('generar: si agenda-service deja de responder, no se llama a notificaciones', async () => {
    await agenda.close();
    await http().post('/api/v1/recordatorios/generar').send({ centroId: 'CEN-01', fecha: '2026-12-17' }).expect(503);
    expect(notif.calls).toHaveLength(0);
  });
});
