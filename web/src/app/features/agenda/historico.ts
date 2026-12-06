import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { PatientHit } from '../../core/models';
import { PatientPicker } from '../../shared/patient-picker';
import { ToastService } from '../../shared/toast';
import { AgendaTabs } from './agenda-tabs';

type Row = { id: string; date: string; time: string; status: string; specialty: string; professional: string; voucher: boolean };

@Component({
  selector: 'app-historico',
  imports: [ReactiveFormsModule, RouterLink, PatientPicker, AgendaTabs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Histórico do usuário</h1><p>Agendamentos do paciente, com comprovante e cancelamento informando o motivo.</p></div></header>
      <app-agenda-tabs />
      <div class="card"><app-patient-picker (picked)="pick($event)" /></div>
      @if (patient()) {
        <div class="card"><h2>{{ patient()!.name }} — {{ rows().length }} agendamento(s)</h2>
          <div class="table-wrap"><table class="t"><thead><tr><th>Data</th><th>Hora</th><th>Especialidade</th><th>Profissional</th><th>Situação</th><th></th></tr></thead><tbody>
            @for (r of rows(); track r.id) { <tr><td class="nowrap">{{ r.date.slice(0, 10).split('-').reverse().join('/') }}</td><td>{{ r.time }}</td><td>{{ r.specialty }}</td><td>{{ r.professional }}</td><td><span class="badge" [class.badge-mute]="r.status === 'CANCELADO'">{{ r.status }}</span></td>
              <td class="nowrap">@if (r.voucher) { <a class="btn btn-soft btn-sm" [routerLink]="['/agenda/comprovante', r.id]">Comprovante</a> } @if (r.status === 'AGENDADO' || r.status === 'CONFIRMADO') { <button class="btn btn-danger btn-sm" (click)="cancelId.set(r.id)">Cancelar</button> }</td></tr> } @empty { <tr><td colspan="6" class="muted">Nenhum agendamento.</td></tr> }
          </tbody></table></div>
          @if (cancelId()) { <form class="row" style="margin-top:12px" [formGroup]="cancelForm" (ngSubmit)="cancel()"><label class="field" style="flex:1"><span>Motivo do cancelamento</span><input class="input" formControlName="reason" /></label><button class="btn btn-danger">Confirmar</button><button type="button" class="btn btn-soft" (click)="cancelId.set(null)">Voltar</button></form> }
        </div> }
    </section>
  `,
})
export class Historico {
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService);
  patient = signal<PatientHit | null>(null); rows = signal<Row[]>([]); cancelId = signal<string | null>(null);
  cancelForm = this.fb.nonNullable.group({ reason: '' });
  async pick(p: PatientHit | null) { this.patient.set(p); this.cancelId.set(null); this.rows.set([]); if (p) await this.load(); }
  async load() { const p = this.patient(); if (!p) return; try { this.rows.set((await this.api.history(p.id)).appointments); } catch (e) { this.toast.err(errorMessage(e)); } }
  async cancel() { const id = this.cancelId(); if (!id) return; try { await this.api.cancel(id, this.cancelForm.getRawValue().reason); this.toast.ok('Agendamento cancelado pelo histórico.'); this.cancelId.set(null); this.cancelForm.reset(); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
}
