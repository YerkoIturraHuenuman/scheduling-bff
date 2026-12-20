import { Injectable } from '@nestjs/common';
import { CatalogosServicePort } from '../../domain/ports/catalogos-service.port';
import { ContextoDto } from '../dto/contexto.dto';

@Injectable()
export class ObtenerContextoUseCase {
  constructor(private readonly catalogos: CatalogosServicePort) {}

  /** Una sola llamada del front reemplaza cuatro; las cuatro lecturas se hacen en paralelo. */
  async execute(): Promise<ContextoDto> {
    const [usuarios, centros, especialidades, ahora] = await Promise.all([
      this.catalogos.usuarios(),
      this.catalogos.centros(),
      this.catalogos.especialidades(),
      this.catalogos.ahora(),
    ]);
    return { usuarios, centros, especialidades, ahora };
  }
}
