import { Module } from '@nestjs/common';
import { QueryDashboardUseCase } from './application/use-cases/query-dashboard.use-case';
import { DashboardServicePort } from './domain/ports/dashboard-service.port';
import { DashboardController } from './infrastructure/controllers/dashboard.controller';
import { DashboardHttpService } from './infrastructure/services/dashboard-http.service';

@Module({
  controllers: [DashboardController],
  providers: [QueryDashboardUseCase, { provide: DashboardServicePort, useClass: DashboardHttpService }],
})
export class DashboardModule {}
