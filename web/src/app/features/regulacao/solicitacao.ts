import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http';
import { QueueDetail, Situation } from '../../core/models';
import { ToastService } from '../../shared/toast';

const MANAGERS = ['ADMIN', 'GESTOR', 'REGULADOR'];

/** Solicitação da lista de espera: linha do tempo das etapas com tempo em cada uma, movimentação, critério adicional e agendamento. */
@Component({
  selector: 'app-solicitacao',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <a routerLink="/regulacao" class="muted">← Regulação</a>
      @if (e(); as d) {
        <header class="page-head"><div><h1>{{ d.patient }}</h1><p>{{ d.kind }} · {{ d.destination }} · origem: {{ d.origin }}</p></div>
          <div class="row"><span class="badge">{{ d.situation }}</span><span class="badge" [class.badge-warn]="d.priority <= 2">Prioridade {{ d.priority }}</span>@if (d.criterion) { <span class="badge badge-info">{{ d.criterion }}</span> }@if (d.position) { <span class="badge badge-mute">Posição {{ d.position }}</span> }</div></header>
        @if (d.justification) { <div class="alert alert-info">Justificativa: {{ d.justification }}</div> }
        <div class="grid g2" style="align-items:start">
          <div class="card"><h2>Etapas</h2>
            <ol class="timeline">@for (s of d.stages; track s.id) { <li><b>{{ s.situation }}</b> <span class="muted">{{ s.at | date: 'dd/MM/yyyy HH:mm' }} · {{ s.responsible ?? '—' }} · {{ s.days }} dia(s) nesta etapa</span>@if (s.justification) { <div>{{ s.justification }}</div> }@if (s.observation) { <div class="muted">{{ s.observation }}</div> }</li> }</ol></div>
          <div>
            @if (open()) {
              <form class="card grid" [formGroup]="move" (ngSubmit)="doMove()"><h2>Movimentar</h2>
                <label class="field"><span>Nova situação</span><select class="input" formControlName="situation">@for (s of situations(); track s.id) { <option [value]="s.name">{{ s.name }}</option> }</select></label>
                @if (manager()) { <label class="field"><span>Prioridade</span><select class="input" formControlName="priority"><option [ngValue]="0">Manter</option><option [ngValue]="1">1 · Urgência</option><option [ngValue]="2">2 · Prioritário</option><option [ngValue]="3">3 · Rotina</option><option [ngValue]="4">4 · Eletivo</option></select></label> }
                <label class="field"><span>Motivo / justificativa</span><input class="input" formControlName="justification" /></label>
                <label class="field"><span>Observação</span><input class="input" formControlName="observation" /></label>
                <button class="btn">Registrar etapa</button></form>
              @if (manager()) { <form class="card row" [formGroup]="crit" (ngSubmit)="doCrit()"><label class="field" style="flex:1"><span>Critério adicional de prioridade</span><select class="input" formControlName="criterion"><option value="">Nenhum</option>@for (c of criteria(); track c) { <option [value]="c">{{ c }}</option> }</select></label><button class="btn btn-soft">Salvar</button></form> }
              <div class="card"><h2>Agendar a partir da lista</h2>
                @if (!agendas().length) { <p class="muted">Nenhuma agenda com vagas para este destino.</p> } @else {
                  <form class="grid" [formGroup]="sched" (ngSubmit)="doSchedule()"><label class="field"><span>Agenda</span><select class="input" formControlName="agendaId">@for (a of agendas(); track a.id) { <option [value]="a.id">{{ a.date | date: 'dd/MM/yyyy' }} · {{ a.professional }} ({{ a.free }} vagas)</option> }</select></label>
                    <label class="field"><span>Horário</span><input class="input" formControlName="time" placeholder="08:00" /></label><button class="btn">Agendar</button></form> } </div>
            } @else { <div class="card"><p>Solicitação encerrada: <b>{{ d.situation }}</b>.</p></div> }
          </div>
        </div>
      } @else if (error()) { <div class="alert alert-err">{{ error() }}</div> }
    </section>
  `,
  styles: [`.timeline { list-style: none; margin: 0; padding: 0 0 0 18px; border-left: 3px solid var(--primary-soft); display: flex; flex-direction: column; gap: 14px; } .timeline li { position: relative; } .timeline li::before { content: ''; position: absolute; left: -26px; top: 4px; width: 12px; height: 12px; border-radius: 50%; background: var(--primary); }`],
})
export class SolicitacaoPage implements OnInit {
  id = input.required<string>();
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService); private auth = inject(AuthService);
  e = signal<QueueDetail | null>(null); situations = signal<Situation[]>([]); criteria = signal<string[]>([]); agendas = signal<{ id: string; date: string; professional: string; free: number }[]>([]); error = signal('');
  manager = computed(() => MANAGERS.includes(this.auth.user()?.role ?? ''));
  open = computed(() => ['AGUARDANDO', 'REGULADO'].includes(this.e()?.status ?? ''));
  move = this.fb.nonNullable.group({ situation: 'Em análise', priority: 0, justification: '', observation: '' });
  crit = this.fb.nonNullable.group({ criterion: '' });
  sched = this.fb.nonNullable.group({ agendaId: '', time: '08:00' });
  async ngOnInit() { try { const [sit, crit] = await Promise.all([this.api.situations(), this.manager() ? this.api.criteria() : Promise.resolve([] as string[])]); this.situations.set(sit.filter((s) => s.kind !== 'BAIXA')); this.criteria.set(crit); await this.load(); } catch (e) { this.error.set(errorMessage(e)); } }
  async load() { const d = await this.api.queueEntry(this.id()); this.e.set(d); this.crit.patchValue({ criterion: d.criterion ?? '' }); if (this.open()) { const a = await this.api.queueAgendas(this.id()); this.agendas.set(a); this.sched.patchValue({ agendaId: a[0]?.id ?? '' }); } }
  async doMove() { const v = this.move.getRawValue(); try { await this.api.moveStage(this.id(), { situation: v.situation, justification: v.justification || undefined, observation: v.observation || undefined, priority: v.priority || undefined }); this.toast.ok('Etapa registrada.'); this.move.patchValue({ justification: '', observation: '', priority: 0 }); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async doCrit() { try { await this.api.setCriterion(this.id(), this.crit.getRawValue().criterion || null); this.toast.ok('Critério salvo.'); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async doSchedule() { const v = this.sched.getRawValue(); try { const r = await this.api.scheduleEntry(this.id(), v.agendaId, v.time); this.toast.ok(`Agendado às ${v.time}.`); void r; await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
}
