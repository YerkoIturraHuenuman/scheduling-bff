# scheduling-bff

| | Dev | Contenedor |
|---|---|---|
| Puerto | 3003 | 4002 |

## Cómo ejecutarlo

Requisitos: Node 24 y pnpm.

**Primera vez.** Crea `.env` y genera las claves de sesión:

```bash
pnpm install
pnpm bootstrap
pnpm keys
```

`pnpm keys` genera un par Ed25519: guarda `JWT_PRIVATE_KEY` en el `.env` de este repo y `JWT_PUBLIC_KEY` en los de `../scheduling-service` y `../notifications-service`. Esos dos repos deben tener su `.env` creado (`pnpm bootstrap`).

**Desde la segunda vez:**

```bash
pnpm dev
```

## Scripts disponibles

| Comando | Qué hace |
|---|---|
| `pnpm dev` | `nest start --watch` |
| `pnpm build` / `pnpm start` | Compila a `dist/` y lo ejecuta |
| `pnpm lint` | Revisa tipos (`tsc --noEmit`) |
| `pnpm test` | Pruebas unitarias con cobertura (mínimo 80 %) |
| `pnpm test:e2e` | Pruebas e2e con los servicios simulados |
| `pnpm keys` | Genera y reparte las claves de sesión |

## Ejecutar con Docker

Alternativa a `pnpm dev`: el BFF corre en un contenedor, sin usar Node local. Queda en el puerto 4002.

```bash
docker compose up --build
```

## Variables de entorno

Se validan al arrancar (`.env.example` trae todas). Docs en `/docs` con `SWAGGER_ENABLED=true`.

| Variable | Para qué |
|---|---|
| `PORT`, `NODE_ENV`, `LOG_LEVEL` | servidor y nivel de logs |
| `CORS_ORIGINS` | orígenes permitidos, separados por coma |
| `CORE_SERVICE_URL`, `NOTIFICATIONS_SERVICE_URL` | dirección de los dos servicios |
| `UPSTREAM_TIMEOUT_MS`, `UPSTREAM_RETRIES` | tiempo límite y reintentos; las lecturas reintentan, las escrituras nunca |
| `JWT_PRIVATE_KEY`, `JWT_KEY_ID` | firma del token |
| `JWT_TTL_SECONDS` | vida del token (por defecto 1800) |
| `SWAGGER_ENABLED` | publica `/docs` |

## Autenticación

1. `GET /api/v1/auth/users` (pública): nombre y rol del personal, sin datos de acceso.
2. `POST /api/v1/auth/session {userId, code}` (pública, 10 intentos por minuto): el núcleo comprueba el código contra su hash y el BFF devuelve `{ token, expiresIn, user }`. El token es un JWT EdDSA con `sub`, `name`, `role` y `centerId`.
3. `POST /api/v1/auth/refresh` (con token vigente): entrega un token nuevo y vuelve a leer el usuario; si venció, 401.
4. Las demás rutas piden `Authorization: Bearer`. Quién actúa y la restricción del panel salen del token, no de la petición.

Hacia los otros servicios reenvía el mismo token del usuario. Para listar el personal y validar el código antes del login firma un token de servicio de 60 s (`role: service`), aceptado solo en esas dos rutas. El BFF guarda la clave privada; los otros servicios solo la pública.

## Errores de los servicios

Un 4xx pasa igual. Un tiempo agotado responde 504, una caída 503 y un 5xx 502, sin filtrar detalles.

## Cambios en vivo

`GET /api/v1/events` (SSE, con Bearer) abre una conexión por pestaña. Cada cambio de estado, oferta, respuesta o recordatorio se publica a las demás sesiones del mismo centro. Hay un latido cada 25 s. El bus es en memoria: con una instancia basta; con varias haría falta un canal compartido (Redis u otro).

## Estructura

```
src/
  auth/ schedule/ slots/ reminders/ dashboard/ catalogs/ events/   un módulo por área
    domain/           errores y puertos; no depende de nada
    application/      casos de uso y DTOs; solo depende de domain
    infrastructure/   controladores y clientes HTTP hacia los servicios
  shared/             config, token, guards, interceptores y bus de eventos
test/                 pruebas e2e con servicios simulados
```

Reglas:

- El BFF no tiene base de datos: todo dato viene de `scheduling-service` o `notifications-service`.
- Un módulo no importa carpetas internas de otro; lo compartido sube a `shared/`.
- Las constantes van en carpetas `constants/`, nunca al inicio de un archivo.

## Logs

Un interceptor registra cada request y response, y otro cada error. Los campos `token`, `password`, `authorization` y `cookie` se ocultan, y `code` en los requests.
