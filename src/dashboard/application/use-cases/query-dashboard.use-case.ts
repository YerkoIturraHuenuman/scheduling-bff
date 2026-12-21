import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { SessionClaims } from '@/shared/application/dto/session-claims';
import { ManagerOnlyAccessError } from '../../domain/errors/dashboard-errors';
import { DashboardServicePort } from '../../domain/ports/dashboard-service.port';
import { LostAppointmentsQuery, OffersHistoryQuery, DashboardQuery } from '../dto/dashboard.dto';

@Injectable()
export class QueryDashboardUseCase {
  constructor(private readonly dashboard: DashboardServicePort) {}

  summary(actor: SessionClaims, q: DashboardQuery): Promise<Json> {
    this.requireManager(actor);
    return this.dashboard.summary(q);
  }

  lost(actor: SessionClaims, q: LostAppointmentsQuery): Promise<Json> {
    this.requireManager(actor);
    return this.dashboard.lostAppointments(q);
  }

  history(actor: SessionClaims, q: OffersHistoryQuery): Promise<Json> {
    this.requireManager(actor);
    return this.dashboard.offersHistory(q);
  }

  private requireManager(actor: SessionClaims): void {
    if (actor.role !== 'manager') throw new ManagerOnlyAccessError();
  }
}
