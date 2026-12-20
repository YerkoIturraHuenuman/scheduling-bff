import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { EnviarRecordatorioBody, GenerarRecordatoriosBody, ListarRecordatoriosQuery } from '../../application/dto/recordatorios.dto';
import { GenerarRecordatoriosUseCase } from '../../application/use-cases/generar-recordatorios.use-case';
import { GestionarRecordatoriosUseCase } from '../../application/use-cases/gestionar-recordatorios.use-case';

@ApiTags('recordatorios')
@Controller('recordatorios')
export class RecordatoriosController {
  constructor(
    private readonly generar: GenerarRecordatoriosUseCase,
    private readonly gestionar: GestionarRecordatoriosUseCase,
  ) {}

  @Post('generar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Arma la cola de recordatorios del día con las citas por confirmar y su riesgo' })
  generarCola(@Body() body: GenerarRecordatoriosBody) {
    return this.generar.execute(body);
  }

  @Get()
  @ApiOperation({ summary: 'Cola de recordatorios, de mayor a menor riesgo de inasistencia' })
  listar(@Query() query: ListarRecordatoriosQuery) {
    return this.gestionar.listar(query);
  }

  @Post(':id/enviar')
  @HttpCode(200)
  @ApiOperation({ summary: 'Envía el recordatorio por el canal (simulado)' })
  enviar(@Param('id', ParseIntPipe) id: number, @Body() body: EnviarRecordatorioBody) {
    return this.gestionar.enviar(id, body.usuarioId);
  }
}
