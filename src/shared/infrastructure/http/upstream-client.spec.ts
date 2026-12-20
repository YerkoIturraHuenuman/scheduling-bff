import { startFakeUpstream } from '../../../../test/support/fake-upstream';
import { UpstreamClient, UpstreamError } from './upstream-client';

describe('UpstreamClient', () => {
  const abiertos: Array<() => Promise<void>> = [];
  afterEach(async () => {
    await Promise.all(abiertos.splice(0).map((c) => c()));
  });
  const levantar = async (handler: Parameters<typeof startFakeUpstream>[0]) => {
    const f = await startFakeUpstream(handler);
    abiertos.push(f.close);
    return f;
  };
  const cliente = (url: string, retries = 2, timeoutMs = 300) => new UpstreamClient('agenda-service', url, { retries, timeoutMs });

  it('lee JSON y manda los parámetros de consulta, omitiendo los vacíos', async () => {
    const f = await levantar(() => ({ body: { ok: true } }));
    await expect(cliente(f.url).get('/api/v1/agenda', { fecha: '2026-12-16', profesionalId: undefined, x: '' })).resolves.toEqual({ ok: true });
    expect(f.calls[0].url).toBe('/api/v1/agenda?fecha=2026-12-16');
  });

  it('un GET que falla con 503 se reintenta y termina bien', async () => {
    let n = 0;
    const f = await levantar(() => (++n < 3 ? { status: 503, body: {} } : { body: { ok: n } }));
    await expect(cliente(f.url).get('/x')).resolves.toEqual({ ok: 3 });
    expect(f.calls).toHaveLength(3);
  });

  it('una escritura nunca se reintenta sola', async () => {
    const f = await levantar(() => ({ status: 503, body: {} }));
    await expect(cliente(f.url).post('/x', { a: 1 })).rejects.toMatchObject({ causa: 'respuesta', status: 503 });
    expect(f.calls).toHaveLength(1);
  });

  it('un 4xx no se reintenta y conserva el cuerpo del servicio', async () => {
    const f = await levantar(() => ({ status: 422, body: { code: 'TRANSICION_INVALIDA' } }));
    await expect(cliente(f.url).get('/x')).rejects.toMatchObject({ status: 422, body: { code: 'TRANSICION_INVALIDA' } });
    expect(f.calls).toHaveLength(1);
  });

  it('si el servicio tarda más que el tiempo límite falla como timeout', async () => {
    const f = await levantar(() => ({ body: {}, delayMs: 400 }));
    await expect(cliente(f.url, 0, 100).get('/x')).rejects.toMatchObject({ causa: 'timeout' });
  });

  it('si el servicio no existe falla como error de red', async () => {
    const error = (await cliente('http://127.0.0.1:9', 0).get('/x').catch((e: unknown) => e)) as UpstreamError;
    expect(error).toBeInstanceOf(UpstreamError);
    expect(error.causa).toBe('red');
  });

  it('propaga el cuerpo de las escrituras como JSON', async () => {
    const f = await levantar(() => ({ body: { id: 1 } }));
    await cliente(f.url).post('/x', { estado: 'cancelada' });
    expect(f.calls[0]).toMatchObject({ method: 'POST', body: { estado: 'cancelada' } });
    expect(f.calls[0].headers['content-type']).toBe('application/json');
  });
});
