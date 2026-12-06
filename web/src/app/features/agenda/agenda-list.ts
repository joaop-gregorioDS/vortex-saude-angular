import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { AgendaRow, Ref } from '../../core/models';
import { ToastService } from '../../shared/toast';
import { AgendaTabs } from './agenda-tabs';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

@Component({
  selector: 'app-agenda-list',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, AgendaTabs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Agendamento</h1><p>Agendas por período, especialidade e unidade, com ocupação e feriados.</p></div></header>
      <app-agenda-tabs />
      <form class="card row" [formGroup]="filters" (ngSubmit)="load()">
        <label class="field"><span>De</span><input class="input" type="date" formControlName="from" /></label>
        <label class="field"><span>Até</span><input class="input" type="date" formControlName="to" /></label>
        <label class="field"><span>Especialidade</span><select class="input" formControlName="specialtyId"><option value="">Todas</option>@for (s of ref()?.specialties ?? []; track s.id) { <option [value]="s.id">{{ s.name }}</option> }</select></label>
        <label class="field"><span>Unidade</span><select class="input" formControlName="unitId"><option value="">Todas</option>@for (u of ref()?.units ?? []; track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
        <button class="btn">Filtrar</button>
      </form>
      <div class="card">
        <h2>{{ rows().length }} agenda(s)</h2>
        @if (loading()) { <p class="muted">Carregando…</p> }
        <div class="table-wrap"><table class="t">
          <thead><tr><th>Data</th><th>Início</th><th>Profissional</th><th>Especialidade</th><th>Unidade</th><th>Sala</th><th>Vagas livres</th><th></th></tr></thead>
          <tbody>@for (a of rows(); track a.id) {
            <tr><td class="nowrap">{{ a.date | date: 'dd/MM/yyyy (EEE)' }}</td><td>{{ a.startTime }}</td><td>{{ a.professional }}</td><td>{{ a.specialty }}</td><td>{{ a.unit }}</td><td>{{ a.room ?? '—' }}</td>
              <td>@if (a.holiday) { <span class="badge badge-warn">{{ a.holiday }}</span> } @else { <span class="badge" [class.badge-ok]="a.free > 3" [class.badge-warn]="a.free <= 3">{{ a.free }} / {{ a.slots - a.reserved }}</span> }</td>
              <td><a class="btn btn-soft btn-sm" [routerLink]="['/agenda', a.id]">Abrir</a></td></tr>
          } @empty { <tr><td colspan="8" class="muted">Nenhuma agenda no período.</td></tr> }</tbody>
        </table></div>
      </div>
    </section>
  `,
})
export class AgendaList implements OnInit {
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService);
  ref = signal<Ref | null>(null); rows = signal<AgendaRow[]>([]); loading = signal(false);
  filters = this.fb.nonNullable.group({ from: iso(new Date()), to: iso(new Date(Date.now() + 13 * 86_400_000)), specialtyId: '', unitId: '' });
  async ngOnInit() { try { this.ref.set(await this.api.ref()); } catch (e) { this.toast.err(errorMessage(e)); } await this.load(); }
  async load() { this.loading.set(true); try { this.rows.set(await this.api.agendas(this.filters.getRawValue())); } catch (e) { this.toast.err(errorMessage(e)); } finally { this.loading.set(false); } }
}
