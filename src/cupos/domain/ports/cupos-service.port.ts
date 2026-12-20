import { Json } from '@/shared/application/dto/json';

export abstract class CuposServicePort {
  abstract listar(filtro: { centroId: string; estado?: string }): Promise<Json[]>;
  abstract candidatos(cupoId: number, limite?: number): Promise<Json>;
}
