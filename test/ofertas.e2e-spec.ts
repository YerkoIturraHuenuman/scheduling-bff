import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { createBffApp } from './support/test-app';

describe('HU-4 · ofertas (servicios de mentira)', () => {
  let app: INestApplication;
  let agenda: Awaited<ReturnType<typeof startFakeUpstream>>;
  let siguiente: { status: number; body: unknown } = { status: 200, body: {} };
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    agenda = await startFakeUpstream((c) => {
      if (c.method === 'POST') return siguiente;
      if (c.url === '/api/v1/cupos/7/ofertas') return { body: [{ id: 1, orden: 1, pacienteId: 'PAC-022', respuesta: 'rechaza' }, { id: 2, orden: 2, pacienteId: 'PAC-014', respuesta: 'pendiente' }] };
    });
    app = await createBffApp({ agenda: agenda.url, notificaciones: agenda.url });
  });
  afterAll(async () => {
    await app.close();
    await agenda.close();
  });
  beforeEach(() => agenda.calls.splice(0));

  it('ofrece el cupo y entrega la oferta creada', async () => {
    siguiente = { status: 201, body: { id: 1, pacienteId: 'PAC-022', orden: 1 } };
    const { body } = await http().post('/api/v1/cupos/7/ofertas').send({ usuarioId: 'USR-01' }).expect(201);
    expect(body.pacienteId).toBe('PAC-022');
    expect(agenda.calls[0]).toMatchObject({ method: 'POST', url: '/api/v1/cupos/7/ofertas', body: { usuarioId: 'USR-01' } });
  });

  it('CA2: al rechazar, el servicio pasa a la siguiente y el BFF entrega ambas ofertas', async () => {
    siguiente = { status: 200, body: { oferta: { id: 1, respuesta: 'rechaza' }, siguiente: { id: 2, pacienteId: 'PAC-014' } } };
    const { body } = await http().post('/api/v1/ofertas/1/respuesta').send({ respuesta: 'rechaza', usuarioId: 'USR-01' }).expect(200);
    expect(body.siguiente.pacienteId).toBe('PAC-014');
    const hist = await http().get('/api/v1/cupos/7/ofertas').expect(200);
    expect(hist.body).toHaveLength(2);
  });

  it('R5: no existe forma de borrar ni editar una oferta desde el BFF', async () => {
    await http().delete('/api/v1/ofertas/1').expect(404);
    await http().patch('/api/v1/ofertas/1').send({ respuesta: 'acepta' }).expect(404);
    await http().delete('/api/v1/cupos/7/ofertas').expect(404);
  });

  it('el conflicto de negocio del servicio (409) llega con su código', async () => {
    siguiente = { status: 409, body: { statusCode: 409, code: 'OFERTA_YA_RESPONDIDA', message: 'ya respondida' } };
    const res = await http().post('/api/v1/ofertas/1/respuesta').send({ respuesta: 'acepta', usuarioId: 'USR-01' }).expect(409);
    expect(res.body.code).toBe('OFERTA_YA_RESPONDIDA');
  });

  it('valida respuesta, usuario e ids antes de llamar al servicio', async () => {
    await http().post('/api/v1/ofertas/1/respuesta').send({ respuesta: 'quizas', usuarioId: 'USR-01' }).expect(400);
    await http().post('/api/v1/ofertas/1/respuesta').send({ respuesta: 'acepta' }).expect(400);
    await http().post('/api/v1/ofertas/x/respuesta').send({ respuesta: 'acepta', usuarioId: 'USR-01' }).expect(400);
    await http().post('/api/v1/cupos/7/ofertas').send({}).expect(400);
    expect(agenda.calls).toHaveLength(0);
  });

  it('una oferta no se reintenta sola si el servicio falla', async () => {
    siguiente = { status: 503, body: {} };
    await http().post('/api/v1/cupos/7/ofertas').send({ usuarioId: 'USR-01' }).expect(502);
    expect(agenda.calls).toHaveLength(1);
  });
});
