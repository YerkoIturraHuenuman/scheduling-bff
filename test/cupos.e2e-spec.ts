import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { createBffApp } from './support/test-app';

describe('HU-3 · cupos y candidatos (servicios de mentira)', () => {
  let app: INestApplication;
  let agenda: Awaited<ReturnType<typeof startFakeUpstream>>;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    agenda = await startFakeUpstream((c) => {
      if (c.url.startsWith('/api/v1/cupos/7/candidatos')) {
        return { body: { cupo: { id: 7 }, candidatos: [{ posicion: 1, pacienteId: 'PAC-022', motivo: 'Prioridad Alta' }], totalElegibles: 1, omitidos: [] } };
      }
      if (c.url.startsWith('/api/v1/cupos/999/')) return { status: 404, body: { statusCode: 404, code: 'CUPO_NO_ENCONTRADO', message: 'No existe el cupo 999.' } };
      if (c.url.startsWith('/api/v1/cupos?')) return { body: [{ id: 7, estado: 'abierto' }] };
    });
    app = await createBffApp({ agenda: agenda.url, notificaciones: agenda.url });
  });
  afterAll(async () => {
    await app.close();
    await agenda.close();
  });
  beforeEach(() => agenda.calls.splice(0));

  it('lista los cupos del centro y pasa el filtro de estado', async () => {
    const { body } = await http().get('/api/v1/cupos?centroId=CEN-01&estado=abierto').expect(200);
    expect(body).toEqual([{ id: 7, estado: 'abierto' }]);
    expect(agenda.calls[0].url).toBe('/api/v1/cupos?centroId=CEN-01&estado=abierto');
  });

  it('CA1: entrega los candidatos en el orden y con el motivo que calcula el servicio', async () => {
    const { body } = await http().get('/api/v1/cupos/7/candidatos?limite=3').expect(200);
    expect(body.candidatos[0]).toMatchObject({ pacienteId: 'PAC-022', motivo: 'Prioridad Alta' });
    expect(agenda.calls[0].url).toBe('/api/v1/cupos/7/candidatos?limite=3');
  });

  it('el 404 de negocio del servicio llega con su código', async () => {
    const res = await http().get('/api/v1/cupos/999/candidatos').expect(404);
    expect(res.body.code).toBe('CUPO_NO_ENCONTRADO');
  });

  it('valida parámetros antes de llamar al servicio', async () => {
    await http().get('/api/v1/cupos').expect(400);
    await http().get('/api/v1/cupos?centroId=CEN-01&estado=roto').expect(400);
    await http().get('/api/v1/cupos/abc/candidatos').expect(400);
    await http().get('/api/v1/cupos/7/candidatos?limite=500').expect(400);
    expect(agenda.calls).toHaveLength(0);
  });
});
