import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { SchedulingServicePort } from '../../domain/ports/scheduling-service.port';
import { GetScheduleQuery } from '../dto/get-schedule.query';

@Injectable()
export class GetScheduleUseCase {
  constructor(private readonly schedule: SchedulingServicePort) {}

  async execute(q: GetScheduleQuery): Promise<Json> {
    const [schedule, slots] = await Promise.allSettled([
      this.schedule.dailySchedule(q),
      this.schedule.openSlots(q.centerId),
    ]);
    if (schedule.status === 'rejected') throw schedule.reason;

    return {
      ...schedule.value,
      openSlots: slots.status === 'fulfilled' ? slots.value.filter((c) => c.active) : null,
      warnings: slots.status === 'fulfilled' ? [] : ['No se pudieron cargar los cupos liberados. Reintenta en unos segundos.'],
    };
  }
}
