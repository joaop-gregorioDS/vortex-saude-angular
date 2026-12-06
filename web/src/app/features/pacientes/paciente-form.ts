import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { debounceTime, filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { DupResult } from '../../core/models';
import { cnsValidator, cpfValidator, fullNameValidator, pastDateValidator } from '../../shared/validators';
import { ToastService } from '../../shared/toast';

/** Novo paciente: validação de CPF/CNS no cliente e verificação de duplicidade em tempo real (documento bloqueia; nome fonético alerta). */
@Component({
  selector: 'app-paciente-form',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <a routerLink="/pacientes" class="muted">← Pacientes</a>
      <header class="page-head"><div><h1>Novo paciente</h1><p>Informe ao menos o CPF ou o CNS. Os dados são verificados contra cadastros existentes.</p></div></header>
      <form class="card grid g3" [formGroup]="f" (ngSubmit)="submit()" novalidate>
        <label class="field" style="grid-column: span 2"><span>Nome completo *</span><input class="input" formControlName="name" /> @if (bad('name')) { <small class="err">Informe nome e sobrenome.</small> }</label>
        <label class="field"><span>Nome social</span><input class="input" formControlName="socialName" /></label>
        <label class="field"><span>Nascimento *</span><input class="input" type="date" formControlName="birthDate" /> @if (bad('birthDate')) { <small class="err">Data inválida ou futura.</small> }</label>
        <label class="field"><span>Sexo *</span><select class="input" formControlName="sex"><option value="F">Feminino</option><option value="M">Masculino</option></select></label>
        <label class="field"><span>Nome da mãe *</span><input class="input" formControlName="motherName" /> @if (bad('motherName')) { <small class="err">Informe o nome da mãe.</small> }</label>
        <label class="field"><span>CPF</span><input class="input" formControlName="cpf" placeholder="000.000.000-00" /> @if (bad('cpf')) { <small class="err">CPF inválido.</small> }</label>
        <label class="field"><span>CNS</span><input class="input" formControlName="cns" placeholder="15 dígitos" /> @if (bad('cns')) { <small class="err">CNS inválido.</small> }</label>
        <label class="field"><span>RG</span><input class="input" formControlName="rg" /></label>
        <label class="field"><span>Telefone</span><input class="input" formControlName="phone" /></label>
        <label class="field"><span>E-mail</span><input class="input" type="email" formControlName="email" /></label>
        <label class="field"><span>Cidade</span><input class="input" formControlName="city" /></label>
        <label class="field" style="grid-column: span 2"><span>Logradouro</span><input class="input" formControlName="street" /></label>
        <label class="field"><span>Número</span><input class="input" formControlName="number" /></label>

        <div style="grid-column: 1 / -1">
          @for (h of dup()?.hard ?? []; track h.id) { <div class="alert alert-err" role="alert">{{ h.field }} já cadastrado para <b>{{ h.name }}</b> — <a [routerLink]="['/pacientes', h.id]" target="_blank">abrir cadastro</a>.</div> }
          @if (dup()?.soft?.length) { <div class="alert alert-warn" role="alert" data-testid="alerta-duplicidade"><b>Cadastros parecidos</b> (mesmo nome fonético com mesmo nascimento ou mãe):
            <ul>@for (s of dup()!.soft; track s.id) { <li><a [routerLink]="['/pacientes', s.id]" target="_blank">{{ s.name }}</a> — mãe: {{ s.motherName }}</li> }</ul>
            <label><input type="checkbox" [checked]="confirmed()" (change)="confirmed.set($any($event.target).checked)" /> Confirmo que se trata de outra pessoa</label></div> }
          @if (error()) { <div class="alert alert-err" role="alert">{{ error() }}</div> }
          <button class="btn" [disabled]="busy() || (dup()?.hard?.length ?? 0) > 0 || ((dup()?.soft?.length ?? 0) > 0 && !confirmed())">{{ busy() ? 'Salvando…' : 'Cadastrar paciente' }}</button>
        </div>
      </form>
    </section>
  `,
  styles: [`.err { color: var(--err); font-weight: 600; }`],
})
export class PacienteForm {
  private fb = inject(FormBuilder); private api = inject(ApiService); private router = inject(Router); private toast = inject(ToastService);
  f = this.fb.nonNullable.group({
    name: ['', [Validators.required, fullNameValidator]], socialName: '', birthDate: ['', [Validators.required, pastDateValidator]], sex: 'F', motherName: ['', [Validators.required, Validators.minLength(3)]],
    cpf: ['', cpfValidator], cns: ['', cnsValidator], rg: '', phone: '', email: ['', Validators.email], city: '', street: '', number: '',
  });
  dup = signal<DupResult | null>(null); confirmed = signal(false); busy = signal(false); error = signal('');
  constructor() {
    this.f.valueChanges.pipe(debounceTime(400), filter(() => this.f.controls.name.valid && this.f.controls.birthDate.valid && this.f.controls.motherName.valid && this.f.controls.cpf.valid && this.f.controls.cns.valid), takeUntilDestroyed()).subscribe(() => void this.check());
  }
  bad(k: keyof typeof this.f.controls) { const c = this.f.controls[k]; return c.invalid && (c.dirty || c.touched); }
  private payload() { const v = this.f.getRawValue(); return { ...v, email: v.email || undefined, cpf: v.cpf || undefined, cns: v.cns || undefined }; }
  async check() { try { this.dup.set(await this.api.checkPatient(this.payload())); if (!this.dup()?.soft.length) this.confirmed.set(false); } catch { this.dup.set(null); } }
  async submit() {
    this.f.markAllAsTouched(); this.error.set(''); if (this.f.invalid) return; this.busy.set(true);
    try { const r = await this.api.createPatient({ ...this.payload(), confirmDuplicate: this.confirmed() }); this.toast.ok('Paciente cadastrado.'); await this.router.navigate(['/pacientes', r.id]); }
    catch (e) { const err = e as HttpErrorResponse; if (err.status === 409 && err.error?.duplicates) this.dup.set(err.error.duplicates as DupResult); this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
