import { Json } from '@/shared/application/dto/json';

export abstract class SlotsServicePort {
  abstract list(filter: { centerId: string; status?: string }): Promise<Json[]>;
  abstract candidates(slotId: number, limit?: number): Promise<Json>;
  abstract offer(slotId: number): Promise<Json>;
  abstract offersHistory(slotId: number): Promise<Json[]>;
  abstract recordResponse(offerId: number, data: { response: string }): Promise<Json>;
}
