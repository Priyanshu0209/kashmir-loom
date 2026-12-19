import { HttpInterceptorFn } from '@angular/common/http';
import { API_BASE_URL } from '../config';
import { TOKEN_KEY } from './auth.service';

/**
 * Adds "Authorization: Bearer <token>" to API calls when the shopper
 * is signed in. Only our own API gets the token — never third-party
 * image hosts or anything else the page might request.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_BASE_URL)) return next(req);
  let token: string | null = null;
  try {
    token = localStorage.getItem(TOKEN_KEY);
  } catch {
    token = null; // storage blocked — carry on as a guest
  }
  if (!token) return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
