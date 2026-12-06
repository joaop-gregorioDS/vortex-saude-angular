import { Routes } from '@angular/router';

export const AGENDA_ROUTES: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./agenda-list').then((m) => m.AgendaList), title: 'Agendamento | Vortex Saúde' },
  { path: 'sobras', loadComponent: () => import('./sobras').then((m) => m.Sobras), title: 'Sobras de vagas | Vortex Saúde' },
  { path: 'grupos', loadComponent: () => import('./grupos').then((m) => m.Grupos), title: 'Grupos de usuários | Vortex Saúde' },
  { path: 'historico', loadComponent: () => import('./historico').then((m) => m.Historico), title: 'Histórico do usuário | Vortex Saúde' },
  { path: 'comprovante/:id', loadComponent: () => import('./comprovante').then((m) => m.Comprovante), title: 'Comprovante | Vortex Saúde' },
  { path: ':id', loadComponent: () => import('./agenda-detail').then((m) => m.AgendaDetailPage), title: 'Agenda | Vortex Saúde' },
];
