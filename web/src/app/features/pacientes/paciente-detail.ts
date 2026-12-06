import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http';
import { PatientDetail } from '../../core/models';
import { ToastService } from '../../shared/toast';

const MANAGERS = ['ADMIN', 'GESTOR', 'REGULADOR'];

@Component({
  selector: 'app-paciente-detail',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <a routerLink="/pacientes" class="muted">← Pacientes</a>
      @if (p(); as pt) {
        <header class="page-head"><div><h1>{{ pt.name }}</h1><p>{{ pt.age }} anos · {{ pt.sex === 'F' ? 'Feminino' : 'Masculino' }} · mãe: {{ pt.motherName }}</p></div>
          <div class="row"><a class="btn btn-soft" routerLink="/regulacao/nova" [queryParams]="{ paciente: pt.id }">Incluir na lista de espera</a>@if (manager()) { <button class="btn btn-danger" (click)="askInactivate.set(true)">Inativar</button> }</div></header>
        @if (askInactivate()) { <form class="card row" [formGroup]="inact" (ngSubmit)="inactivate()"><label class="field" style="flex:1"><span>Motivo da inativação</span><input class="input" formControlName="reason" /></label><button class="btn btn-danger">Confirmar</button><button type="button" class="btn btn-soft" (click)="askInactivate.set(false)">Voltar</button></form> }
        <div class="grid g2" style="align-items:start">
          <div class="card"><h2>Dados cadastrais</h2>
            <dl class="grid g2"><div><dt class="muted">Nascimento</dt><dd>{{ pt.birthDate | date: 'dd/MM/yyyy' }}</dd></div><div><dt class="muted">CPF</dt><dd>{{ pt.cpf ?? '—' }}</dd></div><div><dt class="muted">CNS</dt><dd>{{ pt.cns ?? '—' }}</dd></div><div><dt class="muted">RG</dt><dd>{{ pt.rg ?? '—' }}</dd></div><div><dt class="muted">Nome social</dt><dd>{{ pt.socialName ?? '—' }}</dd></div></dl>
            <h3 style="margin-top:14px">Contato e endereço</h3>
            <form class="grid g2" [formGroup]="edit" (ngSubmit)="save()"><label class="field"><span>Telefone</span><input class="input" formControlName="phone" /></label><label class="field"><span>E-mail</span><input class="input" type="email" formControlName="email" /></label><label class="field"><span>Logradouro</span><input class="input" formControlName="street" /></label><label class="field"><span>Número</span><input class="input" formControlName="number" /></label><label class="field"><span>Bairro</span><input class="input" formControlName="district" /></label><label class="field"><span>Cidade</span><input class="input" formControlName="city" /></label><div><button class="btn btn-soft" [disabled]="edit.invalid">Salvar</button></div></form></div>
          <div>
            <div class="card"><h2>Agendamentos recentes</h2><div class="table-wrap"><table class="t"><thead><tr><th>Data</th><th>Hora</th><th>Especialidade</th><th>Situação</th></tr></thead><tbody>@for (a of pt.appointments; track a.id) { <tr><td>{{ a.date | date: 'dd/MM/yyyy' }}</td><td>{{ a.time }}</td><td>{{ a.specialty }}</td><td><span class="badge" [class.badge-mute]="a.status === 'CANCELADO'">{{ a.status }}</span></td></tr> } @empty { <tr><td colspan="4" class="muted">Nenhum agendamento.</td></tr> }</tbody></table></div></div>
            <div class="card"><h2>Listas de espera</h2><div class="table-wrap"><table class="t"><thead><tr><th>Destino</th><th>Situação</th><th>Prioridade</th><th></th></tr></thead><tbody>@for (w of pt.waitlist; track w.id) { <tr><td>{{ w.destination }}</td><td><span class="badge">{{ w.situation }}</span></td><td>{{ w.priority }}</td><td><a class="btn btn-soft btn-sm" [routerLink]="['/regulacao', w.id]">Ver</a></td></tr> } @empty { <tr><td colspan="4" class="muted">Nenhuma lista de espera.</td></tr> }</tbody></table></div></div>
          </div>
        </div>
      } @else if (error()) { <div class="alert alert-err">{{ error() }}</div> }
    </section>
  `,
})
export class PacienteDetailPage implements OnInit {
  id = input.required<string>();
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService); private auth = inject(AuthService); private router = inject(Router);
  p = signal<PatientDetail | null>(null); error = signal(''); askInactivate = signal(false);
  manager = computed(() => MANAGERS.includes(this.auth.user()?.role ?? ''));
  edit = this.fb.nonNullable.group({ phone: '', email: '', street: '', number: '', district: '', city: '' });
  inact = this.fb.nonNullable.group({ reason: '' });
  async ngOnInit() { await this.load(); }
  async load() { try { const p = await this.api.patient(this.id()); this.p.set(p); this.edit.patchValue({ phone: p.phone ?? '', email: p.email ?? '', street: p.street ?? '', number: p.number ?? '', district: p.district ?? '', city: p.city ?? '' }); } catch (e) { this.error.set(errorMessage(e)); } }
  async save() { try { await this.api.updatePatient(this.id(), this.edit.getRawValue()); this.toast.ok('Dados atualizados.'); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async inactivate() { try { await this.api.inactivatePatient(this.id(), this.inact.getRawValue().reason); this.toast.ok('Paciente inativado.'); await this.router.navigate(['/pacientes']); } catch (e) { this.toast.err(errorMessage(e)); } }
}
