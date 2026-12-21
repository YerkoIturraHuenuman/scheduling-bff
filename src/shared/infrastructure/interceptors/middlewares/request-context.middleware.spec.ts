import { NextFunction, Request, Response } from 'express';
import { currentRequestId, currentToken, rememberToken, requestContextMiddleware } from './request-context.middleware';

const run = (incoming?: unknown) => {
  const req = { headers: { 'x-request-id': incoming } } as unknown as Request;
  const res = { setHeader: jest.fn() } as unknown as Response;
  let seen: { id?: string; token?: string } = {};
  const next: NextFunction = () => {
    rememberToken('t1');
    seen = { id: currentRequestId(), token: currentToken() };
  };
  requestContextMiddleware(req, res, next);
  return { req, res, seen };
};

describe('requestContextMiddleware', () => {
  it('keeps a valid incoming request id', () => {
    const { res, seen } = run('abc-123');
    expect(seen).toEqual({ id: 'abc-123', token: 't1' });
    expect(res.setHeader).toHaveBeenCalledWith('x-request-id', 'abc-123');
  });

  it('creates an id when it is missing or too long', () => {
    expect(run().seen.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(run('x'.repeat(101)).seen.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('has no context outside a request', () => {
    rememberToken('ignored');
    expect(currentRequestId()).toBeUndefined();
    expect(currentToken()).toBeUndefined();
  });
});
