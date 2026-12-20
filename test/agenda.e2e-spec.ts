import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { createBffApp } from './support/test-app';

const AGENDA = { fecha: '2026-12-16', centroId: 'CEN-01', boxes: [{ box: 'B1', citas: [{ id: 'CIT-1', paciente: { id: 'PAC-052', riesgoInasistencia: true } }] }] };

describe('HU-1 · agenda del día (servicios de mentira)', () => {
  let app: INestApplication;
  let agenda: Awaited<ReturnType<typeof startFakeUpstream>>;
  let modo: 'ok' | 'error' | 'lento' = 'ok';

  beforeAll(async () => {
    agenda = await startFakeUpstream((c) => {
      if (!c.url.startsWith('/api/v1/agenda')) return undefined;
      if (modo === 'error') return { status: 500, body: { detalle: 'stack interno' } };
      if (modo === 'lento') return { body: AGENDA, delayMs: 1500 };
      return { body: AGENDA };
    });
    app = await createBffApp({ agenda: agenda.url, notificaciones: agenda.url });
  });
  afterAll(async () => {
    await app.close();
    await agenda.close();
  });
  beforeEach(() => {
    modo = 'ok';
    agenda.calls.length = 0;
  });

  it('entrega la agenda del servicio y le pasa los filtros', async () => {
    const { body } = await request(app.getHttpServer()).get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01&profesionalId=PROF-01').expect(200);
    expect(body.boxes[0].citas[0].paciente.riesgoInasistencia).toBe(true);
    expect(agenda.calls[0].url).toBe('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01&profesionalId=PROF-01');
  });

  it('valida la entrada en el borde: ni llega al servicio', async () => {
    await request(app.getHttpServer()).get('/api/v1/agenda?fecha=16-12-2026&centroId=CEN-01').expect(400);
    await request(app.getHttpServer()).get('/api/v1/agenda?fecha=2026-12-16').expect(400);
    await request(app.getHttpServer()).get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01&otro=1').expect(400);
    expect(agenda.calls).toHaveLength(0);
  });

  it('si el servicio falla con 500 responde 502 sin filtrar su detalle interno', async () => {
    modo = 'error';
    const res = await request(app.getHttpServer()).get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01').expect(502);
    expect(res.body.code).toBe('SERVICIO_CON_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('stack interno');
    expect(agenda.calls).toHaveLength(3); // lectura: 1 intento + 2 reintentos
  });

  it('si el servicio es demasiado lento responde 504', async () => {
    modo = 'lento';
    const res = await request(app.getHttpServer()).get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01').expect(504);
    expect(res.body.code).toBe('SERVICIO_LENTO');
  });
});
