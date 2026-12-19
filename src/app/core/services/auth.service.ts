import { computed, inject, Injectable, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { User } from '../models/shop.model';
import { ApiError, ApiService } from './api.service';

export const TOKEN_KEY = 'kashmir-loom-token';
export const USER_KEY = 'kashmir-loom-user';

interface AuthResponse {
  token: string;
  user: User;
}

/**
 * Signed-in state for the store. The token and a copy of the user
 * live in localStorage so a refresh keeps you signed in; on start we
 * quietly re-check the token with /auth/me. If the API is unreachable
 * we keep the saved session (the public site has no hosted backend
 * yet) and only clear it when the server actually rejects the token.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private api = inject(ApiService);

  user = signal<User | null>(this.readSavedUser());
  token = signal<string | null>(this.readSavedToken());

  isLoggedIn = computed(() => !!this.token() && !!this.user());
  isAdmin = computed(() => {
    const u = this.user();
    return !!u && (u.isAdmin === true || u.role === 'admin');
  });
  firstName = computed(() => (this.user()?.name ?? '').trim().split(' ')[0] ?? '');

  constructor() {
    if (!this.token()) return;
    // quiet re-check of the saved session; an unreachable API keeps
    // the session, only a real 401 from the server clears it
    this.refreshMe().subscribe({
      error: err => {
        if (err instanceof ApiError && err.status === 401) this.logout();
      },
    });
  }

  register(name: string, email: string, password: string): Observable<User> {
    return this.api
      .post<AuthResponse>('/auth/register', { name, email, password })
      .pipe(tap(res => this.saveSession(res)), map(res => res.user));
  }

  login(email: string, password: string): Observable<User> {
    return this.api
      .post<AuthResponse>('/auth/login', { email, password })
      .pipe(tap(res => this.saveSession(res)), map(res => res.user));
  }

  logout(): void {
    this.token.set(null);
    this.user.set(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // storage blocked — the in-memory signals are already cleared
    }
  }

  /** Re-read the profile from the server; used on start and on the account page. */
  refreshMe(): Observable<User> {
    return this.api.get<{ user: User } | User>('/auth/me').pipe(
      map(res => ('user' in res ? res.user : res)),
      tap(user => {
        this.user.set(user);
        this.saveUser(user);
      }),
    );
  }

  forgotPassword(email: string): Observable<unknown> {
    return this.api.post('/auth/forgot-password', { email });
  }

  resetPassword(token: string, newPassword: string): Observable<unknown> {
    return this.api.post('/auth/reset-password', { token, newPassword });
  }

  private saveSession(res: AuthResponse): void {
    this.token.set(res.token);
    this.user.set(res.user);
    try {
      localStorage.setItem(TOKEN_KEY, res.token);
    } catch { /* private mode — session lasts for this tab only */ }
    this.saveUser(res.user);
  }

  private saveUser(user: User): void {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch { /* see above */ }
  }

  private readSavedToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  private readSavedUser(): User | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }
}
