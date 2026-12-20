import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class GenerarRecordatoriosBody {
  @IsString()
  @MaxLength(20)
  centroId: string;

  @IsISO8601({ strict: true }, { message: 'fecha debe tener formato AAAA-MM-DD' })
  fecha: string;
}

export class ListarRecordatoriosQuery {
  @IsString()
  @MaxLength(20)
  centroId: string;

  @IsISO8601({ strict: true }, { message: 'fecha debe tener formato AAAA-MM-DD' })
  fecha: string;

  @IsOptional()
  @IsIn(['pendiente', 'enviado'])
  estado?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  pageSize?: number;
}

export class EnviarRecordatorioBody {
  @IsString()
  @MaxLength(20)
  usuarioId: string;
}

export interface GenerarRecordatoriosDto {
  centroId: string;
  fecha: string;
  /** Citas por confirmar que entregó agenda-service. */
  candidatas: number;
  creados: number;
  actualizados: number;
  omitidosPorEnviados: number;
}
