import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ObtenerAgendaQuery } from '../../application/dto/obtener-agenda.query';
import { ObtenerAgendaUseCase } from '../../application/use-cases/obtener-agenda.use-case';

@ApiTags('agenda')
@Controller('agenda')
export class AgendaController {
  constructor(private readonly obtenerAgenda: ObtenerAgendaUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Agenda del día por profesional y box, con estado de cada cita y marca de riesgo' })
  obtener(@Query() query: ObtenerAgendaQuery) {
    return this.obtenerAgenda.execute(query);
  }
}
