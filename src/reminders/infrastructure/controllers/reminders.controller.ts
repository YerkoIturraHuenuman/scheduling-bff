import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EmitsChange } from '@/shared/infrastructure/interceptors/emits-change.decorator';
import { GenerateRemindersBody, ListRemindersQuery } from '../../application/dto/reminders.dto';
import { GenerateRemindersUseCase } from '../../application/use-cases/generate-reminders.use-case';
import { ManageRemindersUseCase } from '../../application/use-cases/manage-reminders.use-case';

@ApiTags('reminders')
@ApiBearerAuth()
@Controller('reminders')
export class RemindersController {
  constructor(
    private readonly generate: GenerateRemindersUseCase,
    private readonly manage: ManageRemindersUseCase,
  ) {}

  @EmitsChange({ type: 'reminders.generated', data: (_res, req) => ({ date: req.body?.date }) })
  @Post('generate')
  @HttpCode(200)
  @ApiOperation({ summary: 'Builds the day\'s reminder queue with the appointments to confirm and their risk' })
  generateQueue(@Body() body: GenerateRemindersBody) {
    return this.generate.execute(body);
  }

  @Get()
  @ApiOperation({ summary: 'Reminder queue, from highest to lowest no-show risk' })
  list(@Query() query: ListRemindersQuery) {
    return this.manage.list(query);
  }

  @EmitsChange({
    type: 'reminder.sent',
    data: (res, req) => ({ reminderId: Number(req.params.id), patientId: res?.patientId }),
  })
  @Post(':id/send')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sends the reminder through the channel (simulated)' })
  send(@Param('id', ParseIntPipe) id: number) {
    return this.manage.send(id);
  }
}
