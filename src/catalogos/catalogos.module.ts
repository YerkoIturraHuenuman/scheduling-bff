import { Module } from '@nestjs/common';
import { ObtenerContextoUseCase } from './application/use-cases/obtener-contexto.use-case';
import { CatalogosServicePort } from './domain/ports/catalogos-service.port';
import { CatalogosController } from './infrastructure/controllers/catalogos.controller';
import { CatalogosAgendaService } from './infrastructure/services/catalogos-agenda.service';

@Module({
  controllers: [CatalogosController],
  providers: [ObtenerContextoUseCase, { provide: CatalogosServicePort, useClass: CatalogosAgendaService }],
})
export class CatalogosModule {}
