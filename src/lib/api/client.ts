import { ApiError } from "./errors";

type RequestOptions = RequestInit & {
  timeout?: number;
  /** Disable the automatic refresh-and-retry for this request. */
  skipRefresh?: boolean;
};

const CSRF_COOKIE = "wp_csrf";
const CSRF_HEADER = "x-csrf-token";
const CSRF_STORAGE_KEY = "waypadi_csrf_token";
const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Endpoints where a 401 is a real answer ("wrong password", "no refresh
 * session") instead of an expired access token we should try to refresh.
 */
const NO_REFRESH_PATHS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/register/verify",
  "/auth/register/resend",
  "/auth/otp/request",
  "/auth/otp/verify",
  "/auth/refresh",
  "/auth/password/reset",
]);

const DEFAULT_TIMEOUT = 30_000;

function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;

  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));

  if (!match) return undefined;

  const value = match.slice(name.length + 1);
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseBody(
  responseText: string,
  contentType: string,
): {
  body: unknown;
  invalidJson: boolean;
} {
  const isJson =
    contentType.includes("application/json") || contentType.includes("+json");
  let body: unknown = responseText;

  if (responseText && isJson) {
    try {
      body = JSON.parse(responseText);
    } catch {
      return { body: responseText, invalidJson: true };
    }
  }

  return { body, invalidJson: false };
}

function errorFromResponse(
  status: number,
  body: unknown,
): { message: string; code?: string } {
  let message = `Request failed: ${status}`;
  let code: string | undefined;

  if (isRecord(body)) {
    code = typeof body.code === "string" ? body.code : undefined;
    const candidate =
      body.detail ?? body.message ?? body.error ?? body.msg ?? body.title;

    if (typeof candidate === "string" && candidate) {
      message = candidate;
    } else if (Array.isArray(candidate)) {
      message =
        candidate
          .filter((item): item is string => typeof item === "string")
          .join(", ") || message;
    }
  } else if (typeof body === "string" && body.length > 0 && body.length < 200) {
    message = body;
  }

  return { message, code };
}

export class ApiClient {
  baseUrl: string;
  private refreshInFlight: Promise<boolean> | null = null;

  constructor(baseUrl?: string) {
    const url =
      baseUrl ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      process.env.API_BASE_URL ||
      "";
    this.baseUrl = url.replace(/\/$/, "");
  }

  /**
   * The API wraps every successful response as `{ data: ... }`.
   * Unwrap it so callers deal with the payload directly.
   */
  private unwrap<T>(body: unknown): T {
    if (isRecord(body) && "data" in body) return body.data as T;
    return body as T;
  }

  private readStoredCsrfToken(): string | undefined {
    if (typeof window === "undefined") return undefined;
    try {
      return window.sessionStorage.getItem(CSRF_STORAGE_KEY) || undefined;
    } catch {
      return undefined;
    }
  }

  private storeCsrfToken(token: unknown): void {
    if (typeof window === "undefined" || typeof token !== "string" || !token) {
      return;
    }
    try {
      window.sessionStorage.setItem(CSRF_STORAGE_KEY, token);
    } catch {
      // Continue using the readable cookie as a fallback when available.
    }
  }

  private captureCsrfToken(body: unknown): void {
    const payload = this.unwrap<unknown>(body);
    if (isRecord(payload)) this.storeCsrfToken(payload.csrfToken);
  }

  hasCsrfToken(): boolean {
    return Boolean(this.readStoredCsrfToken() || readCookie(CSRF_COOKIE));
  }

  clearCsrfToken(): void {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.removeItem(CSRF_STORAGE_KEY);
    } catch {
      // Ignore unavailable session storage.
    }
  }

  private buildHeaders(method: string, headers?: HeadersInit): Headers {
    const result = new Headers(headers);

    if (!result.has("Content-Type") && method !== "GET" && method !== "HEAD") {
      result.set("Content-Type", "application/json");
    }

    // Cookie-authenticated mutating requests are protected by a double-submit
    // CSRF token. The API exposes it in a readable `wp_csrf` cookie.
    if (UNSAFE_METHODS.has(method) && !result.has(CSRF_HEADER)) {
      const csrfToken =
        this.readStoredCsrfToken() || readCookie(CSRF_COOKIE);
      if (csrfToken) result.set(CSRF_HEADER, csrfToken);
    }

    return result;
  }

  private async refreshSession(): Promise<boolean> {
    if (typeof window === "undefined" || !this.baseUrl) return false;

    if (!this.refreshInFlight) {
      const promise = (async () => {
        try {
          const response = await fetch(`${this.baseUrl}/auth/refresh`, {
            method: "POST",
            credentials: "include",
            headers: this.buildHeaders("POST"),
            body: JSON.stringify({ clientType: "web" }),
          });

          const responseText = await response.text();
          const contentType = response.headers.get("content-type") || "";
          const { body } = parseBody(responseText, contentType);
          if (response.ok) this.captureCsrfToken(body);

          return response.ok;
        } catch {
          return false;
        }
      })();

      this.refreshInFlight = promise;
      promise.finally(() => {
        if (this.refreshInFlight === promise) this.refreshInFlight = null;
      });
    }

    return this.refreshInFlight;
  }

  private async fetchWithTimeout(
    url: string,
    init: RequestInit,
    timeout: number,
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async request<T>(
    path: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const {
      timeout = DEFAULT_TIMEOUT,
      headers,
      skipRefresh = false,
      ...rest
    } = options;

    if (!this.baseUrl) {
      throw new ApiError(
        "API base URL is not configured. Set NEXT_PUBLIC_API_BASE_URL for browser requests.",
        0,
        "API_BASE_URL_MISSING",
      );
    }

    const method = (rest.method || "GET").toUpperCase();
    const url = `${this.baseUrl}${path}`;
    const init: RequestInit = {
      ...rest,
      method,
      headers: this.buildHeaders(method, headers),
      credentials: "include",
    };

    try {
      let response = await this.fetchWithTimeout(url, init, timeout);

      const mayRefresh =
        !skipRefresh &&
        response.status === 401 &&
        typeof window !== "undefined" &&
        !NO_REFRESH_PATHS.has(path);

      if (mayRefresh && (await this.refreshSession())) {
        response = await this.fetchWithTimeout(
          url,
          {
            ...init,
            headers: this.buildHeaders(method, headers),
          },
          timeout,
        );
      }

      const responseText = await response.text();
      const contentType = response.headers.get("content-type") || "";
      const { body, invalidJson } = parseBody(responseText, contentType);

      if (response.ok) this.captureCsrfToken(body);

      if (response.ok && invalidJson) {
        throw new ApiError(
          "The server returned an invalid JSON response",
          502,
          "INVALID_RESPONSE",
          responseText,
        );
      }

      if (!response.ok) {
        const { message, code } = errorFromResponse(response.status, body);
        throw new ApiError(message, response.status, code, body);
      }

      if (response.status === 204 || !responseText) return undefined as T;

      return this.unwrap<T>(body);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if ((error as Error).name === "AbortError") {
        throw new ApiError("Request timeout", 408, "REQUEST_TIMEOUT");
      }
      const err = error as Error;
      if (
        err?.message?.includes("Failed to fetch") ||
        err?.name === "TypeError"
      ) {
        throw new ApiError(
          "Could not reach the WayPadi API. Check that the backend is running.",
          0,
          "NETWORK_ERROR",
        );
      }
      throw error;
    }
  }

  get<T>(path: string, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  post<T>(path: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(path, {
      ...options,
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  put<T>(path: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(path, {
      ...options,
      method: "PUT",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  patch<T>(path: string, body?: unknown, options?: RequestOptions) {
    return this.request<T>(path, {
      ...options,
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  delete<T>(path: string, options?: RequestOptions) {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }
}

export const apiClient = new ApiClient();
