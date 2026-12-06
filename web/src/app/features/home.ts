import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { Overview } from '../core/models';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Olá, {{ firstName() }}</h1><p>Resumo e atalhos dos módulos liberados para o seu perfil.</p></div></header>
      <div class="grid g3">
        @if (auth.has('pronto')) { <a class="card" routerLink="/pronto"><h2>Pronto Atendimento</h2><p class="muted">Recepção, classificação de risco, fila por tempo-alvo e chamada no painel de TV.</p><span class="badge">Abrir</span></a> }
        @if (auth.has('pacientes')) { <a class="card" routerLink="/pacientes"><h2>Pacientes</h2><p class="muted">Cadastro único com validação de CPF/CNS e consistência de duplicidades.</p><span class="badge">Abrir</span></a> }
        @if (auth.has('regulacao')) { <a class="card" routerLink="/regulacao"><h2>Regulação</h2><p class="muted">Lista de espera por prioridade, etapas com prazo e agendamento a partir da fila.</p><span class="badge">Abrir</span></a> }
        @if (auth.has('agenda')) { <a class="card" routerLink="/agenda"><h2>Agendamento</h2><p class="muted">Agendas, horários, regras por perfil e comprovante com código de barras.</p><span class="badge">Abrir</span></a> }
        @if (auth.has('farmacia')) { <a class="card" routerLink="/farmacia"><h2>Medicamentos</h2><p class="muted">Estoque por lote (FEFO), requisições, Portaria 344 e abastecimento.</p>
          @if (ov(); as o) { <p><span class="badge badge-warn">{{ o.lowCount }} abaixo do mínimo</span> <span class="badge badge-mute">{{ o.soonCount }} a vencer</span></p> } </a> }
        @if (auth.has('dashboards')) { <a class="card" routerLink="/dashboards"><h2>Dashboards</h2><p class="muted">Indicadores por perfil, com filtros de período e gráficos.</p><span class="badge">Abrir</span></a> }
      </div>
    </section>
  `,
})
export class Home implements OnInit {
  auth = inject(AuthService); private api = inject(ApiService);
  ov = signal<Overview | null>(null);
  firstName = () => (this.auth.user()?.name ?? '').split(' ')[0];
  async ngOnInit() { if (this.auth.has('farmacia')) { try { this.ov.set(await this.api.overview()); } catch { /* resumo opcional */ } } }
}
