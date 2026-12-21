import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';
import { storage } from '../../constants/request-context.middleware.constants';

export function currentRequestId(): string | undefined {
  return storage.getStore()?.requestId;
}

export function currentToken(): string | undefined {
  return storage.getStore()?.token;
}

export function rememberToken(token: string): void {
  const store = storage.getStore();
  if (store) store.token = token;
}

export function requestContextMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.headers['x-request-id'];
  const requestId = typeof incoming === 'string' && incoming.length <= 100 ? incoming : randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('x-request-id', requestId);
  storage.run({ requestId }, next);
}
