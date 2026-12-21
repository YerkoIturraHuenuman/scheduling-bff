import { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { lastValueFrom, of } from 'rxjs';
import { EventBusPort } from '../../application/ports/event-bus.port';
import { ACTOR_REQUEST_KEY } from '../constants/token.constants';
import { EmitsChangeInterceptor } from './emits-change.interceptor';

const actor = { sub: 'USR-01', name: 'Camila', role: 'secretary', centerId: 'CEN-01' };

const build = (options: unknown, withActor = true) => {
  const bus = { publish: jest.fn() } as unknown as EventBusPort;
  const reflector = { get: () => options } as unknown as Reflector;
  const request = { params: { id: 'CIT-1' }, [ACTOR_REQUEST_KEY]: withActor ? actor : undefined };
  const context = { getHandler: () => undefined, switchToHttp: () => ({ getRequest: () => request }) } as unknown as ExecutionContext;
  const next = { handle: () => of({ ok: true }) } as CallHandler;
  return { interceptor: new EmitsChangeInterceptor(reflector, bus), bus, context, next };
};

describe('EmitsChangeInterceptor', () => {
  it('publishes a change event after a successful response', async () => {
    const { interceptor, bus, context, next } = build({ type: 'appointment.status_changed', data: (_r: unknown, req: any) => ({ id: req.params.id }) });
    expect(await lastValueFrom(interceptor.intercept(context, next))).toEqual({ ok: true });
    expect(bus.publish).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'appointment.status_changed', centerId: 'CEN-01', actor: { id: 'USR-01', name: 'Camila' }, data: { id: 'CIT-1' } }),
    );
  });

  it('does nothing on handlers without the decorator', async () => {
    const { interceptor, bus, context, next } = build(undefined);
    await lastValueFrom(interceptor.intercept(context, next));
    expect(bus.publish).not.toHaveBeenCalled();
  });

  it('does not publish without an actor', async () => {
    const { interceptor, bus, context, next } = build({ type: 'slot.offered', data: () => ({}) }, false);
    await lastValueFrom(interceptor.intercept(context, next));
    expect(bus.publish).not.toHaveBeenCalled();
  });
});
