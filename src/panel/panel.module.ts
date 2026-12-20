import { Module } from '@nestjs/common';
import { ConsultarPanelUseCase } from './application/use-cases/consultar-panel.use-case';
import { PanelServicePort } from './domain/ports/panel-service.port';
import { PanelController } from './infrastructure/controllers/panel.controller';
import { PanelHttpService } from './infrastructure/services/panel-http.service';

@Module({
  controllers: [PanelController],
  providers: [ConsultarPanelUseCase, { provide: PanelServicePort, useClass: PanelHttpService }],
})
export class PanelModule {}
