import { Module } from '@nestjs/common';
import { ChangeAppointmentStatusUseCase } from './application/use-cases/change-appointment-status.use-case';
import { GetScheduleUseCase } from './application/use-cases/get-schedule.use-case';
import { SchedulingServicePort } from './domain/ports/scheduling-service.port';
import { AppointmentsController } from './infrastructure/controllers/appointments.controller';
import { ScheduleController } from './infrastructure/controllers/schedule.controller';
import { SchedulingHttpService } from './infrastructure/services/scheduling-http.service';

@Module({
  controllers: [ScheduleController, AppointmentsController],
  providers: [GetScheduleUseCase, ChangeAppointmentStatusUseCase, { provide: SchedulingServicePort, useClass: SchedulingHttpService }],
})
export class ScheduleModule {}
