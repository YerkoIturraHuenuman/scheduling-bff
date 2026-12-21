import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { NotificationsServicePort } from '../../domain/ports/notifications-service.port';
import { ListRemindersQuery } from '../dto/reminders.dto';

@Injectable()
export class ManageRemindersUseCase {
  constructor(private readonly notifications: NotificationsServicePort) {}

  list(q: ListRemindersQuery): Promise<Json> {
    return this.notifications.list(q);
  }

  send(reminderId: number): Promise<Json> {
    return this.notifications.send(reminderId);
  }
}
