import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { ApiService } from './core/api.service';

const NAV = [
  { module: 'inicio', label: 'Início', path: '/inicio', icon: '◧' },
  { module: 'pacientes', label: 'Pacientes', path: '/pacientes', icon: '☺' },
  { module: 'agenda', label: 'Agendamento', path: '/agenda', icon: '▦' },
  { module: 'pronto', label: 'Pronto Atendimento', path: '/pronto', icon: '✱' },
  { module: 'regulacao', label: 'Regulação', path: '/regulacao', icon: '⇄' },
  { module: 'farmacia', label: 'Medicamentos', path: '/farmacia', icon: '✚' },
  { module: 'dashboards', label: 'Dashboards', path: '/dashboards', icon: '◔' },
];
const ROLE: Record<string, string> = { ADMIN: 'Administrador', GESTOR: 'Gestor', RECEPCAO: 'Recepção', REGULADOR: 'Regulador', FARMACEUTICO: 'Farmacêutico', MEDICO: 'Médico', ENFERMEIRO: 'Enfermeiro' };

/** Estrutura da aplicação: menu lateral por perfil, cabeçalho com o usuário e a área das rotas. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: grid; grid-template-columns: 240px 1fr; min-height: 100vh; }
    .sidebar { background: var(--surface); padding: 22px 14px; box-shadow: var(--shadow); display: flex; flex-direction: column; gap: 6px; position: sticky; top: 0; height: 100vh; }
    .brand { display: flex; align-items: center; gap: 10px; padding: 4px 10px 18px; font-weight: 800; font-size: 1.05rem; }
    .logo { width: 34px; height: 34px; border-radius: 12px; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); display: grid; place-items: center; color: #fff; }
    nav a { display: flex; gap: 12px; align-items: center; padding: 11px 14px; border-radius: 14px; color: var(--ink-2); font-weight: 700; text-decoration: none; }
    nav a:hover { background: var(--surface-2); text-decoration: none; } nav a.active { background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: #fff; }
    .me { margin-top: auto; padding: 12px; border-radius: 16px; background: var(--surface-2); font-size: .8rem; b { display: block; } }
    .me button { margin-top: 8px; width: 100%; }
    main { min-width: 0; }
    @media (max-width: 860px) { :host { grid-template-columns: 1fr; } .sidebar { position: static; height: auto; flex-direction: row; flex-wrap: wrap; align-items: center; } .me { margin-top: 0; margin-left: auto; } }
  `],
  template: `
    <aside class="sidebar no-print">
      <div class="brand"><span class="logo">V</span> Vortex Saúde</div>
      <nav aria-label="Módulos">@for (n of nav(); track n.path) { <a [routerLink]="n.path" routerLinkActive="active"><span aria-hidden="true">{{ n.icon }}</span> {{ n.label }}</a> }</nav>
      <div class="me"><b>{{ auth.user()?.name }}</b><span class="muted">{{ role() }}</span><button class="btn btn-soft btn-sm" (click)="auth.logout()">Sair</button></div>
    </aside>
    <main>@if (readOnly()) { <div class="alert alert-info no-print" role="status" data-testid="aviso-leitura" style="margin:16px clamp(16px, 3vw, 40px) 0"><b>Ambiente de demonstração somente leitura.</b> Você pode navegar e consultar todos os módulos; criar, alterar ou cancelar registros está desativado.</div> }<router-outlet /></main>
  `,
})
export class Shell implements OnInit {
  auth = inject(AuthService); private api = inject(ApiService); readOnly = signal(false);
  async ngOnInit() { try { this.readOnly.set((await this.api.health()).readOnly); } catch { /* sem aviso se a API não responder */ } }
  nav = computed(() => NAV.filter((n) => n.module === 'inicio' || this.auth.has(n.module)));
  role = computed(() => ROLE[this.auth.user()?.role ?? ''] ?? this.auth.user()?.role ?? '');
}
