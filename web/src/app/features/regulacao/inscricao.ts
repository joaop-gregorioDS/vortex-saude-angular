import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { PatientHit, Ref } from '../../core/models';
import { PatientPicker } from '../../shared/patient-picker';
import { ToastService } from '../../shared/toast';

/** Inscrição na lista de espera por especialidade (consulta) ou procedimento/exame, com prioridade e justificativa. */
@Component({
  selector: 'app-inscricao',
  imports: [ReactiveFormsModule, RouterLink, PatientPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <a routerLink="/regulacao" class="muted">← Regulação</a>
      <header class="page-head"><div><h1>Nova inscrição</h1><p>Duplicidades para o mesmo destino são bloqueadas.</p></div></header>
      <form class="card grid g2" [formGroup]="f" (ngSubmit)="submit()">
        <div style="grid-column: 1 / -1"><app-patient-picker (picked)="patient.set($event)" /></div>
        <label class="field"><span>Tipo</span><select class="input" formControlName="kind"><option value="CONSULTA">Consulta (especialidade)</option><option value="EXAME">Exame</option><option value="PROCEDIMENTO">Procedimento</option></select></label>
        @if (f.value.kind === 'CONSULTA') { <label class="field"><span>Especialidade</span><select class="input" formControlName="specialtyId">@for (s of ref()?.specialties ?? []; track s.id) { <option [value]="s.id">{{ s.name }}</option> }</select></label> }
        @else { <label class="field"><span>Exame / procedimento</span><select class="input" formControlName="procedureCode">@for (p of procedures(); track p.code) { <option [value]="p.code">{{ p.name }}</option> }</select></label> }
        <label class="field"><span>Prioridade</span><select class="input" formControlName="priority"><option [ngValue]="1">1 · Urgência</option><option [ngValue]="2">2 · Prioritário</option><option [ngValue]="3">3 · Rotina</option><option [ngValue]="4">4 · Eletivo</option></select></label>
        <label class="field"><span>CID (opcional)</span><input class="input" formControlName="cid" /></label>
        <label class="field" style="grid-column: 1 / -1"><span>Justificativa clínica</span><textarea class="input" formControlName="justification"></textarea></label>
        @if (error()) { <div class="alert alert-err" role="alert" style="grid-column: 1 / -1">{{ error() }}</div> }
        <div><button class="btn" [disabled]="!patient() || busy()">{{ busy() ? 'Salvando…' : 'Incluir na lista de espera' }}</button></div>
      </form>
    </section>
  `,
})
export class Inscricao implements OnInit {
  paciente = input<string>();
  private fb = inject(FormBuilder); private api = inject(ApiService); private router = inject(Router); private toast = inject(ToastService);
  ref = signal<Ref | null>(null); patient = signal<PatientHit | null>(null); busy = signal(false); error = signal('');
  f = this.fb.nonNullable.group({ kind: 'CONSULTA' as 'CONSULTA' | 'EXAME' | 'PROCEDIMENTO', specialtyId: '', procedureCode: '', priority: 3, cid: '', justification: '' });
  procedures = () => (this.ref()?.procedures ?? []).filter((p) => p.kind !== 'CONSULTA');
  async ngOnInit() {
    try { const r = await this.api.ref(); this.ref.set(r); this.f.patchValue({ specialtyId: r.specialties[0]?.id, procedureCode: this.procedures()[0]?.code });
      const id = this.paciente(); if (id) { const p = await this.api.patient(id); this.patient.set({ id: p.id, name: p.name, birthDate: p.birthDate, sex: p.sex, cpf: p.cpf, cns: p.cns }); }
    } catch (e) { this.toast.err(errorMessage(e)); }
  }
  async submit() {
    const v = this.f.getRawValue(); this.busy.set(true); this.error.set('');
    try { const r = await this.api.enroll({ patientId: this.patient()!.id, kind: v.kind, specialtyId: v.kind === 'CONSULTA' ? v.specialtyId : null, procedureCode: v.kind === 'CONSULTA' ? null : v.procedureCode, priority: v.priority, cid: v.cid || undefined, justification: v.justification || undefined }); this.toast.ok('Paciente incluído na lista de espera.'); await this.router.navigate(['/regulacao', r.id]); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
