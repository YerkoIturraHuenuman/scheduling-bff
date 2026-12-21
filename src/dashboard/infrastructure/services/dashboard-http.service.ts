import { Inject, Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { SCHEDULING_CLIENT } from '@/shared/infrastructure/constants/http.module.constants';
import { UpstreamClient } from '@/shared/infrastructure/http/upstream-client';
import { DashboardServicePort, Period } from '../../domain/ports/dashboard-service.port';

@Injectable()
export class DashboardHttpService extends DashboardServicePort {
  constructor(@Inject(SCHEDULING_CLIENT) private readonly schedule: UpstreamClient) {
    super();
  }

  summary(p: Period): Promise<Json> {
    return this.schedule.get<Json>('/api/v1/dashboard/summary', { ...p });
  }

  lostAppointments(p: Period & { reason: string; search?: string; page?: number; pageSize?: number }): Promise<Json> {
    return this.schedule.get<Json>('/api/v1/dashboard/lost', { ...p });
  }

  offersHistory(p: Period & { response?: string; search?: string; page?: number; pageSize?: number }): Promise<Json> {
    return this.schedule.get<Json>('/api/v1/dashboard/offers', { ...p });
  }
}
