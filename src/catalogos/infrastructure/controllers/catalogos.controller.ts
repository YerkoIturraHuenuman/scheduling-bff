import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ObtenerContextoUseCase } from '../../application/use-cases/obtener-contexto.use-case';

@ApiTags('catalogos')
@Controller('catalogos')
export class CatalogosController {
  constructor(private readonly obtenerContexto: ObtenerContextoUseCase) {}

  @Get('contexto')
  @ApiOperation({ summary: 'Usuarios, centros, especialidades y hora del centro para arrancar la interfaz' })
  contexto() {
    return this.obtenerContexto.execute();
  }
}
