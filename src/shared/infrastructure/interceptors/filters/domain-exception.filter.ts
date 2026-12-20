import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { UpstreamError } from '../../http/upstream-client';

/**
 * Traduce los fallos a la respuesta que ve la interfaz:
 * - Error de negocio de un servicio (4xx): se entrega tal cual, con su `code` y mensaje.
 * - Servicio caído, lento o con error interno: 503 / 504 / 502, sin filtrar detalles internos.
 */
@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof UpstreamError) {
      if (exception.causa === 'respuesta' && exception.status !== null && exception.status < 500) {
        res.status(exception.status).json(exception.body ?? { statusCode: exception.status });
        return;
      }
      this.logger.error(`${exception.message}`);
      const [status, code, message] =
        exception.causa === 'timeout'
          ? [HttpStatus.GATEWAY_TIMEOUT, 'SERVICIO_LENTO', 'Un servicio interno tardó demasiado en responder. Intenta de nuevo.']
          : exception.causa === 'red'
            ? [HttpStatus.SERVICE_UNAVAILABLE, 'SERVICIO_NO_DISPONIBLE', 'Un servicio interno no está disponible por ahora.']
            : [HttpStatus.BAD_GATEWAY, 'SERVICIO_CON_ERROR', 'Un servicio interno respondió con un error.'];
      res.status(status).json({ statusCode: status, code, message, servicio: exception.servicio });
      return;
    }

    const dominio = exception as { kind?: string; code?: string; message?: string };
    if (dominio?.kind === 'forbidden') {
      res.status(HttpStatus.FORBIDDEN).json({ statusCode: 403, code: dominio.code, message: dominio.message });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message = typeof body === 'string' ? body : (body as any).message;
      res.status(status).json({
        statusCode: status,
        code: status === 400 ? 'SOLICITUD_INVALIDA' : 'ERROR_HTTP',
        message,
        ...(typeof body === 'object' && (body as any).details ? { details: (body as any).details } : {}),
      });
      return;
    }

    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: 500,
      code: 'ERROR_INTERNO',
      message: 'Error interno del servidor',
    });
  }
}
