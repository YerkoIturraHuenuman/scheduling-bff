import { Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { EmitsChange } from '@/shared/infrastructure/interceptors/emits-change.decorator';
import { CandidatesQuery, ListSlotsQuery } from '../../application/dto/slots.dto';
import { ManageOffersUseCase } from '../../application/use-cases/manage-offers.use-case';
import { ListSlotsUseCase } from '../../application/use-cases/list-slots.use-case';
import { GetCandidatesUseCase } from '../../application/use-cases/get-candidates.use-case';

@ApiTags('slots')
@ApiBearerAuth()
@Controller('slots')
export class SlotsController {
  constructor(
    private readonly listSlots: ListSlotsUseCase,
    private readonly getCandidates: GetCandidatesUseCase,
    private readonly offers: ManageOffersUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Released slots of the center' })
  list(@Query() query: ListSlotsQuery) {
    return this.listSlots.execute(query);
  }

  @Get(':id/candidates')
  @ApiOperation({ summary: 'Who to offer the slot to first and why' })
  candidates(@Param('id', ParseIntPipe) id: number, @Query() query: CandidatesQuery) {
    return this.getCandidates.execute(id, query.limit);
  }

  @EmitsChange({
    type: 'slot.offered',
    data: (res, req) => ({ slotId: Number(req.params.id), patientId: res?.patientId }),
  })
  @Post(':id/offers')
  @ApiOperation({ summary: 'Offers the slot to the first eligible person who has not received it yet' })
  offer(@Param('id', ParseIntPipe) id: number) {
    return this.offers.offer(id);
  }

  @Get(':id/offers')
  @ApiOperation({ summary: 'Offer history of the slot: to whom, when and what they answered' })
  history(@Param('id', ParseIntPipe) id: number) {
    return this.offers.history(id);
  }
}
