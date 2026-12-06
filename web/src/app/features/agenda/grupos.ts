import { ChangeDetectionStrategy, Component, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { AgendaRow, Group, PatientHit } from '../../core/models';
import { PatientPicker } from '../../shared/patient-picker';
import { ToastService } from '../../shared/toast';
import { AgendaTabs } from './agenda-tabs';

@Component({
  selector: 'app-grupos',
  imports: [ReactiveFormsModule, PatientPicker, AgendaTabs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Grupos de usuários</h1><p>Cadastre grupos e agende todos os integrantes de uma vez, na mesma data.</p></div></header>
      <app-agenda-tabs />
      <div class="grid g2" style="align-items:start">
        <div class="card"><h2>Grupos</h2>
          <form class="row" [formGroup]="newGroup" (ngSubmit)="create()"><label class="field" style="flex:1"><span>Novo grupo</span><input class="input" formControlName="name" /></label><button class="btn" [disabled]="newGroup.invalid">Cadastrar</button></form>
          <div class="table-wrap" style="margin-top:12px"><table class="t"><thead><tr><th>Grupo</th><th>Integrantes</th><th></th></tr></thead><tbody>
            @for (g of groups(); track g.id) { <tr><td>{{ g.name }}</td><td>{{ g.members }}</td><td><button class="btn btn-soft btn-sm" (click)="open(g)">Abrir</button></td></tr> } @empty { <tr><td colspan="3" class="muted">Nenhum grupo.</td></tr> }
          </tbody></table></div></div>
        @if (current(); as g) {
          <div class="card"><h2>{{ g.name }}</h2>
            <app-patient-picker label="Incluir integrante" (picked)="patient.set($event)" />
            <p><button class="btn btn-soft btn-sm" [disabled]="!patient()" (click)="addMember()">Incluir</button></p>
            <ul>@for (m of members(); track m.patientId) { <li>{{ m.name }}</li> } @empty { <li class="muted">Sem integrantes.</li> }</ul>
            <form class="row" [formGroup]="bookForm" (ngSubmit)="book()"><label class="field" style="flex:1"><span>Agendar todos na agenda</span><select class="input" formControlName="agendaId">@for (a of agendas(); track a.id) { <option [value]="a.id">{{ a.date.slice(0, 10).split('-').reverse().join('/') }} · {{ a.professional }} ({{ a.free }} vagas)</option> }</select></label><button class="btn" [disabled]="!members().length">Agendar grupo</button></form>
          </div> }
      </div>
    </section>
  `,
})
export class Grupos implements OnInit {
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService);
  picker = viewChild(PatientPicker);
  groups = signal<Group[]>([]); current = signal<Group | null>(null); members = signal<{ patientId: string; name: string }[]>([]); agendas = signal<AgendaRow[]>([]); patient = signal<PatientHit | null>(null);
  newGroup = this.fb.nonNullable.group({ name: ['', Validators.required] });
  bookForm = this.fb.nonNullable.group({ agendaId: '' });
  async ngOnInit() { await this.load(); try { this.agendas.set((await this.api.agendas({})).filter((a) => a.free > 0 && !a.holiday)); } catch (e) { this.toast.err(errorMessage(e)); } }
  async load() { try { this.groups.set(await this.api.groups()); } catch (e) { this.toast.err(errorMessage(e)); } }
  async create() { try { await this.api.addGroup(this.newGroup.getRawValue().name); this.toast.ok('Grupo cadastrado.'); this.newGroup.reset(); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async open(g: Group) { this.current.set(g); try { this.members.set(await this.api.groupMembers(g.id)); } catch (e) { this.toast.err(errorMessage(e)); } }
  async addMember() { const g = this.current(), p = this.patient(); if (!g || !p) return; try { await this.api.addGroupMember(g.id, p.id); this.toast.ok('Integrante incluído.'); this.picker()?.reset(); this.patient.set(null); await this.open(g); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async book() { const g = this.current(); if (!g) return; try { const r = await this.api.bookGroup(g.id, this.bookForm.getRawValue().agendaId); this.toast.ok(`${r.appointmentIds.length} integrante(s) agendado(s) na mesma data.`); } catch (e) { this.toast.err(errorMessage(e)); } }
}
