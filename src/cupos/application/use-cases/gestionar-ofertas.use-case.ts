import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { CuposServicePort } from '../../domain/ports/cupos-service.port';
import { RegistrarRespuestaBody } from '../dto/cupos.dto';

@Injectable()
export class GestionarOfertasUseCase {
  constructor(private readonly cupos: CuposServicePort) {}

  /** H3/H4: ofrecer el cupo a la persona que corresponde. Orden y elegibilidad (R3, R4) los decide agenda-service. */
  ofrecer(cupoId: number, usuarioId: string): Promise<Json> {
    return this.cupos.ofrecer(cupoId, usuarioId);
  }

  /** H4: registrar acepta / rechaza / no contesta. Si no acepta, el servicio ofrece solo a la siguiente (R5). */
  registrarRespuesta(ofertaId: number, body: RegistrarRespuestaBody): Promise<Json> {
    return this.cupos.registrarRespuesta(ofertaId, { respuesta: body.respuesta, usuarioId: body.usuarioId });
  }

  /** H5: historial de ofertas del cupo. Es de solo lectura: las ofertas no se borran ni se editan (R5). */
  historial(cupoId: number): Promise<Json[]> {
    return this.cupos.historialOfertas(cupoId);
  }
}
