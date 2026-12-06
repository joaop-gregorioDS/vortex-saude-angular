import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-agenda-tabs',
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<nav class="tabs no-print" aria-label="Seções do agendamento">
    <a routerLink="/agenda" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }">Agendas</a>
    <a routerLink="/agenda/sobras" routerLinkActive="on">Sobras de vagas</a>
    <a routerLink="/agenda/grupos" routerLinkActive="on">Grupos de usuários</a>
    <a routerLink="/agenda/historico" routerLinkActive="on">Histórico do usuário</a>
  </nav>`,
})
export class AgendaTabs {}
