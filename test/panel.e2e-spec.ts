import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { createBffApp } from './support/test-app';

const PERIODO = 'centroId=CEN-01&desde=2026-12-16&hasta=2026-12-18';

describe('HU-5 · panel de la jefa (servicios de mentira)', () => {
  let app: INestApplication;
  let agenda: Awaited<ReturnType<typeof startFakeUpstream>>;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    agenda = await startFakeUpstream((c) => {
      if (c.url === '/api/v1/usuarios') return { body: [{ id: 'USR-01', rol: 'secretaria' }, { id: 'USR-03', rol: 'jefa' }] };
      if (c.url.startsWith('/api/v1/panel/resumen')) return { body: { cuposLiberados: 4, cuposRecuperados: 1, tasaRecuperacion: 0.25 } };
      if (c.url.startsWith('/api/v1/panel/ofertas')) return { body: { items: [{ id: 1 }], total: 1, page: 1, pageSize: 20 } };
    });
    app = await createBffApp({ agenda: agenda.url, notificaciones: agenda.url });
  });
  afterAll(async () => {
    await app.close();
    await agenda.close();
  });
  beforeEach(() => agenda.calls.splice(0));

  it('la jefa ve el resumen del período', async () => {
    const { body } = await http().get(`/api/v1/panel/resumen?${PERIODO}`).set('x-usuario-id', 'USR-03').expect(200);
    expect(body).toMatchObject({ cuposLiberados: 4, cuposRecuperados: 1 });
    expect(agenda.calls.at(-1)?.url).toBe(`/api/v1/panel/resumen?${PERIODO}`);
  });

  it('la jefa ve el historial de ofertas, con filtro y paginación', async () => {
    const { body } = await http().get(`/api/v1/panel/ofertas?${PERIODO}&respuesta=rechaza&page=1&pageSize=20`).set('x-usuario-id', 'USR-03').expect(200);
    expect(body.total).toBe(1);
    expect(agenda.calls.at(-1)?.url).toContain('respuesta=rechaza');
  });

  it('una secretaria no ve el panel: 403 y no se consulta el servicio del panel', async () => {
    const res = await http().get(`/api/v1/panel/resumen?${PERIODO}`).set('x-usuario-id', 'USR-01').expect(403);
    expect(res.body.code).toBe('ACCESO_SOLO_JEFA');
    expect(agenda.calls.some((c) => c.url.startsWith('/api/v1/panel'))).toBe(false);
  });

  it('sin usuario o con usuario desconocido tampoco entra', async () => {
    await http().get(`/api/v1/panel/resumen?${PERIODO}`).expect(403);
    await http().get(`/api/v1/panel/ofertas?${PERIODO}`).set('x-usuario-id', 'USR-99').expect(403);
  });

  it('valida el período antes de nada', async () => {
    await http().get('/api/v1/panel/resumen?centroId=CEN-01&desde=ayer&hasta=2026-12-18').set('x-usuario-id', 'USR-03').expect(400);
    await http().get(`/api/v1/panel/ofertas?${PERIODO}&pageSize=1000`).set('x-usuario-id', 'USR-03').expect(400);
    expect(agenda.calls).toHaveLength(0);
  });
});
