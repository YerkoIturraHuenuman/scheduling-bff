import { Json } from '@/shared/application/dto/json';

/** Destino: notificaciones-service es dueño de la cola de recordatorios y de su orden. */
export abstract class NotificacionesServicePort {
  abstract generar(centroId: string, citas: Json[]): Promise<Json>;
  abstract listar(filtro: { centroId: string; fecha: string; estado?: string; page?: number; pageSize?: number }): Promise<Json>;
  abstract enviar(recordatorioId: number, usuarioId: string): Promise<Json>;
}
