import { Inject, Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { SCHEDULING_CLIENT } from '@/shared/infrastructure/constants/http.module.constants';
import { UpstreamClient } from '@/shared/infrastructure/http/upstream-client';
import { SchedulingServicePort } from '../../domain/ports/scheduling-service.port';

@Injectable()
export class SchedulingHttpService extends SchedulingServicePort {
  constructor(@Inject(SCHEDULING_CLIENT) private readonly schedule: UpstreamClient) {
    super();
  }

  dailySchedule(filter: {
    date: string;
    centerId: string;
    professionalId?: string;
    status?: string;
    cursor?: string;
    limit?: number;
  }): Promise<Json> {
    return this.schedule.get<Json>('/api/v1/schedule', filter);
  }

  openSlots(centerId: string): Promise<Json[]> {
    return this.schedule.get<Json[]>('/api/v1/slots', { centerId, status: 'open' });
  }

  changeStatus(appointmentId: string, change: { status: string }): Promise<Json> {
    return this.schedule.patch<Json>(`/api/v1/appointments/${encodeURIComponent(appointmentId)}/status`, change);
  }
}
