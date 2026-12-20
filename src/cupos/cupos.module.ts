import { Module } from '@nestjs/common';
import { ListarCuposUseCase } from './application/use-cases/listar-cupos.use-case';
import { ObtenerCandidatosUseCase } from './application/use-cases/obtener-candidatos.use-case';
import { CuposServicePort } from './domain/ports/cupos-service.port';
import { CuposController } from './infrastructure/controllers/cupos.controller';
import { CuposHttpService } from './infrastructure/services/cupos-http.service';

@Module({
  controllers: [CuposController],
  providers: [ListarCuposUseCase, ObtenerCandidatosUseCase, { provide: CuposServicePort, useClass: CuposHttpService }],
})
export class CuposModule {}
