import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

const storage = new AsyncLocalStorage<{ requestId: string }>();

/** Id de la petición en curso, para propagarlo a los servicios y poder seguir una petición de punta a punta. */
export function currentRequestId(): string | undefined {
  return storage.getStore()?.requestId;
}

export function requestContextMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.headers['x-request-id'];
  const requestId = typeof incoming === 'string' && incoming.length <= 100 ? incoming : randomUUID();
  req.headers['x-request-id'] = requestId; // pino-http lo toma de aquí
  res.setHeader('x-request-id', requestId);
  storage.run({ requestId }, next);
}
