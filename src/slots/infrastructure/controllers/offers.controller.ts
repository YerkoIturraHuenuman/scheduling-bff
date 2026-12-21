import { Body, Controller, HttpCode, Param, ParseIntPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EmitsChange } from '@/shared/infrastructure/interceptors/emits-change.decorator';
import { RecordResponseBody } from '../../application/dto/slots.dto';
import { ManageOffersUseCase } from '../../application/use-cases/manage-offers.use-case';

@ApiTags('offers')
@ApiBearerAuth()
@Controller('offers')
export class OffersController {
  constructor(private readonly offers: ManageOffersUseCase) {}

  @EmitsChange({
    type: 'offer.responded',
    data: (res, req) => ({ offerId: Number(req.params.id), slotId: res?.offer?.slotId, patientId: res?.offer?.patientId, response: res?.offer?.response, recovered: Boolean(res?.createdAppointment) }),
  })
  @Post(':id/response')
  @HttpCode(200)
  @ApiOperation({ summary: 'Records whether they accepted, rejected or did not answer; if they do not accept, it goes to the next person' })
  response(@Param('id', ParseIntPipe) id: number, @Body() body: RecordResponseBody) {
    return this.offers.recordResponse(id, body);
  }
}
