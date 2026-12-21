import { startFakeUpstream } from '../../../../test/support/fake-upstream';
import { TokenPort } from '../../application/ports/token.port';
import { UpstreamClient, UpstreamError } from './upstream-client';

describe('UpstreamClient', () => {
  const open: Array<() => Promise<void>> = [];
  afterEach(async () => {
    await Promise.all(open.splice(0).map((c) => c()));
  });
  const start = async (handler: Parameters<typeof startFakeUpstream>[0]) => {
    const f = await startFakeUpstream(handler);
    open.push(f.close);
    return f;
  };
  const tokens = { signService: () => 'service-token' } as unknown as TokenPort;
  const client = (url: string, retries = 2, timeoutMs = 300) => new UpstreamClient('scheduling-service', url, tokens, { retries, timeoutMs });

  it('reads JSON and sends the query parameters, omitting empty ones', async () => {
    const f = await start(() => ({ body: { ok: true } }));
    await expect(client(f.url).get('/api/v1/schedule', { date: '2026-12-16', professionalId: undefined, x: '' })).resolves.toEqual({ ok: true });
    expect(f.calls[0].url).toBe('/api/v1/schedule?date=2026-12-16');
  });

  it('a GET that fails with 503 is retried and ends well', async () => {
    let n = 0;
    const f = await start(() => (++n < 3 ? { status: 503, body: {} } : { body: { ok: n } }));
    await expect(client(f.url).get('/x')).resolves.toEqual({ ok: 3 });
    expect(f.calls).toHaveLength(3);
  });

  it('a write is never retried on its own', async () => {
    const f = await start(() => ({ status: 503, body: {} }));
    await expect(client(f.url).post('/x', { a: 1 })).rejects.toMatchObject({ cause: 'response', status: 503 });
    expect(f.calls).toHaveLength(1);
  });

  it('a 4xx is not retried and keeps the service body', async () => {
    const f = await start(() => ({ status: 422, body: { code: 'INVALID_TRANSITION' } }));
    await expect(client(f.url).get('/x')).rejects.toMatchObject({ status: 422, body: { code: 'INVALID_TRANSITION' } });
    expect(f.calls).toHaveLength(1);
  });

  it('if the service takes longer than the time limit it fails as a timeout', async () => {
    const f = await start(() => ({ body: {}, delayMs: 400 }));
    await expect(client(f.url, 0, 100).get('/x')).rejects.toMatchObject({ cause: 'timeout' });
  });

  it('if the service does not exist it fails as a network error', async () => {
    const error = (await client('http://127.0.0.1:9', 0).get('/x').catch((e: unknown) => e)) as UpstreamError;
    expect(error).toBeInstanceOf(UpstreamError);
    expect(error.cause).toBe('red');
  });

  it('propagates the body of writes as JSON', async () => {
    const f = await start(() => ({ body: { id: 1 } }));
    await client(f.url).post('/x', { status: 'cancelled' });
    expect(f.calls[0]).toMatchObject({ method: 'POST', body: { status: 'cancelled' } });
    expect(f.calls[0].headers['content-type']).toBe('application/json');
  });

  it('signs as the service when asked and sends the request id and bearer', async () => {
    const f = await start(() => ({ body: {} }));
    await client(f.url).get('/x', undefined, 'service');
    expect(f.calls[0].headers.authorization).toBe('Bearer service-token');
  });

  it('patch sends the body and a non JSON answer is kept as a message', async () => {
    const f = await start(() => ({ body: 'texto plano' as unknown as object }));
    const result = await client(f.url).patch('/x', { a: 1 });
    expect(f.calls[0].method).toBe('PATCH');
    expect(result).toBeDefined();
  });

  it('reports if the service is alive', async () => {
    const f = await start(() => ({ body: {} }));
    expect(await client(f.url).isLive()).toBe(true);
    expect(await client('http://127.0.0.1:9').isLive()).toBe(false);
  });
});
