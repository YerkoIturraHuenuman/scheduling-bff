import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CandidatosQuery, ListarCuposQuery, OfrecerCupoBody } from '../../application/dto/cupos.dto';
import { GestionarOfertasUseCase } from '../../application/use-cases/gestionar-ofertas.use-case';
import { ListarCuposUseCase } from '../../application/use-cases/listar-cupos.use-case';
import { ObtenerCandidatosUseCase } from '../../application/use-cases/obtener-candidatos.use-case';

@ApiTags('cupos')
@Controller('cupos')
export class CuposController {
  constructor(
    private readonly listarCupos: ListarCuposUseCase,
    private readonly obtenerCandidatos: ObtenerCandidatosUseCase,
    private readonly ofertas: GestionarOfertasUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Cupos liberados del centro' })
  listar(@Query() query: ListarCuposQuery) {
    return this.listarCupos.execute(query);
  }

  @Get(':id/candidatos')
  @ApiOperation({ summary: 'A quién ofrecer el cupo primero y por qué' })
  candidatos(@Param('id', ParseIntPipe) id: number, @Query() query: CandidatosQuery) {
    return this.obtenerCandidatos.execute(id, query.limite);
  }

  @Post(':id/ofertas')
  @ApiOperation({ summary: 'Ofrece el cupo a la primera persona elegible que aún no lo ha recibido' })
  ofrecer(@Param('id', ParseIntPipe) id: number, @Body() body: OfrecerCupoBody) {
    return this.ofertas.ofrecer(id, body.usuarioId);
  }

  @Get(':id/ofertas')
  @ApiOperation({ summary: 'Historial de ofertas del cupo: a quién, cuándo y qué respondió' })
  historial(@Param('id', ParseIntPipe) id: number) {
    return this.ofertas.historial(id);
  }
}
