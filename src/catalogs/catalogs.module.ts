import { Module } from '@nestjs/common';
import { GetAppContextUseCase } from './application/use-cases/get-context.use-case';
import { CatalogsServicePort } from './domain/ports/catalogs-service.port';
import { CatalogsController } from './infrastructure/controllers/catalogs.controller';
import { CatalogsSchedulingService } from './infrastructure/services/scheduling-service-catalogs';

@Module({
  controllers: [CatalogsController],
  providers: [GetAppContextUseCase, { provide: CatalogsServicePort, useClass: CatalogsSchedulingService }],
})
export class CatalogsModule {}
