import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class ListSlotsQuery {
  @IsString()
  @MaxLength(20)
  centerId: string;

  @IsOptional()
  @IsIn(['open', 'recovered'])
  status?: string;
}

export class CandidatesQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class RecordResponseBody {
  @IsIn(['accepted', 'rejected', 'no_answer'], { message: 'response must be one of: accepted, rejected, no_answer' })
  response: string;
}
