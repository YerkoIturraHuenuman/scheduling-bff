import { TokenPort } from '../../application/ports/token.port';
import { BEARER_PREFIX } from '../constants/token.constants';
import { currentRequestId, currentToken } from '../interceptors/middlewares/request-context.middleware';

export type FailureCause = 'response' | 'timeout' | 'red';

export class UpstreamError extends Error {
  readonly kind = 'upstream' as const;
  constructor(
    readonly service: string,
    readonly cause: FailureCause,
    readonly status: number | null,
    readonly body: unknown,
  ) {
    super(`${service}: ${cause}${status ? ` (${status})` : ''}`);
  }
}

export interface UpstreamOptions {
  timeoutMs: number;
  retries: number;
}

type Query = Record<string, string | number | boolean | undefined | null>;

export type Caller = 'user' | 'service';

export class UpstreamClient {
  constructor(
    readonly service: string,
    private readonly baseUrl: string,
    private readonly tokens: TokenPort,
    private readonly options: UpstreamOptions,
  ) {}

  get<T>(path: string, query?: Query, caller: Caller = 'user'): Promise<T> {
    return this.request<T>('GET', path, { query, caller });
  }
  post<T>(path: string, body?: unknown, caller: Caller = 'user'): Promise<T> {
    return this.request<T>('POST', path, { body, caller });
  }
  patch<T>(path: string, body?: unknown, caller: Caller = 'user'): Promise<T> {
    return this.request<T>('PATCH', path, { body, caller });
  }

  async isLive(): Promise<boolean> {
    try {
      const res = await fetch(new URL('/health/live', this.baseUrl), { signal: AbortSignal.timeout(1500) });
      return res.ok;
    } catch {
      return false;
    }
  }

  private async request<T>(method: string, path: string, init: { query?: Query; body?: unknown; caller: Caller }): Promise<T> {
    const url = new URL(path.replace(/^\//, ''), this.baseUrl.endsWith('/') ? this.baseUrl : `${this.baseUrl}/`);
    for (const [k, v] of Object.entries(init.query ?? {})) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
    const headers: Record<string, string> = { accept: 'application/json' };
    const token = init.caller === 'service' ? this.tokens.signService() : currentToken();
    if (token) headers.authorization = `${BEARER_PREFIX}${token}`;
    const requestId = currentRequestId();
    if (requestId) headers['x-request-id'] = requestId;
    if (init.body !== undefined) headers['content-type'] = 'application/json';

    const attempts = method === 'GET' ? this.options.retries + 1 : 1;
    let last: UpstreamError | undefined;

    for (let i = 0; i < attempts; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 100 * 2 ** (i - 1)));
      try {
        const res = await fetch(url, {
          method,
          headers,
          body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
          signal: AbortSignal.timeout(this.options.timeoutMs),
        });
        const text = await res.text();
        const body = text ? safeJson(text) : null;
        if (res.ok) return body as T;
        const error = new UpstreamError(this.service, 'response', res.status, body);
        if (res.status < 500) throw error;
        last = error;
      } catch (e) {
        if (e instanceof UpstreamError) {
          if (e.status !== null && e.status < 500) throw e;
          last = e;
          continue;
        }
        const name = (e as { name?: string } | null)?.name;
        const timeout = name === 'TimeoutError' || name === 'AbortError';
        last = new UpstreamError(this.service, timeout ? 'timeout' : 'red', null, null);
      }
    }
    throw last!;
  }
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { message: text.slice(0, 200) };
  }
}
