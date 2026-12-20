import { IsIn, IsString, MaxLength } from 'class-validator';

const ESTADOS = ['agendada', 'confirmada', 'llego', 'atendida', 'cancelada', 'no_asistio'];

export class CambiarEstadoBody {
  @IsIn(ESTADOS, { message: `estado debe ser uno de: ${ESTADOS.join(', ')}` })
  estado: string;

  /** Quién registra el cambio (la secretaria elegida en la interfaz). */
  @IsString()
  @MaxLength(20)
  usuarioId: string;
}
