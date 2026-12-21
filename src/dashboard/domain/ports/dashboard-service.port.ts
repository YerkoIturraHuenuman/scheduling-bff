import { Json } from '@/shared/application/dto/json';

export interface Period {
  centerId: string;
  from: string;
  to: string;
}

export abstract class DashboardServicePort {
  abstract summary(p: Period): Promise<Json>;
  abstract lostAppointments(p: Period & { reason: string; search?: string; page?: number; pageSize?: number }): Promise<Json>;
  abstract offersHistory(p: Period & { response?: string; search?: string; page?: number; pageSize?: number }): Promise<Json>;
}
