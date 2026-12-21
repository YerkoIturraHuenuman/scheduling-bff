import { Module } from '@nestjs/common';
import { ManageOffersUseCase } from './application/use-cases/manage-offers.use-case';
import { ListSlotsUseCase } from './application/use-cases/list-slots.use-case';
import { GetCandidatesUseCase } from './application/use-cases/get-candidates.use-case';
import { SlotsServicePort } from './domain/ports/slots-service.port';
import { OffersController } from './infrastructure/controllers/offers.controller';
import { SlotsController } from './infrastructure/controllers/slots.controller';
import { SlotsHttpService } from './infrastructure/services/slots-http.service';

@Module({
  controllers: [SlotsController, OffersController],
  providers: [ListSlotsUseCase, ManageOffersUseCase, GetCandidatesUseCase, { provide: SlotsServicePort, useClass: SlotsHttpService }],
})
export class SlotsModule {}
