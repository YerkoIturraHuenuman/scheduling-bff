import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AgendaServicePort } from '../../domain/ports/agenda-service.port';
import { ObtenerAgendaQuery } from '../dto/obtener-agenda.query';

@Injectable()
export class ObtenerAgendaUseCase {
  constructor(private readonly agenda: AgendaServicePort) {}

  /**
   * «Ver la agenda del día por profesional y box, con el estado de cada cita», junto con los cupos
   * liberados que siguen abiertos, para que la secretaria los vea sin otra pantalla.
   * La agenda es imprescindible; si los cupos no cargan, se entrega la agenda con una advertencia.
   */
  async execute(q: ObtenerAgendaQuery): Promise<Json> {
    const [agenda, cupos] = await Promise.allSettled([
      this.agenda.agendaDelDia(q),
      this.agenda.cuposAbiertos(q.centroId),
    ]);
    if (agenda.status === 'rejected') throw agenda.reason;

    return {
      ...agenda.value,
      cuposAbiertos: cupos.status === 'fulfilled' ? cupos.value.filter((c) => c.vigente) : null,
      advertencias: cupos.status === 'fulfilled' ? [] : ['No se pudieron cargar los cupos liberados. Reintenta en unos segundos.'],
    };
  }
}
