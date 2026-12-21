import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class CreateSessionBody {
  @IsOptional()
  @IsString()
  @MaxLength(20)
  userId?: string;

  @IsString()
  @Length(4, 32)
  code: string;
}

export interface SessionDto {
  token: string;
  expiresIn: number;
  user: { id: string; name: string; role: string; centerId: string };
}
