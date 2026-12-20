import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CandidatosQuery, ListarCuposQuery } from '../../application/dto/cupos.dto';
import { ListarCuposUseCase } from '../../application/use-cases/listar-cupos.use-case';
import { ObtenerCandidatosUseCase } from '../../application/use-cases/obtener-candidatos.use-case';

@ApiTags('cupos')
@Controller('cupos')
export class CuposController {
  constructor(
    private readonly listarCupos: ListarCuposUseCase,
    private readonly obtenerCandidatos: ObtenerCandidatosUseCase,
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
}
