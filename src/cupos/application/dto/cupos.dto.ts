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

export class OfrecerCupoBody {
  /** Quién ofrece (la secretaria elegida en la interfaz). */
  @IsString()
  @MaxLength(20)
  usuarioId: string;
}

export class RegistrarRespuestaBody {
  @IsIn(['acepta', 'rechaza', 'no_contesta'], { message: 'respuesta debe ser una de: acepta, rechaza, no_contesta' })
  respuesta: string;

  @IsString()
  @MaxLength(20)
  usuarioId: string;
}
