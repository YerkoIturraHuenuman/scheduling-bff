import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { TokenPort } from '../../../application/ports/token.port';
import { ACTOR_REQUEST_KEY, BEARER_PREFIX, IS_PUBLIC_KEY } from '../../constants/token.constants';
import { InvalidTokenError } from '../../errors/token-errors';
import { rememberToken } from '../middlewares/request-context.middleware';

@Injectable()
export class BearerAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenPort,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;
    if (typeof header !== 'string' || !header.startsWith(BEARER_PREFIX)) throw new InvalidTokenError();

    const token = header.slice(BEARER_PREFIX.length).trim();
    (request as unknown as Record<string, unknown>)[ACTOR_REQUEST_KEY] = this.tokens.verify(token);
    rememberToken(token);
    return true;
  }
}
