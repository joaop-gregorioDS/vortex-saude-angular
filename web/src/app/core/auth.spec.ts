import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from './auth.service';
import { authInterceptor, errorMessage } from './http';

const session = { token: 'tok123', user: { id: 'u1', name: 'Ana', role: 'RECEPCAO', unitId: null }, modules: ['agenda'] };
const setup = () => { TestBed.configureTestingModule({ providers: [provideRouter([{ path: 'login', children: [] }]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()] }); return { auth: TestBed.inject(AuthService), http: TestBed.inject(HttpClient), ctrl: TestBed.inject(HttpTestingController) }; };

describe('AuthService e interceptor', () => {
  beforeEach(() => { localStorage.clear(); TestBed.resetTestingModule(); });

  it('faz login, guarda a sessão e libera apenas os módulos do perfil', async () => {
    const { auth, ctrl } = setup(); const first = auth.login('recepcao', 'x'); ctrl.expectOne('/api/auth/login').flush({ mfaRequired: true, mfaToken: 'passe', demoCode: '123456' }); await first;
    expect(auth.loggedIn()).toBe(false); // a senha sozinha não abre a sessão
    const p = auth.verify('passe', '123456'); ctrl.expectOne('/api/auth/mfa').flush(session); await p;
    expect(auth.loggedIn()).toBe(true); expect(auth.has('agenda')).toBe(true); expect(auth.has('farmacia')).toBe(false); expect(JSON.parse(localStorage.getItem('vortex.session')!).token).toBe('tok123');
  });
  it('anexa o token nas chamadas da API e não nas externas', () => {
    localStorage.setItem('vortex.session', JSON.stringify(session)); const { http, ctrl } = setup();
    http.get('/api/ref').subscribe(); expect(ctrl.expectOne('/api/ref').request.headers.get('Authorization')).toBe('Bearer tok123');
    http.get('https://exemplo.com/x').subscribe(); expect(ctrl.expectOne('https://exemplo.com/x').request.headers.has('Authorization')).toBe(false);
  });
  it('encerra a sessão quando a API responde 401', () => {
    localStorage.setItem('vortex.session', JSON.stringify(session)); const { auth, http, ctrl } = setup();
    http.get('/api/ref').subscribe({ error: () => undefined }); ctrl.expectOne('/api/ref').flush({ error: 'Sessão expirada.' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.loggedIn()).toBe(false); expect(localStorage.getItem('vortex.session')).toBeNull();
  });
  it('traduz erros da API em mensagens legíveis', () => {
    expect(errorMessage({ status: 422, error: { error: 'Horário ocupado.' } })).toBe('Horário ocupado.');
    expect(errorMessage({ status: 0 })).toMatch(/conectar à API/);
  });
});
