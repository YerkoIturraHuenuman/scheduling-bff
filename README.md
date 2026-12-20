# agenda-bff

Backend for Frontend del problema **No-show**. Es el único punto de entrada de la interfaz: compone `agenda-service` y `notificaciones-service`, valida lo que llega y traduce los fallos. **No tiene base de datos** ni reglas de negocio propias.

```
agenda-front ──► agenda-bff ──► agenda-service         (Postgres :5432)
                     └───────► notificaciones-service  (Postgres :5433)
```

## Ejecutar

```bash
pnpm install
cp .env.example .env     # apunta a los servicios en :3001 y :3002
pnpm start:dev           # http://localhost:3003  ·  docs: /docs
pnpm test                # unitarias
pnpm test:e2e            # con servicios de mentira, no necesita Postgres
```

Los otros dos servicios deben estar arriba (`docker compose up -d` en cada uno, ver sus README).

## API (`/api/v1`)

| Historia | Endpoint |
|---|---|
| Arranque | `GET /catalogos/contexto` (usuarios, centros, especialidades y hora del centro en una llamada) |
| H1 | `GET /agenda?fecha&centroId[&profesionalId]` (incluye los cupos abiertos vigentes) |
| H2 | `PATCH /citas/:id/estado` |
| H3 | `GET /cupos`, `GET /cupos/:id/candidatos` |
| H4 | `POST /cupos/:id/ofertas`, `POST /ofertas/:id/respuesta` |
| H5 | `GET /panel/resumen`, `GET /panel/ofertas`, `GET /cupos/:id/ofertas` (solo la jefa en el panel) |
| Extra | `POST /recordatorios/generar`, `GET /recordatorios`, `POST /recordatorios/:id/enviar` |

## Qué hace y qué no

**Hace**: un endpoint por necesidad de pantalla (la agenda trae sus cupos; el arranque trae cuatro catálogos), orquesta `recordatorios/generar` (agenda → notificaciones, en lotes de 500), valida la entrada antes de llamar a nadie, verifica el rol de la jefa y propaga `x-request-id` para seguir una petición de punta a punta.

**No hace**: reglas de transición, de orden de la lista de espera, de riesgo ni de inmutabilidad. Esas viven en `agenda-service`; si las duplicara, tendría dos fuentes de verdad.

## Decisiones

- **Resiliencia**: cada llamada tiene tiempo límite (`UPSTREAM_TIMEOUT_MS`). Las lecturas se reintentan con espera creciente; **las escrituras nunca** (reintentar un «ofrecer cupo» podría ofrecerlo dos veces).
- **Errores**: un error de negocio de un servicio (4xx) llega a la interfaz con su `code` y mensaje; una caída o un 5xx se traduce a `503/504/502` sin exponer URLs ni trazas internas.
- **Degradación**: si fallan los cupos, la agenda igual se entrega con una `advertencia`.
- **Sin login real** (fuera de alcance): la interfaz envía `usuarioId`; el panel exige el header `x-usuario-id` y el BFF comprueba que sea la jefa. Es una barrera de interfaz, no seguridad: en producción iría un token firmado.
- **Mismo estilo que los otros servicios**: módulos hexagonales, puertos abstractos, configuración validada, logs estructurados, helmet, límite de peticiones, health `live`/`ready` (ready exige que los dos servicios respondan), Dockerfile multi-etapa sin root, CI.

## Pruebas

Los e2e levantan servicios HTTP de mentira que responden lo que cada caso necesita: así se prueban timeouts, reintentos, caídas y traducción de errores sin depender de nada externo. Casos de aceptación cubiertos en su borde: CA1 (orden de candidatos), CA2 (rechazo y siguiente), CA4 (transición inválida, 422 intacto).

## Fuera de alcance

Autenticación real, caché, circuit breaker y trazas distribuidas completas (solo se propaga el id de la petición).
