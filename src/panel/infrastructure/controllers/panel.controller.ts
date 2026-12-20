import { Controller, Get, Headers, Query } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HistorialOfertasQuery, PanelQuery } from '../../application/dto/panel.dto';
import { ConsultarPanelUseCase } from '../../application/use-cases/consultar-panel.use-case';

@ApiTags('panel')
@ApiHeader({ name: 'x-usuario-id', description: 'Usuario que consulta; debe ser la jefa del centro' })
@Controller('panel')
export class PanelController {
  constructor(private readonly panel: ConsultarPanelUseCase) {}

  @Get('resumen')
  @ApiOperation({ summary: 'Cupos liberados, recuperados y tasa de recuperación del período' })
  resumen(@Headers('x-usuario-id') usuarioId: string | undefined, @Query() query: PanelQuery) {
    return this.panel.resumen(usuarioId, query);
  }

  @Get('ofertas')
  @ApiOperation({ summary: 'Historial de ofertas del período, paginado' })
  ofertas(@Headers('x-usuario-id') usuarioId: string | undefined, @Query() query: HistorialOfertasQuery) {
    return this.panel.historial(usuarioId, query);
  }
}
