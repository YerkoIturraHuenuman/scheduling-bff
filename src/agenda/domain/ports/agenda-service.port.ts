import { Json } from '@/shared/application/dto/json';

export abstract class AgendaServicePort {
  abstract agendaDelDia(filtro: { fecha: string; centroId: string; profesionalId?: string }): Promise<Json>;
  abstract cuposAbiertos(centroId: string): Promise<Json[]>;
  abstract cambiarEstado(citaId: string, cambio: { estado: string; usuarioId: string }): Promise<Json>;
}
