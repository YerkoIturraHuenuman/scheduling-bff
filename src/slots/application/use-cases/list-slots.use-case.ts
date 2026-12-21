import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { SlotsServicePort } from '../../domain/ports/slots-service.port';
import { ListSlotsQuery } from '../dto/slots.dto';

@Injectable()
export class ListSlotsUseCase {
  constructor(private readonly slots: SlotsServicePort) {}
  execute(q: ListSlotsQuery): Promise<Json[]> {
    return this.slots.list(q);
  }
}
