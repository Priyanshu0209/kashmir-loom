import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, throwError, timeout, TimeoutError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_BASE_URL } from '../config';

/**
 * One error shape for the whole app. `offline` means we never reached
 * the server at all (no backend hosted yet, network down, timeout) —
 * pages use that to fall back to the built-in catalogue or to show a
 * friendly "service unavailable" message instead of a broken screen.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly offline: boolean,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Friendly line for the "backend is not reachable" case. */
export const OFFLINE_MESSAGE =
  'Our store service is not reachable right now. Please check your connection and try again in a little while.';

/**
 * Thin wrapper over HttpClient so every service talks to the API the
 * same way: base URL from config, a sensible timeout, and errors
 * normalised to ApiError. The auth interceptor adds the Bearer token.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  get<T>(path: string, params?: Record<string, string | number | boolean | undefined>, timeoutMs = 20000): Observable<T> {
    return this.http
      .get<T>(API_BASE_URL + path, { params: this.toParams(params) })
      .pipe(timeout(timeoutMs), catchError(err => throwError(() => this.normalise(err))));
  }

  post<T>(path: string, body: unknown, timeoutMs = 30000): Observable<T> {
    return this.http
      .post<T>(API_BASE_URL + path, body)
      .pipe(timeout(timeoutMs), catchError(err => throwError(() => this.normalise(err))));
  }

  patch<T>(path: string, body: unknown, timeoutMs = 30000): Observable<T> {
    return this.http
      .patch<T>(API_BASE_URL + path, body)
      .pipe(timeout(timeoutMs), catchError(err => throwError(() => this.normalise(err))));
  }

  delete<T>(path: string, timeoutMs = 20000): Observable<T> {
    return this.http
      .delete<T>(API_BASE_URL + path)
      .pipe(timeout(timeoutMs), catchError(err => throwError(() => this.normalise(err))));
  }

  private toParams(params?: Record<string, string | number | boolean | undefined>): HttpParams {
    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries(params ?? {})) {
      // skip empty filters so the URL stays clean, e.g. no ?search=
      if (value !== undefined && value !== '' && value !== false) {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return httpParams;
  }

  private normalise(err: unknown): ApiError {
    if (err instanceof TimeoutError) {
      return new ApiError(OFFLINE_MESSAGE, 0, true);
    }
    if (err instanceof HttpErrorResponse) {
      // status 0 = the request never reached a server (offline / CORS / no backend)
      if (err.status === 0) return new ApiError(OFFLINE_MESSAGE, 0, true);
      // the API sends { error: "human readable message" }
      const serverMessage = (err.error as { error?: string } | null)?.error;
      return new ApiError(serverMessage || 'Something went wrong. Please try again.', err.status, false);
    }
    return new ApiError('Something went wrong. Please try again.', 0, true);
  }
}

/** Pull a readable message out of anything a service throws. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong. Please try again.';
}
