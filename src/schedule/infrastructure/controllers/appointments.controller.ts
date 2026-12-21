import { Body, Controller, HttpCode, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EmitsChange } from '@/shared/infrastructure/interceptors/emits-change.decorator';
import { ChangeStatusBody } from '../../application/dto/change-status.body';
import { ChangeAppointmentStatusUseCase } from '../../application/use-cases/change-appointment-status.use-case';

@ApiTags('appointments')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly changeStatus: ChangeAppointmentStatusUseCase) {}

  @EmitsChange({
    type: 'appointment.status_changed',
    data: (res, req) => ({ appointmentId: req.params.id, status: res.appointment?.status, slotReleased: Boolean(res.releasedSlot), releasedSlotId: res.releasedSlot?.id, releasedSlotStartsAt: res.releasedSlot?.startsAt }),
  })
  @Patch(':id/status')
  @HttpCode(200)
  @ApiOperation({ summary: 'Records arrived, no-show or cancelled. If the cancellation releases a slot, it returns it.' })
  change(@Param('id') id: string, @Body() body: ChangeStatusBody) {
    return this.changeStatus.execute(id, body);
  }
}
