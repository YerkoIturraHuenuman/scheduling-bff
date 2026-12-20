import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class ListarCuposQuery {
  @IsString()
  @MaxLength(20)
  centroId: string;

  @IsOptional()
  @IsIn(['abierto', 'recuperado'])
  estado?: string;
}

export class CandidatosQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limite?: number;
}
