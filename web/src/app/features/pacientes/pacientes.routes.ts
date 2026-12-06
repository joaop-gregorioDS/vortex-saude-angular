import { Routes } from '@angular/router';

export const PACIENTES_ROUTES: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./pacientes-list').then((m) => m.PacientesList), title: 'Pacientes | Vortex Saúde' },
  { path: 'novo', loadComponent: () => import('./paciente-form').then((m) => m.PacienteForm), title: 'Novo paciente | Vortex Saúde' },
  { path: ':id', loadComponent: () => import('./paciente-detail').then((m) => m.PacienteDetailPage), title: 'Paciente | Vortex Saúde' },
];
