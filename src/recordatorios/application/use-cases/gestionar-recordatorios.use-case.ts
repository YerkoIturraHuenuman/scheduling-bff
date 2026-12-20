import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { NotificacionesServicePort } from '../../domain/ports/notificaciones-service.port';
import { ListarRecordatoriosQuery } from '../dto/recordatorios.dto';

@Injectable()
export class GestionarRecordatoriosUseCase {
  constructor(private readonly notificaciones: NotificacionesServicePort) {}

  /** La cola viene ordenada de mayor a menor riesgo; el BFF no la reordena. */
  listar(q: ListarRecordatoriosQuery): Promise<Json> {
    return this.notificaciones.listar(q);
  }

  enviar(recordatorioId: number, usuarioId: string): Promise<Json> {
    return this.notificaciones.enviar(recordatorioId, usuarioId);
  }
}
