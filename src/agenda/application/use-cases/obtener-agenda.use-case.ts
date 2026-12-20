import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AgendaServicePort } from '../../domain/ports/agenda-service.port';
import { ObtenerAgendaQuery } from '../dto/obtener-agenda.query';

@Injectable()
export class ObtenerAgendaUseCase {
  constructor(private readonly agenda: AgendaServicePort) {}

  /** «Ver la agenda del día por profesional y box, con el estado de cada cita.» */
  execute(q: ObtenerAgendaQuery): Promise<Json> {
    return this.agenda.agendaDelDia(q);
  }
}
