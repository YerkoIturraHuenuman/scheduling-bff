import { Inject, Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AGENDA_CLIENT } from '@/shared/infrastructure/http/http.module';
import { UpstreamClient } from '@/shared/infrastructure/http/upstream-client';
import { AgendaServicePort } from '../../domain/ports/agenda-service.port';

@Injectable()
export class AgendaHttpService extends AgendaServicePort {
  constructor(@Inject(AGENDA_CLIENT) private readonly agenda: UpstreamClient) {
    super();
  }

  agendaDelDia(filtro: { fecha: string; centroId: string; profesionalId?: string }): Promise<Json> {
    return this.agenda.get<Json>('/api/v1/agenda', filtro);
  }

  cuposAbiertos(centroId: string): Promise<Json[]> {
    return this.agenda.get<Json[]>('/api/v1/cupos', { centroId, estado: 'abierto' });
  }

  cambiarEstado(citaId: string, cambio: { estado: string; usuarioId: string }): Promise<Json> {
    return this.agenda.patch<Json>(`/api/v1/citas/${encodeURIComponent(citaId)}/estado`, cambio);
  }
}
