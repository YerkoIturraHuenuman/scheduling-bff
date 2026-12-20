import { Inject, Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AGENDA_CLIENT } from '@/shared/infrastructure/http/http.module';
import { UpstreamClient } from '@/shared/infrastructure/http/upstream-client';
import { CitasARecordarPort } from '../../domain/ports/citas-a-recordar.port';

@Injectable()
export class CitasARecordarHttpService extends CitasARecordarPort {
  constructor(@Inject(AGENDA_CLIENT) private readonly agenda: UpstreamClient) {
    super();
  }
  candidatas(centroId: string, fecha: string): Promise<Json[]> {
    return this.agenda.get<Json[]>('/api/v1/recordatorios/candidatas', { centroId, fecha });
  }
}
