import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { startFakeUpstream } from './support/fake-upstream';
import { createBffApp } from './support/test-app';

const AGENDA = { fecha: '2026-12-16', centroId: 'CEN-01', boxes: [{ box: 'B1', citas: [{ id: 'CIT-1', paciente: { id: 'PAC-052', riesgoInasistencia: true } }] }] };

type Fake = Awaited<ReturnType<typeof startFakeUpstream>>;

describe('HU-1 y HU-2 · agenda y estados (servicios de mentira)', () => {
  let app: INestApplication;
  let agenda: Fake;
  let modoAgenda: 'ok' | 'error' | 'lento' = 'ok';
  let cuposFallan = false;
  const llamadasAgenda = () => agenda.calls.filter((c) => c.url.startsWith('/api/v1/agenda'));
  let respuestaPatch: { status: number; body: unknown } = { status: 200, body: {} };
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    agenda = await startFakeUpstream((c) => {
      if (c.method === 'PATCH') return respuestaPatch;
      if (c.url.startsWith('/api/v1/cupos')) {
        return cuposFallan ? { status: 500, body: {} } : { body: [{ id: 1, vigente: true }, { id: 2, vigente: false }] };
      }
      if (!c.url.startsWith('/api/v1/agenda')) return undefined;
      if (modoAgenda === 'error') return { status: 500, body: { detalle: 'stack interno' } };
      if (modoAgenda === 'lento') return { body: AGENDA, delayMs: 1500 };
      return { body: AGENDA };
    });
    app = await createBffApp({ agenda: agenda.url, notificaciones: agenda.url });
  });
  afterAll(async () => {
    await app.close();
    await agenda.close();
  });
  beforeEach(() => {
    modoAgenda = 'ok';
    cuposFallan = false;
    agenda.calls.splice(0);
  });

  describe('HU-1 · agenda del día', () => {
    it('entrega la agenda del servicio y le pasa los filtros', async () => {
      const { body } = await http().get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01&profesionalId=PROF-01').expect(200);
      expect(body.boxes[0].citas[0].paciente.riesgoInasistencia).toBe(true);
      expect(llamadasAgenda()[0].url).toBe('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01&profesionalId=PROF-01');
    });

    it('suma los cupos liberados que siguen vigentes, sin pedirlos de nuevo al front', async () => {
      const { body } = await http().get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01').expect(200);
      expect(body.cuposAbiertos).toEqual([{ id: 1, vigente: true }]);
      expect(body.advertencias).toEqual([]);
      expect(agenda.calls.find((c) => c.url.startsWith('/api/v1/cupos'))?.url).toBe('/api/v1/cupos?centroId=CEN-01&estado=abierto');
    });

    it('si los cupos no cargan, igual entrega la agenda con una advertencia', async () => {
      cuposFallan = true;
      const { body } = await http().get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01').expect(200);
      expect(body.boxes).toHaveLength(1);
      expect(body.cuposAbiertos).toBeNull();
      expect(body.advertencias[0]).toContain('cupos');
    });

    it('valida la entrada en el borde: ni llega al servicio', async () => {
      await http().get('/api/v1/agenda?fecha=16-12-2026&centroId=CEN-01').expect(400);
      await http().get('/api/v1/agenda?fecha=2026-12-16').expect(400);
      await http().get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01&otro=1').expect(400);
      expect(agenda.calls).toHaveLength(0);
    });

    it('si el servicio falla con 500 responde 502 sin filtrar su detalle interno', async () => {
      modoAgenda = 'error';
      const res = await http().get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01').expect(502);
      expect(res.body.code).toBe('SERVICIO_CON_ERROR');
      expect(JSON.stringify(res.body)).not.toContain('stack interno');
      expect(llamadasAgenda()).toHaveLength(3); // lectura: 1 intento + 2 reintentos
    });

    it('si el servicio es demasiado lento responde 504', async () => {
      modoAgenda = 'lento';
      const res = await http().get('/api/v1/agenda?fecha=2026-12-16&centroId=CEN-01').expect(504);
      expect(res.body.code).toBe('SERVICIO_LENTO');
    });
  });

  describe('HU-2 · cambio de estado de una cita', () => {
    it('cancelar con anticipación devuelve el cupo liberado que informa el servicio', async () => {
      respuestaPatch = { status: 200, body: { cita: { id: 'CIT-0055', estado: 'cancelada' }, cupoLiberado: { id: 1 } } };
      const { body } = await http().patch('/api/v1/citas/CIT-0055/estado').send({ estado: 'cancelada', usuarioId: 'USR-01' }).expect(200);
      expect(body.cupoLiberado.id).toBe(1);
      expect(agenda.calls[0]).toMatchObject({ method: 'PATCH', url: '/api/v1/citas/CIT-0055/estado', body: { estado: 'cancelada', usuarioId: 'USR-01' } });
    });

    it('CA4: el rechazo de negocio del servicio (422) llega intacto, con su código', async () => {
      respuestaPatch = { status: 422, body: { statusCode: 422, code: 'TRANSICION_INVALIDA', message: 'estado final' } };
      const res = await http().patch('/api/v1/citas/CIT-0001/estado').send({ estado: 'no_asistio', usuarioId: 'USR-01' }).expect(422);
      expect(res.body.code).toBe('TRANSICION_INVALIDA');
    });

    it('una escritura que falla no se reintenta sola', async () => {
      respuestaPatch = { status: 503, body: {} };
      await http().patch('/api/v1/citas/CIT-1/estado').send({ estado: 'confirmada', usuarioId: 'USR-01' }).expect(502);
      expect(agenda.calls).toHaveLength(1);
    });

    it('rechaza estados y campos inválidos antes de llamar al servicio', async () => {
      await http().patch('/api/v1/citas/CIT-1/estado').send({ estado: 'volando', usuarioId: 'USR-01' }).expect(400);
      await http().patch('/api/v1/citas/CIT-1/estado').send({ estado: 'cancelada' }).expect(400);
      await http().patch('/api/v1/citas/CIT-1/estado').send({ estado: 'cancelada', usuarioId: 'USR-01', extra: 1 }).expect(400);
      expect(agenda.calls).toHaveLength(0);
    });
  });
});
