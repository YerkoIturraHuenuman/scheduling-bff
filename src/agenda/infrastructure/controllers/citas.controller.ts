import { Body, Controller, HttpCode, Param, Patch } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CambiarEstadoBody } from '../../application/dto/cambiar-estado.body';
import { CambiarEstadoCitaUseCase } from '../../application/use-cases/cambiar-estado-cita.use-case';

@ApiTags('citas')
@Controller('citas')
export class CitasController {
  constructor(private readonly cambiarEstado: CambiarEstadoCitaUseCase) {}

  @Patch(':id/estado')
  @HttpCode(200)
  @ApiOperation({ summary: 'Registra llegó, no asistió o canceló. Si la cancelación libera un cupo, lo devuelve.' })
  cambiar(@Param('id') id: string, @Body() body: CambiarEstadoBody) {
    return this.cambiarEstado.execute(id, body);
  }
}
