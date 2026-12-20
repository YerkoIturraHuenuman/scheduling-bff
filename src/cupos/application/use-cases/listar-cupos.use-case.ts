import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { CuposServicePort } from '../../domain/ports/cupos-service.port';
import { ListarCuposQuery } from '../dto/cupos.dto';

@Injectable()
export class ListarCuposUseCase {
  constructor(private readonly cupos: CuposServicePort) {}
  execute(q: ListarCuposQuery): Promise<Json[]> {
    return this.cupos.listar(q);
  }
}
