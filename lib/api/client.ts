import { ApiError } from './errors';

type RequestOptions = RequestInit & {
  timeout?: number;
};

export class ApiClient {
  baseUrl: string;

  constructor(baseUrl?: string) {
    const url =
      baseUrl ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.API_BASE_URL ||
      '';
    this.baseUrl = url.replace(/\/$/, '');
  }

  private async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { timeout = 30000, headers, ...rest } = options;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const url = this.baseUrl ? `${this.baseUrl}${path}` : path;
      const res = await fetch(url, {
        ...rest,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        credentials: 'include',
        signal: controller.signal,
      });

      if (!res.ok) {
        let details: unknown;
        let message = `Request failed: ${res.status}`;
        try {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('application/json')) {
            const json = await res.json();
            details = json;
            if (json && typeof json === 'object') {
              const errMsg = (json as any).message || (json as any).error || (json as any).msg;
              if (errMsg) {
                message = typeof errMsg === 'string' ? errMsg : message;
              }
            }
          } else {
            const text = await res.text();
            details = text;
            if (text && typeof text === 'string' && text.length < 200) {
              message = text;
            }
          }
        } catch {
          try {
            details = await res.text();
          } catch {
            details = undefined;
          }
        }
        throw new ApiError(message, res.status, undefined, details);
      }

      if (res.status === 204) return undefined as T;
      return res.json() as Promise<T>;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if ((error as Error).name === 'AbortError') throw new ApiError('Request timeout', 408);
      const err = error as Error;
      if (err?.message?.includes('Failed to fetch') || err?.name === 'TypeError') {
        throw new ApiError('Failed to fetch: error response', 0);
      }
      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  get<T>(path: string, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  post<T>(path: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: 'POST', body: body ? JSON.stringify(body) : undefined });
  }

  put<T>(path: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: 'PUT', body: body ? JSON.stringify(body) : undefined });
  }

  patch<T>(path: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: 'PATCH', body: body ? JSON.stringify(body) : undefined });
  }

  delete<T>(path: string, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
