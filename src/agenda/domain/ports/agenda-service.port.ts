import { Json } from '@/shared/application/dto/json';

export abstract class AgendaServicePort {
  abstract agendaDelDia(filtro: { fecha: string; centroId: string; profesionalId?: string }): Promise<Json>;
}
