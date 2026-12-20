import { Inject, Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AGENDA_CLIENT } from '@/shared/infrastructure/http/http.module';
import { UpstreamClient } from '@/shared/infrastructure/http/upstream-client';
import { PanelServicePort, Periodo } from '../../domain/ports/panel-service.port';

@Injectable()
export class PanelHttpService extends PanelServicePort {
  constructor(@Inject(AGENDA_CLIENT) private readonly agenda: UpstreamClient) {
    super();
  }

  async rolDe(usuarioId: string): Promise<string | null> {
    const usuarios = await this.agenda.get<Array<{ id: string; rol: string }>>('/api/v1/usuarios');
    return usuarios.find((u) => u.id === usuarioId)?.rol ?? null;
  }

  resumen(p: Periodo): Promise<Json> {
    return this.agenda.get<Json>('/api/v1/panel/resumen', { ...p });
  }

  historialOfertas(p: Periodo & { respuesta?: string; page?: number; pageSize?: number }): Promise<Json> {
    return this.agenda.get<Json>('/api/v1/panel/ofertas', { ...p });
  }
}
