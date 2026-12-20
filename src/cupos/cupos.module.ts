import { Module } from '@nestjs/common';
import { GestionarOfertasUseCase } from './application/use-cases/gestionar-ofertas.use-case';
import { ListarCuposUseCase } from './application/use-cases/listar-cupos.use-case';
import { ObtenerCandidatosUseCase } from './application/use-cases/obtener-candidatos.use-case';
import { CuposServicePort } from './domain/ports/cupos-service.port';
import { OfertasController } from './infrastructure/controllers/ofertas.controller';
import { CuposController } from './infrastructure/controllers/cupos.controller';
import { CuposHttpService } from './infrastructure/services/cupos-http.service';

@Module({
  controllers: [CuposController, OfertasController],
  providers: [ListarCuposUseCase, GestionarOfertasUseCase, ObtenerCandidatosUseCase, { provide: CuposServicePort, useClass: CuposHttpService }],
})
export class CuposModule {}
