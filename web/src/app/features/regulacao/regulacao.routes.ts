import { Routes } from '@angular/router';

export const REGULACAO_ROUTES: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./fila').then((m) => m.Fila), title: 'Regulação | Vortex Saúde' },
  { path: 'nova', loadComponent: () => import('./inscricao').then((m) => m.Inscricao), title: 'Nova inscrição | Vortex Saúde' },
  { path: ':id', loadComponent: () => import('./solicitacao').then((m) => m.SolicitacaoPage), title: 'Solicitação | Vortex Saúde' },
];
