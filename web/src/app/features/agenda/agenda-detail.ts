import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http';
import { AgendaDetail, PatientHit, Ref, Slot, Validation } from '../../core/models';
import { PatientPicker } from '../../shared/patient-picker';
import { ToastService } from '../../shared/toast';

const MANAGERS = ['ADMIN', 'GESTOR', 'REGULADOR'];
const STATE: Record<string, string> = { LIVRE: 'Livre', OCUPADO: 'Ocupado', RESERVADO: 'Reservado', RESERVA_TECNICA: 'Reserva técnica', BLOQUEADO: 'Bloqueado' };

/** Agenda do dia: grade de horários, agendamento com validação em tempo real, ações sobre os agendamentos e regras por horário. */
@Component({
  selector: 'app-agenda-detail',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PatientPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <a routerLink="/agenda" class="muted">← Agendas</a>
      @if (a(); as ag) {
        <header class="page-head"><div><h1>{{ ag.specialty }} — {{ ag.professional }}</h1><p>{{ ag.date | date: 'EEEE, dd/MM/yyyy' }} · {{ ag.unit }}{{ ag.room ? ' · ' + ag.room : '' }} · início {{ ag.startTime }}, {{ ag.intervalMin }} min por vaga</p></div>
          <span class="badge" [class.badge-warn]="ag.status !== 'ATIVA'">{{ ag.status }}</span></header>
        @if (ag.holiday) { <div class="alert alert-warn">Dia bloqueado por feriado: {{ ag.holiday }}.</div> }
        @if (ag.block) { <div class="alert alert-warn">Agenda bloqueada ({{ ag.block.reason }}){{ ag.block.timeFrom ? ' das ' + ag.block.timeFrom + ' às ' + ag.block.timeTo : '' }}.</div> }
        @if (ag.obs) { <div class="alert alert-info">Observação impressa no comprovante: {{ ag.obs }}</div> }
        <div class="grid g2" style="grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr); align-items: start">
          <div class="card">
            <h2>Horários</h2>
            <div class="slots" role="list">@for (s of ag.slots; track s.time) {
              <button type="button" role="listitem" class="slot" [class]="'slot ' + s.state" [class.sel]="sel() === s.time" [disabled]="s.state !== 'LIVRE'" (click)="select(s)" [attr.aria-label]="s.time + ' ' + label(s.state)">
                <b>{{ s.time }}</b>
                @if (s.appointment; as ap) { <small>{{ ap.patient }}</small><small><span class="badge badge-mute">{{ ap.status }}</span>@if (ap.auto) { <span class="badge badge-info">Auto</span> }</small> }
                @else { <small>{{ label(s.state) }}{{ s.reserve ? ': ' + s.reserve : '' }}</small> }
              </button> }</div>
            @if (occupied().length) {
              <h3 style="margin-top:20px">Agendamentos</h3>
              <div class="table-wrap"><table class="t"><thead><tr><th>Hora</th><th>Paciente</th><th>Protocolo</th><th>Situação</th><th></th></tr></thead><tbody>
                @for (s of occupied(); track s.time) { <tr><td>{{ s.time }}</td><td>{{ s.appointment!.patient }}</td><td class="muted">{{ s.appointment!.protocol }}</td><td><span class="badge">{{ s.appointment!.status }}</span></td>
                  <td class="nowrap"><a class="btn btn-soft btn-sm" [routerLink]="['/agenda/comprovante', s.appointment!.id]">Comprovante</a>
                    @if (s.appointment!.status === 'AGENDADO') { <button class="btn btn-soft btn-sm" (click)="status(s.appointment!.id, 'CONFIRMADO')">Confirmar</button> }
                    @if (s.appointment!.status !== 'ATENDIDO') { <button class="btn btn-soft btn-sm" (click)="status(s.appointment!.id, 'FALTOU')">Faltou</button> <button class="btn btn-soft btn-sm" (click)="status(s.appointment!.id, 'ATENDIDO')">Atendido</button> }
                    <button class="btn btn-danger btn-sm" (click)="askCancel(s.appointment!.id)">Cancelar</button></td></tr> }
              </tbody></table></div> }
            @if (cancelId()) { <form class="row card" style="margin-top:14px" [formGroup]="cancelForm" (ngSubmit)="doCancel()"><label class="field" style="flex:1"><span>Motivo do cancelamento</span><input class="input" formControlName="reason" /></label><button class="btn btn-danger" [disabled]="cancelForm.invalid">Confirmar cancelamento</button><button type="button" class="btn btn-soft" (click)="cancelId.set(null)">Voltar</button></form> }
          </div>

          <aside class="card" aria-label="Novo agendamento">
            <h2>Novo agendamento</h2>
            @if (!sel()) { <p class="muted">Escolha um horário livre na grade.</p> } @else {
              <p><b>{{ sel() }}</b> selecionado.</p>
              <form [formGroup]="form" (ngSubmit)="book()" class="grid">
                <app-patient-picker (picked)="onPatient($event)" />
                <label class="field"><span>Procedimento / exame (opcional)</span><select class="input" formControlName="procedureCode"><option value="">Consulta</option>@for (p of ref()?.procedures ?? []; track p.code) { <option [value]="p.code">{{ p.name }}</option> }</select></label>
                <label class="field"><span>Unidade de origem</span><select class="input" formControlName="originUnitId"><option value="">Não informada</option>@for (u of ref()?.units ?? []; track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
                <label class="field"><span>Motivo de atendimento</span><select class="input" formControlName="reasonId"><option value="">—</option>@for (r of reasons(); track r.id) { <option [value]="r.id">{{ r.name }}</option> }</select></label>
                @if (ag.allowEncaixe) { <label><input type="checkbox" formControlName="encaixe" (change)="revalidate()" /> Encaixe</label> }
                @for (b of check()?.blocks ?? []; track b) { <div class="alert alert-err" role="alert">{{ b }}</div> }
                @for (w of check()?.warns ?? []; track w) { <div class="alert alert-warn">{{ w }}</div> }
                @if (check()?.warns?.length) { <label><input type="checkbox" formControlName="ack" /> Estou ciente dos alertas</label> }
                <button class="btn" [disabled]="!patient() || busy() || (check()?.blocks?.length ?? 0) > 0 || ((check()?.warns?.length ?? 0) > 0 && !form.value.ack)">{{ busy() ? 'Agendando…' : 'Agendar' }}</button>
              </form> }
          </aside>
        </div>

        <div class="card">
          <h2>Regras por horário</h2><p class="muted">Restrinja por turno ou horário: perfis, acesso interno/externo e procedimentos permitidos.</p>
          <div class="table-wrap"><table class="t"><thead><tr><th>Faixa</th><th>Acesso</th><th>Perfis</th><th>Procedimentos</th><th></th></tr></thead><tbody>
            @for (r of ag.rules; track r.id) { <tr><td>{{ r.time ?? r.turn ?? 'Toda a agenda' }}</td><td>{{ r.access }}</td><td>{{ r.roles ?? '—' }}</td><td>{{ r.procedureCodes ?? '—' }}</td><td>@if (manager()) { <button class="btn btn-soft btn-sm" (click)="removeRule(r.id)">Remover</button> }</td></tr> } @empty { <tr><td colspan="5" class="muted">Sem regras: todos os horários seguem as regras gerais.</td></tr> }
          </tbody></table></div>
          @if (manager()) { <form class="row" style="margin-top:12px" [formGroup]="ruleForm" (ngSubmit)="addRule()">
            <label class="field"><span>Turno</span><select class="input" formControlName="turn"><option value="">—</option><option value="MANHA">Manhã</option><option value="TARDE">Tarde</option><option value="NOITE">Noite</option></select></label>
            <label class="field"><span>ou Horário</span><input class="input" formControlName="time" placeholder="08:20" /></label>
            <label class="field"><span>Acesso</span><select class="input" formControlName="access"><option value="AMBOS">Interno e externo</option><option value="INTERNO">Somente interno</option><option value="EXTERNO">Somente externo</option></select></label>
            <label class="field"><span>Perfis (vírgula)</span><input class="input" formControlName="roles" placeholder="MEDICO,ADMIN" /></label>
            <button class="btn btn-soft">Salvar regra</button></form> }
        </div>
      } @else if (error()) { <div class="alert alert-err">{{ error() }}</div> } @else { <p class="muted">Carregando…</p> }
    </section>
  `,
})
export class AgendaDetailPage implements OnInit {
  id = input.required<string>();
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService); private auth = inject(AuthService); private router = inject(Router);
  picker = viewChild(PatientPicker);
  a = signal<AgendaDetail | null>(null); ref = signal<Ref | null>(null); reasons = signal<{ id: string; name: string }[]>([]); error = signal('');
  sel = signal<string | null>(null); patient = signal<PatientHit | null>(null); check = signal<Validation | null>(null); busy = signal(false); cancelId = signal<string | null>(null);
  occupied = computed(() => (this.a()?.slots ?? []).filter((s) => s.appointment));
  manager = computed(() => MANAGERS.includes(this.auth.user()?.role ?? ''));
  form = this.fb.nonNullable.group({ procedureCode: '', originUnitId: '', reasonId: '', encaixe: false, ack: false });
  cancelForm = this.fb.nonNullable.group({ reason: [''] });
  ruleForm = this.fb.nonNullable.group({ turn: '', time: '', access: 'AMBOS', roles: '' });
  label = (s: string) => STATE[s] ?? s;

  async ngOnInit() {
    try { const [ref, reasons] = await Promise.all([this.api.ref(), this.api.reasons()]); this.ref.set(ref); this.reasons.set(reasons.filter((r) => r.active)); await this.load(); } catch (e) { this.error.set(errorMessage(e)); }
    this.form.valueChanges.subscribe(() => { if (this.sel() && this.patient()) void this.revalidate(); });
  }
  async load() { this.a.set(await this.api.agenda(this.id())); }
  select(s: Slot) { this.sel.set(s.time); this.check.set(null); if (this.patient()) void this.revalidate(); }
  onPatient(p: PatientHit | null) { this.patient.set(p); this.check.set(null); if (p && this.sel()) void this.revalidate(); }
  private body() { const v = this.form.getRawValue(); return { agendaId: this.id(), time: this.sel(), patientId: this.patient()?.id, procedureCode: v.procedureCode || null, originUnitId: v.originUnitId || null, reasonId: v.reasonId || null, encaixe: v.encaixe }; }
  async revalidate() { if (!this.sel() || !this.patient()) return; try { this.check.set(await this.api.validate(this.body())); } catch (e) { this.toast.err(errorMessage(e)); } }
  async book() {
    this.busy.set(true);
    try { const r = await this.api.book(this.body()); this.toast.ok(`Agendado às ${this.sel()}. Protocolo ${r.appointment.notes}.`); this.sel.set(null); this.check.set(null); this.patient.set(null); this.picker()?.reset(); this.form.reset(); await this.load(); void this.router.navigate(['/agenda/comprovante', r.appointment.id]); }
    catch (e) { this.toast.err(errorMessage(e)); await this.revalidate(); } finally { this.busy.set(false); }
  }
  async status(id: string, st: string) { try { await this.api.setStatus(id, st); this.toast.ok('Situação atualizada.'); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  askCancel(id: string) { this.cancelId.set(id); this.cancelForm.reset(); }
  async doCancel() { const id = this.cancelId(); if (!id) return; try { await this.api.cancel(id, this.cancelForm.getRawValue().reason); this.toast.ok('Agendamento cancelado.'); this.cancelId.set(null); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async addRule() { const v = this.ruleForm.getRawValue(); try { await this.api.addRule(this.id(), { turn: v.turn || undefined, time: v.time || undefined, access: v.access, roles: v.roles ? v.roles.split(',').map((x) => x.trim()).filter(Boolean) : undefined }); this.toast.ok('Regra salva.'); this.ruleForm.reset({ access: 'AMBOS' }); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async removeRule(id: string) { try { await this.api.removeRule(id); this.toast.ok('Regra removida.'); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
}
