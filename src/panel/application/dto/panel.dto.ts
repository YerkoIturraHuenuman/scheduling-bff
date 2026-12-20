import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class PanelQuery {
  @IsString()
  @MaxLength(20)
  centroId: string;

  @IsISO8601({ strict: true }, { message: 'desde debe tener formato AAAA-MM-DD' })
  desde: string;

  @IsISO8601({ strict: true }, { message: 'hasta debe tener formato AAAA-MM-DD' })
  hasta: string;
}

export class HistorialOfertasQuery extends PanelQuery {
  @IsOptional()
  @IsIn(['pendiente', 'acepta', 'rechaza', 'no_contesta'])
  respuesta?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
