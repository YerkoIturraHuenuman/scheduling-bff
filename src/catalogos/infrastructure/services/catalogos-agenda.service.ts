import { Inject, Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AGENDA_CLIENT } from '@/shared/infrastructure/http/http.module';
import { UpstreamClient } from '@/shared/infrastructure/http/upstream-client';
import { CatalogosServicePort } from '../../domain/ports/catalogos-service.port';

@Injectable()
export class CatalogosAgendaService extends CatalogosServicePort {
  constructor(@Inject(AGENDA_CLIENT) private readonly agenda: UpstreamClient) {
    super();
  }
  usuarios() {
    return this.agenda.get<Json[]>('/api/v1/usuarios');
  }
  centros() {
    return this.agenda.get<Json[]>('/api/v1/catalogos/centros');
  }
  especialidades() {
    return this.agenda.get<Json[]>('/api/v1/catalogos/especialidades');
  }
  ahora() {
    return this.agenda.get<{ ahora: string; fecha: string }>('/api/v1/catalogos/ahora');
  }
}
