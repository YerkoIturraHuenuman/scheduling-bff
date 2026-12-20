import { Module } from '@nestjs/common';
import { GenerarRecordatoriosUseCase } from './application/use-cases/generar-recordatorios.use-case';
import { GestionarRecordatoriosUseCase } from './application/use-cases/gestionar-recordatorios.use-case';
import { CitasARecordarPort } from './domain/ports/citas-a-recordar.port';
import { NotificacionesServicePort } from './domain/ports/notificaciones-service.port';
import { RecordatoriosController } from './infrastructure/controllers/recordatorios.controller';
import { CitasARecordarHttpService } from './infrastructure/services/citas-a-recordar-http.service';
import { NotificacionesHttpService } from './infrastructure/services/notificaciones-http.service';

@Module({
  controllers: [RecordatoriosController],
  providers: [
    GenerarRecordatoriosUseCase,
    GestionarRecordatoriosUseCase,
    { provide: CitasARecordarPort, useClass: CitasARecordarHttpService },
    { provide: NotificacionesServicePort, useClass: NotificacionesHttpService },
  ],
})
export class RecordatoriosModule {}
