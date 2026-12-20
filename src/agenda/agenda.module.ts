import { Module } from '@nestjs/common';
import { ObtenerAgendaUseCase } from './application/use-cases/obtener-agenda.use-case';
import { AgendaServicePort } from './domain/ports/agenda-service.port';
import { AgendaController } from './infrastructure/controllers/agenda.controller';
import { AgendaHttpService } from './infrastructure/services/agenda-http.service';

@Module({
  controllers: [AgendaController],
  providers: [ObtenerAgendaUseCase, { provide: AgendaServicePort, useClass: AgendaHttpService }],
})
export class AgendaModule {}
