import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { GetScheduleQuery } from '../../application/dto/get-schedule.query';
import { GetScheduleUseCase } from '../../application/use-cases/get-schedule.use-case';

@ApiTags('schedule')
@Controller('schedule')
export class ScheduleController {
  constructor(private readonly getSchedule: GetScheduleUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Daily schedule by professional and room, with each appointment\'s status and risk mark' })
  get(@Query() query: GetScheduleQuery) {
    return this.getSchedule.execute(query);
  }
}
