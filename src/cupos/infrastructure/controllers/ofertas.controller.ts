import { Body, Controller, HttpCode, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RegistrarRespuestaBody } from '../../application/dto/cupos.dto';
import { GestionarOfertasUseCase } from '../../application/use-cases/gestionar-ofertas.use-case';

@ApiTags('ofertas')
@Controller('ofertas')
export class OfertasController {
  constructor(private readonly ofertas: GestionarOfertasUseCase) {}

  @Post(':id/respuesta')
  @HttpCode(200)
  @ApiOperation({ summary: 'Registra si aceptó, rechazó o no contestó; si no acepta, pasa a la siguiente persona' })
  respuesta(@Param('id', ParseIntPipe) id: number, @Body() body: RegistrarRespuestaBody) {
    return this.ofertas.registrarRespuesta(id, body);
  }
}
