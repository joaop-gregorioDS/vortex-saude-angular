import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

/** Anexa o token JWT às chamadas da API e encerra a sessão quando ela expira (401). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService); const token = auth.token();
  const authed = token && req.url.startsWith('/api') ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(authed).pipe(catchError((e: HttpErrorResponse) => { if (e.status === 401 && !req.url.includes('/auth/login') && !req.url.includes('/auth/mfa')) auth.logout(); return throwError(() => e); }));
};

/** Extrai a mensagem de erro devolvida pela API. */
export function errorMessage(e: unknown): string {
  const err = e as HttpErrorResponse; const body = err?.error as { error?: string } | undefined;
  if (err?.status === 0) return 'Não foi possível conectar à API. Verifique se o servidor está em execução.';
  return body?.error ?? err?.message ?? 'Erro inesperado.';
}

export const authGuard: CanActivateFn = () => { const a = inject(AuthService); return a.loggedIn() ? true : inject(Router).parseUrl('/login'); };
/** Libera a rota apenas se o perfil tem acesso ao módulo (route.data.module). */
export const moduleGuard: CanActivateFn = (route) => { const a = inject(AuthService); const m = route.data['module'] as string; return a.has(m) ? true : inject(Router).parseUrl('/'); };
