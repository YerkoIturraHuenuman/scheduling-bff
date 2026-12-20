import { Injectable } from '@nestjs/common';
import { CitasARecordarPort } from '../../domain/ports/citas-a-recordar.port';
import { NotificacionesServicePort } from '../../domain/ports/notificaciones-service.port';
import { GenerarRecordatoriosBody, GenerarRecordatoriosDto } from '../dto/recordatorios.dto';

/** Notificaciones acepta hasta 2000 citas por llamada; se envía en lotes más chicos. */
const TAMANO_LOTE = 500;

@Injectable()
export class GenerarRecordatoriosUseCase {
  constructor(
    private readonly origen: CitasARecordarPort,
    private readonly notificaciones: NotificacionesServicePort,
  ) {}

  /**
   * Compone los dos servicios: pide a agenda-service las citas por confirmar con su riesgo y las entrega
   * a notificaciones-service, que las ordena. Es idempotente: generar de nuevo actualiza el riesgo de lo
   * pendiente y no toca lo ya enviado.
   */
  async execute(body: GenerarRecordatoriosBody): Promise<GenerarRecordatoriosDto> {
    const citas = await this.origen.candidatas(body.centroId, body.fecha);
    const total = { creados: 0, actualizados: 0, omitidosPorEnviados: 0 };

    for (let i = 0; i < citas.length; i += TAMANO_LOTE) {
      const r = await this.notificaciones.generar(body.centroId, citas.slice(i, i + TAMANO_LOTE));
      total.creados += r.creados ?? 0;
      total.actualizados += r.actualizados ?? 0;
      total.omitidosPorEnviados += r.omitidosPorEnviados ?? 0;
    }
    return { centroId: body.centroId, fecha: body.fecha, candidatas: citas.length, ...total };
  }
}
