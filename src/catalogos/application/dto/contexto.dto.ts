import { Json } from '@/shared/application/dto/json';

/** Todo lo que la interfaz necesita para arrancar, en una sola llamada. */
export interface ContextoDto {
  usuarios: Json[];
  centros: Json[];
  especialidades: Json[];
  /** Hora del centro según el servidor; con reloj simulado es la fecha de referencia. */
  ahora: { ahora: string; fecha: string };
}
