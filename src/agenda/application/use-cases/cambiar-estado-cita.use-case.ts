import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AgendaServicePort } from '../../domain/ports/agenda-service.port';
import { CambiarEstadoBody } from '../dto/cambiar-estado.body';

@Injectable()
export class CambiarEstadoCitaUseCase {
  constructor(private readonly agenda: AgendaServicePort) {}

  /**
   * Las reglas R1 y R2 viven en agenda-service; el BFF no las duplica. Si el cambio no corresponde,
   * el servicio responde 422 TRANSICION_INVALIDA y esa respuesta llega intacta a la interfaz.
   */
  execute(citaId: string, body: CambiarEstadoBody): Promise<Json> {
    return this.agenda.cambiarEstado(citaId, { estado: body.estado, usuarioId: body.usuarioId });
  }
}
