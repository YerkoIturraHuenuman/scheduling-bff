import { Json } from '@/shared/application/dto/json';

/** Origen de los datos: agenda-service sabe qué citas faltan por confirmar y cuánto riesgo tiene cada persona. */
export abstract class CitasARecordarPort {
  abstract candidatas(centroId: string, fecha: string): Promise<Json[]>;
}
