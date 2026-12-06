import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { Leftover, Ref } from '../../core/models';
import { ToastService } from '../../shared/toast';
import { AgendaTabs } from './agenda-tabs';

@Component({
  selector: 'app-sobras',
  imports: [ReactiveFormsModule, RouterLink, AgendaTabs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Sobras de vagas</h1><p>Horários ainda livres, filtrados por unidade e especialidade; respeitam bloqueios, reservas e restrições de perfil e origem.</p></div></header>
      <app-agenda-tabs />
      <form class="card row" [formGroup]="f" (ngSubmit)="load()">
        <label class="field"><span>Unidade de atendimento</span><select class="input" formControlName="unitId"><option value="">Todas</option>@for (u of ref()?.units ?? []; track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
        <label class="field"><span>Especialidade</span><select class="input" formControlName="specialtyId"><option value="">Todas</option>@for (s of ref()?.specialties ?? []; track s.id) { <option [value]="s.id">{{ s.name }}</option> }</select></label>
        <label class="field"><span>Unidade de origem</span><select class="input" formControlName="originUnitId"><option value="">Qualquer</option>@for (u of ref()?.units ?? []; track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
        <button class="btn">Buscar sobras</button>
      </form>
      <div class="card"><h2>{{ rows().length }} agenda(s) com vagas</h2>
        <div class="table-wrap"><table class="t"><thead><tr><th>Data</th><th>Unidade</th><th>Especialidade</th><th>Profissional</th><th>Horários livres</th><th></th></tr></thead><tbody>
          @for (r of rows().slice(0, 40); track r.agendaId) { <tr><td class="nowrap">{{ r.date.split('-').reverse().join('/') }}</td><td>{{ r.unit }}</td><td>{{ r.specialty }}</td><td>{{ r.professional }}</td><td>@for (t of r.times; track t) { <span class="badge badge-mute" style="margin:1px">{{ t }}</span> }</td><td><a class="btn btn-soft btn-sm" [routerLink]="['/agenda', r.agendaId]">Agendar</a></td></tr> } @empty { <tr><td colspan="6" class="muted">Nenhuma sobra encontrada.</td></tr> }
        </tbody></table></div></div>
    </section>
  `,
})
export class Sobras implements OnInit {
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService);
  ref = signal<Ref | null>(null); rows = signal<Leftover[]>([]);
  f = this.fb.nonNullable.group({ unitId: '', specialtyId: '', originUnitId: '' });
  async ngOnInit() { try { this.ref.set(await this.api.ref()); } catch (e) { this.toast.err(errorMessage(e)); } await this.load(); }
  async load() { try { this.rows.set(await this.api.leftovers(this.f.getRawValue())); } catch (e) { this.toast.err(errorMessage(e)); } }
}
