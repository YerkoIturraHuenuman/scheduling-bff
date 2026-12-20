import { Json } from '@/shared/application/dto/json';

export interface Periodo {
  centroId: string;
  desde: string;
  hasta: string;
}

export abstract class PanelServicePort {
  abstract rolDe(usuarioId: string): Promise<string | null>;
  abstract resumen(p: Periodo): Promise<Json>;
  abstract historialOfertas(p: Periodo & { respuesta?: string; page?: number; pageSize?: number }): Promise<Json>;
}
