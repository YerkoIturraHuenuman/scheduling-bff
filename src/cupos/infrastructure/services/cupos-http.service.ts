import { Inject, Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AGENDA_CLIENT } from '@/shared/infrastructure/http/http.module';
import { UpstreamClient } from '@/shared/infrastructure/http/upstream-client';
import { CuposServicePort } from '../../domain/ports/cupos-service.port';

@Injectable()
export class CuposHttpService extends CuposServicePort {
  constructor(@Inject(AGENDA_CLIENT) private readonly agenda: UpstreamClient) {
    super();
  }

  listar(filtro: { centroId: string; estado?: string }): Promise<Json[]> {
    return this.agenda.get<Json[]>('/api/v1/cupos', filtro);
  }

  candidatos(cupoId: number, limite?: number): Promise<Json> {
    return this.agenda.get<Json>(`/api/v1/cupos/${cupoId}/candidatos`, { limite });
  }

  ofrecer(cupoId: number, usuarioId: string): Promise<Json> {
    return this.agenda.post<Json>(`/api/v1/cupos/${cupoId}/ofertas`, { usuarioId });
  }

  historialOfertas(cupoId: number): Promise<Json[]> {
    return this.agenda.get<Json[]>(`/api/v1/cupos/${cupoId}/ofertas`);
  }

  registrarRespuesta(ofertaId: number, datos: { respuesta: string; usuarioId: string }): Promise<Json> {
    return this.agenda.post<Json>(`/api/v1/ofertas/${ofertaId}/respuesta`, datos);
  }
}
