import { appConfig } from '../config/appConfig';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Backend-ready HTTP client for the future Node.js + Express + SQLite API.
 * Currently unused while `appConfig.dataMode === 'preview'`.
 */
export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const url = `${appConfig.apiBaseUrl}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    credentials: 'include',
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new ApiError(
      errorText || `Request failed with status ${response.status}`,
      response.status,
    );
  }

  return (await response.json()) as T;
}
