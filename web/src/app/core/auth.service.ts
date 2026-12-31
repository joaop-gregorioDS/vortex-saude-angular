import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MfaChallenge, Session, User } from './models';

const KEY = 'vortex.session';

/** Sessão do usuário: guarda o token JWT, o perfil e os módulos liberados (signals). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private state = signal<Session | null>(this.restore());
  readonly session = this.state.asReadonly();
  readonly user = computed<User | null>(() => this.state()?.user ?? null);
  readonly token = computed(() => this.state()?.token ?? null);
  readonly modules = computed(() => this.state()?.modules ?? []);
  readonly loggedIn = computed(() => !!this.state());

  private restore(): Session | null {
    try { const raw = localStorage.getItem(KEY); return raw ? (JSON.parse(raw) as Session) : null; } catch { return null; }
  }
  has(module: string) { return this.modules().includes(module); }
  /** Primeira etapa: confere a senha e devolve o desafio do segundo fator. */
  login(username: string, password: string) {
    return firstValueFrom(this.http.post<MfaChallenge>('/api/auth/login', { username, password }));
  }
  /** Segunda etapa: confere o código e abre a sessão. */
  async verify(mfaToken: string, code: string) {
    const s = await firstValueFrom(this.http.post<Session>('/api/auth/mfa', { mfaToken, code }));
    this.state.set(s); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* armazenamento indisponível */ }
    return s;
  }
  logout(redirect = true) {
    this.state.set(null); try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    if (redirect) void this.router.navigate(['/login']);
  }
}
