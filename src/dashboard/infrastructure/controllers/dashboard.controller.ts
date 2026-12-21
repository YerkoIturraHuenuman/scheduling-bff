import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionClaims } from '@/shared/application/dto/session-claims';
import { CurrentActor } from '@/shared/infrastructure/interceptors/guards/current-actor.decorator';
import { LostAppointmentsQuery, OffersHistoryQuery, DashboardQuery } from '../../application/dto/dashboard.dto';
import { QueryDashboardUseCase } from '../../application/use-cases/query-dashboard.use-case';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: QueryDashboardUseCase) {}

  @Get('summary')
  @ApiOperation({ summary: 'Released and recovered slots and recovery rate for the period' })
  summary(@CurrentActor() actor: SessionClaims, @Query() query: DashboardQuery) {
    return this.dashboard.summary(actor, query);
  }

  @Get('lost')
  @ApiOperation({ summary: 'Appointments behind one reason for lost hours' })
  lost(@CurrentActor() actor: SessionClaims, @Query() query: LostAppointmentsQuery) {
    return this.dashboard.lost(actor, query);
  }

  @Get('offers')
  @ApiOperation({ summary: 'Offer history for the period, paginated' })
  offers(@CurrentActor() actor: SessionClaims, @Query() query: OffersHistoryQuery) {
    return this.dashboard.history(actor, query);
  }
}
