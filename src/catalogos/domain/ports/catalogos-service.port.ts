import { Json } from '@/shared/application/dto/json';

export abstract class CatalogosServicePort {
  abstract usuarios(): Promise<Json[]>;
  abstract centros(): Promise<Json[]>;
  abstract especialidades(): Promise<Json[]>;
  abstract ahora(): Promise<{ ahora: string; fecha: string }>;
}
