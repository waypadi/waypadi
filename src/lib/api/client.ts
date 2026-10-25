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
    if (!this.baseUrl) {
      throw new ApiError('API base URL is not configured. Set NEXT_PUBLIC_API_BASE_URL for browser requests.', 0, 'API_BASE_URL_MISSING');
    }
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

      const responseText = await res.text();
      const contentType = res.headers.get('content-type') || '';
      const isJson = contentType.includes('application/json') || contentType.includes('+json');
      let responseBody: unknown = responseText;
      let invalidJson = false;

      if (responseText && isJson) {
        try {
          responseBody = JSON.parse(responseText);
        } catch {
          invalidJson = true;
        }
      }

      if (res.ok && invalidJson) {
        throw new ApiError('The server returned an invalid JSON response', 502, 'INVALID_RESPONSE', responseText);
      }

      if (!res.ok) {
        let message = `Request failed: ${res.status}`;
        let code: string | undefined;
        if (responseBody && typeof responseBody === 'object') {
          const body = responseBody as Record<string, unknown>;
          code = typeof body.code === 'string' ? body.code : undefined;
          const candidate = body.detail ?? body.message ?? body.error ?? body.msg ?? body.title;
          if (typeof candidate === 'string' && candidate) {
            message = candidate;
          } else if (Array.isArray(candidate)) {
            message = candidate.filter((item): item is string => typeof item === 'string').join(', ') || message;
          }
        } else if (typeof responseBody === 'string' && responseBody.length > 0 && responseBody.length < 200) {
          message = responseBody;
        }
        throw new ApiError(message, res.status, code, responseBody);
      }

      if (res.status === 204 || !responseText) return undefined as T;
      return responseBody as T;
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
    return this.request<T>(path, { ...options, method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });
  }

  put<T>(path: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: 'PUT', body: body === undefined ? undefined : JSON.stringify(body) });
  }

  patch<T>(path: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) });
  }

  delete<T>(path: string, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
