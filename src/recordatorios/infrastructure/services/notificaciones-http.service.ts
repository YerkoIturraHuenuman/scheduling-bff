import { Inject, Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { NOTIFICACIONES_CLIENT } from '@/shared/infrastructure/http/http.module';
import { UpstreamClient } from '@/shared/infrastructure/http/upstream-client';
import { NotificacionesServicePort } from '../../domain/ports/notificaciones-service.port';

@Injectable()
export class NotificacionesHttpService extends NotificacionesServicePort {
  constructor(@Inject(NOTIFICACIONES_CLIENT) private readonly notificaciones: UpstreamClient) {
    super();
  }
  generar(centroId: string, citas: Json[]): Promise<Json> {
    return this.notificaciones.post<Json>('/api/v1/recordatorios/generar', { centroId, citas });
  }
  listar(filtro: { centroId: string; fecha: string; estado?: string; page?: number; pageSize?: number }): Promise<Json> {
    return this.notificaciones.get<Json>('/api/v1/recordatorios', { ...filtro });
  }
  enviar(recordatorioId: number, usuarioId: string): Promise<Json> {
    return this.notificaciones.post<Json>(`/api/v1/recordatorios/${recordatorioId}/enviar`, { usuarioId });
  }
}
