import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { CuposServicePort } from '../../domain/ports/cupos-service.port';

@Injectable()
export class ObtenerCandidatosUseCase {
  constructor(private readonly cupos: CuposServicePort) {}

  /** «Cuando se libera un cupo, ver a quién ofrecérselo primero y por qué» (R3, R4 viven en agenda-service). */
  execute(cupoId: number, limite?: number): Promise<Json> {
    return this.cupos.candidatos(cupoId, limite);
  }
}
