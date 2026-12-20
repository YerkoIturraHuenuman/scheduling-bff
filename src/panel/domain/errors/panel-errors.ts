/** El panel es solo para la jefa del centro. Se traduce a 403 con el `kind` que entiende el filtro. */
export class AccesoSoloJefaError extends Error {
  readonly kind = 'forbidden' as const;
  readonly code = 'ACCESO_SOLO_JEFA';
  constructor() {
    super('El panel de recuperación es solo para la jefa del centro.');
  }
}
