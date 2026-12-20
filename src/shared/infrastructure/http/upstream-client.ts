import { currentRequestId } from '../interceptors/middlewares/request-context.middleware';

export type CausaFalla = 'respuesta' | 'timeout' | 'red';

/** Falla al hablar con un servicio interno. El filtro global la traduce a la respuesta del BFF. */
export class UpstreamError extends Error {
  readonly kind = 'upstream' as const;
  constructor(
    readonly servicio: string,
    readonly causa: CausaFalla,
    readonly status: number | null,
    readonly body: unknown,
  ) {
    super(`${servicio}: ${causa}${status ? ` (${status})` : ''}`);
  }
}

export interface UpstreamOptions {
  timeoutMs: number;
  retries: number;
}

type Query = Record<string, string | number | boolean | undefined | null>;

/**
 * Cliente HTTP hacia un servicio interno: timeout por llamada, reintentos con espera creciente
 * solo para lecturas, y propagación del id de la petición.
 */
export class UpstreamClient {
  constructor(
    readonly servicio: string,
    private readonly baseUrl: string,
    private readonly options: UpstreamOptions,
  ) {}

  get<T>(path: string, query?: Query): Promise<T> {
    return this.request<T>('GET', path, { query });
  }
  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, { body });
  }
  patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', path, { body });
  }

  /** Para readiness: responde si el servicio contesta rápido. */
  async estaVivo(): Promise<boolean> {
    try {
      const res = await fetch(new URL('/health/live', this.baseUrl), { signal: AbortSignal.timeout(1500) });
      return res.ok;
    } catch {
      return false;
    }
  }

  private async request<T>(method: string, path: string, init: { query?: Query; body?: unknown }): Promise<T> {
    const url = new URL(path.replace(/^\//, ''), this.baseUrl.endsWith('/') ? this.baseUrl : `${this.baseUrl}/`);
    for (const [k, v] of Object.entries(init.query ?? {})) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
    const headers: Record<string, string> = { accept: 'application/json' };
    const requestId = currentRequestId();
    if (requestId) headers['x-request-id'] = requestId;
    if (init.body !== undefined) headers['content-type'] = 'application/json';

    const intentos = method === 'GET' ? this.options.retries + 1 : 1; // escrituras: un solo intento
    let ultimo: UpstreamError | undefined;

    for (let i = 0; i < intentos; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 100 * 2 ** (i - 1)));
      try {
        const res = await fetch(url, {
          method,
          headers,
          body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
          signal: AbortSignal.timeout(this.options.timeoutMs),
        });
        const texto = await res.text();
        const cuerpo = texto ? safeJson(texto) : null;
        if (res.ok) return cuerpo as T;
        const error = new UpstreamError(this.servicio, 'respuesta', res.status, cuerpo);
        if (res.status < 500) throw error; // 4xx: es un error del pedido, reintentar no ayuda
        ultimo = error;
      } catch (e) {
        if (e instanceof UpstreamError) {
          if (e.status !== null && e.status < 500) throw e;
          ultimo = e;
          continue;
        }
        // por nombre y no con instanceof: la excepción puede venir de otro contexto de ejecución
        const nombre = (e as { name?: string } | null)?.name;
        const timeout = nombre === 'TimeoutError' || nombre === 'AbortError';
        ultimo = new UpstreamError(this.servicio, timeout ? 'timeout' : 'red', null, null);
      }
    }
    throw ultimo!;
  }
}

function safeJson(texto: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    return { message: texto.slice(0, 200) };
  }
}
