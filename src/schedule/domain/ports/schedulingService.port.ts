import { Json } from '@/shared/application/dto/json';

export abstract class SchedulingServicePort {
  abstract dailySchedule(filter: {
    date: string;
    centerId: string;
    professionalId?: string;
    status?: string;
    cursor?: string;
    limit?: number;
  }): Promise<Json>;
  abstract openSlots(centerId: string): Promise<Json[]>;
  abstract changeStatus(appointmentId: string, change: { status: string }): Promise<Json>;
}
