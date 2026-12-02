// src/lib/api.ts
import axios, {
  AxiosInstance,
  AxiosError,
  InternalAxiosRequestConfig,
  AxiosResponse,
} from 'axios';
import Cookies from 'js-cookie';
import { API_ROUTES } from './endpoints';

export const getApiBaseUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://3.251.63.249:5000';

  // If envUrl is HTTPS or relative path, use it directly
  if (envUrl.startsWith('https://') || envUrl.startsWith('/')) {
    return envUrl;
  }

  // If running in browser under HTTPS while target is HTTP, use Next.js rewrite proxy (/api/backend)
  // to eliminate browser Mixed Content (insecure HTTP blocked on HTTPS page) errors.
  if (typeof window !== 'undefined' && window.location.protocol === 'https:' && envUrl.startsWith('http://')) {
    return '/api/backend';
  }

  return envUrl;
};

const API_BASE_URL = getApiBaseUrl();

interface BackendErrorResponse {
  message?: string;
  statusCode?: number;
  error?: string;
}

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  // headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor — attach Bearer token ─────────────────────────────────
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig): InternalAxiosRequestConfig => {
    const token = Cookies.get('fb_session');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // if (!(config.data instanceof FormData)) {
    //   config.headers['Content-Type'] = 'application/json';
    // }
    return config;
  },
  (error: AxiosError): Promise<never> => Promise.reject(error),
);

// ── Token refresh state ───────────────────────────────────────────────────────
// Prevents multiple simultaneous refresh calls (race condition guard)
let isRefreshing = false;
let refreshQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function processRefreshQueue(error: unknown, token: string | null = null) {
  refreshQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token!);
  });
  refreshQueue = [];
}

async function attemptTokenRefresh(): Promise<string> {
  const refreshToken = Cookies.get('fb_refresh_token');
  if (!refreshToken) throw new Error('No refresh token available');

  const baseUrl = getApiBaseUrl();
  const response = await axios.post<{ access_token: string }>(
    `${baseUrl}${API_ROUTES.auth.refresh}`,
    { refresh_token: refreshToken },
    { headers: { 'Content-Type': 'application/json' } }
  );

  const newToken = response.data.access_token;
  // Store new access token
  Cookies.set('fb_session', newToken, {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return newToken;
}

function shouldAttemptRefresh(): boolean {
  // Check stay-logged-in preference — if explicitly false, don't refresh
  const stayLoggedIn = Cookies.get('fb_stay_logged_in');
  // undefined (not set) → refresh (default behavior)
  // "true" → refresh
  // "false" → don't refresh, logout
  return stayLoggedIn !== 'false';
}

function logoutUser() {
  Cookies.remove('fb_session');
  Cookies.remove('fb_refresh_token');
  Cookies.remove('fb_user_role');
  Cookies.remove('fb_otp_verified');
  // Don't remove fb_stay_logged_in — preserve preference for next login
  if (typeof window !== 'undefined') {
    window.location.replace('/auth/buyer/login');
  }
}

// ── Dev-only response logger ──────────────────────────────────────────────────
function logApiResponse(response: AxiosResponse) {
  if (process.env.NODE_ENV !== 'development') return;
  const { config, status, data } = response;
  const url = config.url ?? '?';
  const method = (config.method ?? 'get').toUpperCase();
  const preview = JSON.stringify(data).slice(0, 400);
  console.log(
    `%c[API] ${method} ${url} → ${status}`,
    'color: #22c55e; font-weight: 600;',
    '\n',
    data,
  );
  // If response shape looks off (empty array where object expected, etc.), flag it
  if (Array.isArray(data) && data.length === 0) {
    console.warn(`[API] ⚠️ ${method} ${url} returned empty array — verify shape`);
  }
  if (data && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length === 0) {
    console.warn(`[API] ⚠️ ${method} ${url} returned empty object — verify shape`);
  }
}

function extractErrorMessage(data: unknown, status?: number): string {
  if (data && typeof data === 'object') {
    const errObj = data as Record<string, unknown>;
    if (Array.isArray(errObj.message) && errObj.message.length > 0) {
      return errObj.message.filter(Boolean).join('. ');
    }
    if (typeof errObj.message === 'string' && errObj.message.trim().length > 0) {
      return errObj.message;
    }
    if (typeof errObj.error === 'string' && errObj.error.trim().length > 0) {
      return errObj.error;
    }
    if (typeof errObj.detail === 'string' && errObj.detail.trim().length > 0) {
      return errObj.detail;
    }
  }

  if (typeof data === 'string' && data.trim().length > 0) {
    return data;
  }

  if (status === 401) {
    return 'Invalid email/phone or password. Please check your credentials and try again.';
  }
  if (status === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (status === 404) {
    return 'The requested resource was not found.';
  }
  if (status && status >= 500) {
    return 'Server error occurred. Please try again later.';
  }

  return 'An unexpected error occurred. Please try again.';
}

// ── Response interceptor — handle 401 with token refresh ─────────────────────
api.interceptors.response.use(
  (response: AxiosResponse): AxiosResponse => {
    logApiResponse(response);
    return response;
  },
  async (error: AxiosError<BackendErrorResponse>): Promise<never> => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & {
      _retry?: boolean;
    }) | undefined;

    // Network error
    if (!error.response) {
      const netErr = new Error('Network connectivity lost. Please check your data connection.');
      return Promise.reject(netErr);
    }

    const { status, data } = error.response;
    const reqUrl = originalRequest?.url || '';

    // Endpoints that should NEVER trigger automatic token refresh or logout
    const isAuthEndpoint =
      reqUrl.includes('/auth/signin') ||
      reqUrl.includes('/auth/signup') ||
      reqUrl.includes('/auth/otp') ||
      reqUrl.includes('/auth/refresh') ||
      reqUrl.includes('/auth/forgot-password') ||
      reqUrl.includes('/auth/reset-password');

    // ── 401 handling with token refresh (for authenticated resource requests only) ──
    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      // If refresh is already in progress, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push({
            resolve: (token: string) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`;
              }
              resolve(api(originalRequest) as never);
            },
            reject,
          });
        });
      }

      // Check if we should try refreshing
      if (!shouldAttemptRefresh()) {
        logoutUser();
        const err = new Error('Session expired. Please sign in again.');
        return Promise.reject(err);
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const newToken = await attemptTokenRefresh();
        processRefreshQueue(null, newToken);

        // Retry original request with new token
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        return api(originalRequest) as never;
      } catch (refreshError) {
        processRefreshQueue(refreshError, null);
        // Refresh failed — logout regardless of stay-logged-in preference
        logoutUser();
        const err = new Error('Session expired. Please sign in again.');
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    // ── 403 handling ──────────────────────────────────────────────────────────
    if (status === 403 && !isAuthEndpoint) {
      if (typeof window !== 'undefined') {
        window.location.replace('/unauthorized');
      }
    }

    const parsedErrorMessage = extractErrorMessage(data, status);
    if (process.env.NODE_ENV === 'development') {
      console.error(`[API Error] ${status} ${reqUrl}:`, data);
    }

    const finalError = new Error(parsedErrorMessage);
    (finalError as any).statusCode = status;
    (finalError as any).status = status;
    (finalError as any).response = error.response;
    (finalError as any).data = data;
    return Promise.reject(finalError);
  }
);
