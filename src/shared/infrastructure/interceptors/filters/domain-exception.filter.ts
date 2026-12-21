import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { UpstreamError } from '../../http/upstream-client';

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof UpstreamError) {
      if (exception.cause === 'response' && exception.status !== null && exception.status < 500) {
        res.status(exception.status).json(exception.body ?? { statusCode: exception.status });
        return;
      }
      this.logger.error(`${exception.message}`);
      const [status, code, message] =
        exception.cause === 'timeout'
          ? [HttpStatus.GATEWAY_TIMEOUT, 'SLOW_SERVICE', 'El sistema está tardando más de lo normal. Intenta de nuevo en unos segundos.']
          : exception.cause === 'red'
            ? [HttpStatus.SERVICE_UNAVAILABLE, 'SERVICE_NOT_AVAILABLE', 'El sistema no está disponible por un momento. Intenta de nuevo en unos minutos.']
            : [HttpStatus.BAD_GATEWAY, 'SERVICE_WITH_ERROR', 'Tuvimos un problema de nuestro lado. Intenta de nuevo en unos segundos.'];
      res.status(status).json({ statusCode: status, code, message, service: exception.service });
      return;
    }

    const domain = exception as { kind?: string; code?: string; message?: string };
    if (domain?.kind === 'unauthorized') {
      res.status(HttpStatus.UNAUTHORIZED).json({ statusCode: 401, code: domain.code, message: domain.message });
      return;
    }

    if (domain?.kind === 'forbidden') {
      res.status(HttpStatus.FORBIDDEN).json({ statusCode: 403, code: domain.code, message: domain.message });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message = typeof body === 'string' ? body : (body as any).message;
      res.status(status).json({
        statusCode: status,
        code: status === 400 ? 'INVALID_REQUEST' : 'ERROR_HTTP',
        message,
        ...(typeof body === 'object' && (body as any).details ? { details: (body as any).details } : {}),
      });
      return;
    }

    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: 500,
      code: 'ERROR_INTERNAL',
      message: 'Tuvimos un problema de nuestro lado. Intenta de nuevo en unos segundos.',
    });
  }
}
