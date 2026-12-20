import { Module } from '@nestjs/common';
import { CambiarEstadoCitaUseCase } from './application/use-cases/cambiar-estado-cita.use-case';
import { ObtenerAgendaUseCase } from './application/use-cases/obtener-agenda.use-case';
import { AgendaServicePort } from './domain/ports/agenda-service.port';
import { CitasController } from './infrastructure/controllers/citas.controller';
import { AgendaController } from './infrastructure/controllers/agenda.controller';
import { AgendaHttpService } from './infrastructure/services/agenda-http.service';

@Module({
  controllers: [AgendaController, CitasController],
  providers: [ObtenerAgendaUseCase, CambiarEstadoCitaUseCase, { provide: AgendaServicePort, useClass: AgendaHttpService }],
})
export class AgendaModule {}
