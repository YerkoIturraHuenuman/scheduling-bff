# scheduling-bff

Único punto de entrada del front. **No tiene base de datos**: inicia sesión, valida el token en cada petición y compone las llamadas a `scheduling-service` y `notifications-service`.

## Cómo ejecutarlo

```bash
pnpm install
pnpm bootstrap   # primera vez: .env
pnpm keys        # genera las claves de sesión y las guarda en los .env
pnpm dev         # cada vez que se inicia
```

Queda en http://localhost:3003 (docs en `/docs`, con autenticación Bearer). El contenedor escucha en el puerto 4002.

```bash
pnpm test
pnpm test:e2e
```

`pnpm test` corre las pruebas unitarias con cobertura y falla si casos de uso, guardias, filtros y servicios bajan de 80 % (líneas, ramas, funciones y sentencias). Controladores y servicios HTTP no cuentan en ese número: los cubre `pnpm test:e2e` con servicios simulados.

## Autenticación

1. `GET /api/v1/auth/users` (pública) lista nombre y rol del personal registrado, sin ningún dato de acceso.
2. `POST /api/v1/auth/session {userId, code}` (pública, 10 intentos por minuto) pide al núcleo comprobar el código de personal contra su hash y devuelve `{ token, expiresIn, user }`. El token es un JWT EdDSA (Ed25519) firmado con `JWT_PRIVATE_KEY`, válido por `JWT_TTL_SECONDS` (por defecto 30 min), con `sub`, `name`, `role` y `centerId`.
3. `POST /api/v1/auth/refresh` (con token vigente) entrega un token nuevo y vuelve a leer el usuario y su rol; si el token venció responde 401.
4. Todas las demás rutas piden `Authorization: Bearer <token>`. Quien actúa en cada cambio (estados, ofertas, recordatorios) y la restricción del panel solo para la jefatura salen de los datos del token, no de la petición.

## Llamadas a los otros servicios

El BFF reenvía a cada servicio el mismo token del usuario (`Authorization: Bearer`). Para listar el personal y validar el código antes del login firma un token de servicio de 60 s, aceptado solo en esas dos rutas. No hay claves compartidas: el BFF guarda la clave privada (`JWT_PRIVATE_KEY`, `JWT_KEY_ID`) y los otros servicios solo la pública.

| Variable | Significado |
|---|---|
| `CORE_SERVICE_URL`, `NOTIFICATIONS_SERVICE_URL` | URL de scheduling-service y notifications-service |
| `UPSTREAM_TIMEOUT_MS`, `UPSTREAM_RETRIES` | tiempo límite y reintentos de lecturas; las escrituras nunca se reintentan |


Las fallas de los servicios se traducen: un 4xx pasa tal cual, un tiempo agotado responde 504, una caída 503 y un 5xx 502, sin filtrar detalles.

## Cambios en vivo

`GET /api/v1/events` (Server-Sent Events, con Bearer) mantiene una sola conexión abierta por pestaña. Cada cambio de estado, oferta, respuesta o recordatorio que pasa por el BFF se publica a las demás sesiones del mismo centro; el front refresca lo afectado y solo avisa cuando se libera un cupo. Hay un latido cada 25 s para que los proxies no cierren la conexión. El bus es en memoria: con una sola instancia basta; con varias haría falta un canal compartido (Redis u otro). El front no consulta en bucle.

