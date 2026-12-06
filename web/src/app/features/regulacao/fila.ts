import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { QueueRow, QueueSummary, Ref, Situation } from '../../core/models';
import { ToastService } from '../../shared/toast';

const PRIO: Record<number, string> = { 1: 'Urgência', 2: 'Prioritário', 3: 'Rotina', 4: 'Eletivo' };

/** Fila de regulação: posição por prioridade e tempo de espera, com filtros por tipo, especialidade, situação e paciente. */
@Component({
  selector: 'app-fila',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Regulação</h1><p>Lista de espera de consultas e exames, ordenada por prioridade e data da solicitação.</p></div><a class="btn" routerLink="/regulacao/nova">Nova inscrição</a></header>
      @if (sum(); as s) {
        @if (s.pendingForRegulator) { <div class="alert alert-warn" data-testid="aviso-regulador"><b>{{ s.pendingForRegulator.count }}</b> solicitação(ões) aguardando análise da regulação.</div> }
        <div class="grid g4"><div class="card stat"><b>{{ s.total }}</b><span>aguardando atendimento</span></div>
          @for (x of s.bySpecialty.slice(0, 3); track x.name) { <div class="card stat"><b>{{ x.n }}</b><span>{{ x.name }}</span></div> }</div> }
      <form class="card row" [formGroup]="f" (ngSubmit)="load()">
        <label class="field"><span>Tipo</span><select class="input" formControlName="kind"><option value="">Todos</option><option value="CONSULTA">Consultas</option><option value="EXAME">Exames</option><option value="PROCEDIMENTO">Procedimentos</option></select></label>
        <label class="field"><span>Especialidade</span><select class="input" formControlName="specialtyId"><option value="">Todas</option>@for (s of ref()?.specialties ?? []; track s.id) { <option [value]="s.id">{{ s.name }}</option> }</select></label>
        <label class="field"><span>Situação</span><select class="input" formControlName="situation"><option value="">Todas</option>@for (s of situations(); track s.id) { <option [value]="s.name">{{ s.name }}</option> }</select></label>
        <label class="field"><span>Situação geral</span><select class="input" formControlName="status"><option value="AGUARDANDO">Aguardando</option><option value="REGULADO">Regulado</option><option value="AGENDADO">Agendado</option><option value="CANCELADO">Cancelado</option><option value="">Todas</option></select></label>
        <label class="field"><span>Paciente</span><input class="input" formControlName="q" placeholder="Nome" /></label>
        <button class="btn">Filtrar</button>
      </form>
      <div class="card"><h2>{{ rows().length }} solicitação(ões)</h2>
        <div class="table-wrap"><table class="t"><thead><tr><th>#</th><th>Paciente</th><th>Destino</th><th>Prioridade</th><th>Situação</th><th>Origem</th><th>Espera</th><th></th></tr></thead><tbody>
          @for (r of rows(); track r.id) { <tr><td>{{ r.position || '—' }}</td><td><b>{{ r.patient }}</b></td><td>{{ r.destination }}<div class="muted">{{ r.kind }}</div></td>
            <td><span class="badge" [class.badge-warn]="r.priority <= 2">{{ r.priority }} · {{ prio[r.priority] }}</span>@if (r.criterion) { <span class="badge badge-info">{{ r.criterion }}</span> }</td>
            <td><span class="badge" [class.badge-ok]="r.status === 'AGENDADO'" [class.badge-mute]="r.status === 'CANCELADO'">{{ r.situation }}</span></td><td>{{ r.origin }}</td><td class="nowrap">{{ r.waitingDays }} d<div class="muted">{{ r.requestedAt | date: 'dd/MM/yy' }}</div></td><td><a class="btn btn-soft btn-sm" [routerLink]="['/regulacao', r.id]">Abrir</a></td></tr>
          } @empty { <tr><td colspan="8" class="muted">{{ loading() ? 'Carregando…' : 'Nenhuma solicitação.' }}</td></tr> }
        </tbody></table></div></div>
    </section>
  `,
})
export class Fila implements OnInit {
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService);
  prio = PRIO; rows = signal<QueueRow[]>([]); sum = signal<QueueSummary | null>(null); ref = signal<Ref | null>(null); situations = signal<Situation[]>([]); loading = signal(false);
  f = this.fb.nonNullable.group({ kind: '', specialtyId: '', situation: '', status: 'AGUARDANDO', q: '' });
  async ngOnInit() { try { const [ref, sit, sum] = await Promise.all([this.api.ref(), this.api.situations(), this.api.queueSummary()]); this.ref.set(ref); this.situations.set(sit); this.sum.set(sum); } catch (e) { this.toast.err(errorMessage(e)); } await this.load(); }
  async load() { this.loading.set(true); try { this.rows.set(await this.api.queue(this.f.getRawValue())); } catch (e) { this.toast.err(errorMessage(e)); } finally { this.loading.set(false); } }
}
