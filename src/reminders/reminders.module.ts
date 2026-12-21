import { Module } from '@nestjs/common';
import { GenerateRemindersUseCase } from './application/use-cases/generate-reminders.use-case';
import { ManageRemindersUseCase } from './application/use-cases/manage-reminders.use-case';
import { AppointmentsToRemindPort } from './domain/ports/appointments-to-remind.port';
import { NotificationsServicePort } from './domain/ports/notifications-service.port';
import { RemindersController } from './infrastructure/controllers/reminders.controller';
import { AppointmentsToRemindHttpService } from './infrastructure/services/appointments-to-remind-http.service';
import { NotificationsHttpService } from './infrastructure/services/notifications-http.service';

@Module({
  controllers: [RemindersController],
  providers: [
    GenerateRemindersUseCase,
    ManageRemindersUseCase,
    { provide: AppointmentsToRemindPort, useClass: AppointmentsToRemindHttpService },
    { provide: NotificationsServicePort, useClass: NotificationsHttpService },
  ],
})
export class RemindersModule {}
