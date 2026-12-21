import { Injectable } from '@nestjs/common';
import { AppointmentsToRemindPort } from '../../domain/ports/appointments-to-remind.port';
import { NotificationsServicePort } from '../../domain/ports/notifications-service.port';
import { GenerateRemindersBody, GenerateRemindersDto } from '../dto/reminders.dto';
import { BATCH_SIZE } from '../constants/generate-reminders.use-case.constants';

@Injectable()
export class GenerateRemindersUseCase {
  constructor(
    private readonly origin: AppointmentsToRemindPort,
    private readonly notifications: NotificationsServicePort,
  ) {}

  async execute(body: GenerateRemindersBody): Promise<GenerateRemindersDto> {
    const appointments = await this.origin.candidates(body.centerId, body.date);
    const total = { created: 0, updated: 0, skippedBySent: 0 };

    for (let i = 0; i < appointments.length; i += BATCH_SIZE) {
      const r = await this.notifications.generate(body.centerId, appointments.slice(i, i + BATCH_SIZE));
      total.created += r.created ?? 0;
      total.updated += r.updated ?? 0;
      total.skippedBySent += r.skippedBySent ?? 0;
    }
    return { centerId: body.centerId, date: body.date, candidates: appointments.length, ...total };
  }
}
