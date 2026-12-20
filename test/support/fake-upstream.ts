import { createServer, IncomingMessage, Server } from 'node:http';
import { AddressInfo } from 'node:net';

export interface FakeCall {
  method: string;
  url: string;
  headers: IncomingMessage['headers'];
  body: any;
}
export type FakeReply = { status?: number; body?: unknown; delayMs?: number } | undefined;
export type FakeHandler = (call: FakeCall) => FakeReply;

/** Servicio interno de mentira: responde lo que cada prueba le indique y guarda las llamadas recibidas. */
export async function startFakeUpstream(handler: FakeHandler) {
  const calls: FakeCall[] = [];
  const server: Server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString();
      const call: FakeCall = { method: req.method ?? 'GET', url: req.url ?? '/', headers: req.headers, body: raw ? JSON.parse(raw) : undefined };
      calls.push(call);
      const reply = handler(call) ?? { status: 404, body: { statusCode: 404, code: 'NO_MOCK', message: `sin respuesta para ${call.method} ${call.url}` } };
      setTimeout(() => {
        res.statusCode = reply.status ?? 200;
        res.setHeader('content-type', 'application/json');
        res.end(reply.body === undefined ? '' : JSON.stringify(reply.body));
      }, reply.delayMs ?? 0);
    });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    url,
    calls,
    close: () => new Promise<void>((r) => { server.closeAllConnections(); server.close(() => r()); }),
  };
}
