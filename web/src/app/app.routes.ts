import { Routes } from '@angular/router';
import { authGuard, moduleGuard } from './core/http';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/login').then((m) => m.Login), title: 'Entrar | Vortex Saúde' },
  {
    path: '', loadComponent: () => import('./shell').then((m) => m.Shell), canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      { path: 'inicio', loadComponent: () => import('./features/home').then((m) => m.Home), title: 'Início | Vortex Saúde' },
      { path: 'pronto', canActivate: [moduleGuard], data: { module: 'pronto' }, loadComponent: () => import('./features/pronto/pronto').then((m) => m.Pronto), title: 'Pronto Atendimento | Vortex Saúde' },
      { path: 'pacientes', canActivate: [moduleGuard], data: { module: 'pacientes' }, loadChildren: () => import('./features/pacientes/pacientes.routes').then((m) => m.PACIENTES_ROUTES) },
      { path: 'regulacao', canActivate: [moduleGuard], data: { module: 'regulacao' }, loadChildren: () => import('./features/regulacao/regulacao.routes').then((m) => m.REGULACAO_ROUTES) },
      { path: 'agenda', canActivate: [moduleGuard], data: { module: 'agenda' }, loadChildren: () => import('./features/agenda/agenda.routes').then((m) => m.AGENDA_ROUTES) },
      { path: 'farmacia', canActivate: [moduleGuard], data: { module: 'farmacia' }, loadComponent: () => import('./features/farmacia/farmacia').then((m) => m.Farmacia), title: 'Medicamentos | Vortex Saúde' },
      { path: 'dashboards', canActivate: [moduleGuard], data: { module: 'dashboards' }, loadComponent: () => import('./features/dashboards/dashboards').then((m) => m.Dashboards), title: 'Dashboards | Vortex Saúde' },
    ],
  },
  { path: 'painel', loadComponent: () => import('./features/painel/painel').then((m) => m.Painel), title: 'Painel de chamadas | Vortex Saúde' },
  { path: '**', redirectTo: '' },
];
