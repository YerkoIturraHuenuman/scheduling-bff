import { Json } from '@/shared/application/dto/json';

export abstract class CuposServicePort {
  abstract listar(filtro: { centroId: string; estado?: string }): Promise<Json[]>;
  abstract candidatos(cupoId: number, limite?: number): Promise<Json>;
  abstract ofrecer(cupoId: number, usuarioId: string): Promise<Json>;
  abstract historialOfertas(cupoId: number): Promise<Json[]>;
  abstract registrarRespuesta(ofertaId: number, datos: { respuesta: string; usuarioId: string }): Promise<Json>;
}
