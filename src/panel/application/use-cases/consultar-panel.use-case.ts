import { Injectable } from '@nestjs/common';
import { Json } from '@/shared/application/dto/json';
import { AccesoSoloJefaError } from '../../domain/errors/panel-errors';
import { PanelServicePort } from '../../domain/ports/panel-service.port';
import { HistorialOfertasQuery, PanelQuery } from '../dto/panel.dto';

@Injectable()
export class ConsultarPanelUseCase {
  constructor(private readonly panel: PanelServicePort) {}

  /** H5: cupos liberados y recuperados del período. */
  async resumen(usuarioId: string | undefined, q: PanelQuery): Promise<Json> {
    await this.exigirJefa(usuarioId);
    return this.panel.resumen(q);
  }

  /** H5: historial de ofertas del período, paginado. */
  async historial(usuarioId: string | undefined, q: HistorialOfertasQuery): Promise<Json> {
    await this.exigirJefa(usuarioId);
    return this.panel.historialOfertas(q);
  }

  /** Sin login real: la interfaz informa quién actúa y el BFF verifica su rol contra agenda-service. */
  private async exigirJefa(usuarioId: string | undefined): Promise<void> {
    const rol = usuarioId ? await this.panel.rolDe(usuarioId) : null;
    if (rol !== 'jefa') throw new AccesoSoloJefaError();
  }
}
