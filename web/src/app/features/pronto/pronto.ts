import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http';
import { EncounterRow, PatientHit, ProntoConfig, ProntoQueue } from '../../core/models';
import { PatientPicker } from '../../shared/patient-picker';
import { ToastService } from '../../shared/toast';

const CLINICAL = ['ADMIN', 'GESTOR', 'MEDICO', 'ENFERMEIRO'];
const STATUS: Record<string, string> = { AGUARDANDO: 'Aguardando classificação', TRIAGEM: 'Classificado', EM_ATENDIMENTO: 'Em atendimento' };

/** Pronto Atendimento: recepção, fila por risco (Manchester) com tempo-alvo, classificação, chamada no painel e atendimento. Atualiza sozinho a cada 15 s. */
@Component({
  selector: 'app-pronto',
  imports: [ReactiveFormsModule, PatientPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Pronto Atendimento</h1><p>Fila ordenada por classificação de risco e ordem de chegada; o tempo-alvo de cada cor é acompanhado em tempo real.</p></div>
        <a class="btn btn-soft" href="/painel" target="_blank" rel="noopener">Abrir painel de TV ↗</a></header>
      @if (q(); as d) {
        <div class="grid g4">
          <div class="card stat"><b>{{ d.stats.waiting }}</b><span>aguardando</span></div><div class="card stat"><b>{{ d.stats.inCare }}</b><span>em atendimento</span></div>
          <div class="card stat"><b [style.color]="d.stats.overdue ? 'var(--err)' : ''">{{ d.stats.overdue }}</b><span>acima do tempo-alvo</span></div><div class="card stat"><b>{{ d.stats.avgWaitMin }} min</b><span>espera média</span></div>
        </div>
        <div class="row" style="margin-bottom:16px">@for (r of d.stats.byRisk; track r.risk) { <span class="risk" [style.background]="r.color">{{ r.n }} · {{ r.name.split(' · ')[0] }}</span> }</div> }

      <form class="card row" [formGroup]="reception" (ngSubmit)="receive()"><div style="flex:1;min-width:260px"><app-patient-picker label="Recepcionar paciente" (picked)="patient.set($event)" /></div>
        <label class="field" style="flex:1;min-width:220px"><span>Queixa principal</span><input class="input" formControlName="complaint" /></label><button class="btn" [disabled]="!patient() || busy()">Incluir na fila</button></form>

      <div class="grid" style="grid-template-columns: minmax(0, 1.6fr) minmax(300px, 1fr); align-items: start">
        <div>
          @for (r of q()?.rows ?? []; track r.id) {
            <button type="button" class="enc" [class.sel]="sel()?.id === r.id" [style.border-left-color]="r.color" (click)="select(r)">
              <span class="enc-top"><b>{{ r.patient }}</b><span class="muted">{{ r.age }} anos</span></span>
              <span class="enc-mid"><span class="risk" [style.background]="r.color" [style.color]="r.risk === 3 ? '#422006' : '#fff'">{{ r.riskName }}</span><span class="badge badge-mute">{{ status[r.status] }}</span>@if (r.overdue) { <span class="badge badge-warn">Acima do alvo ({{ r.maxWait }} min)</span> }</span>
              <span class="muted">{{ r.complaint ?? 'Sem queixa registrada' }} · espera {{ waited(r) }} min{{ r.professional ? ' · ' + r.professional : '' }}</span>
            </button> } @empty { <div class="card muted">Fila vazia.</div> }
        </div>

        <aside class="card" aria-label="Ação sobre o paciente selecionado">
          @if (sel(); as e) {
            <h2>{{ e.patient }}</h2><p class="muted">{{ e.complaint ?? 'Sem queixa' }}</p>
            @if (!clinical()) { <div class="alert alert-info">Classificação, chamada e atendimento são feitos pelos perfis clínicos.</div> }
            @else if (e.status === 'AGUARDANDO') {
              <form class="grid" [formGroup]="triage" (ngSubmit)="doTriage(e)"><h3>Classificação de risco</h3>
                <label class="field"><span>Risco (Manchester)</span><select class="input" formControlName="risk">@for (k of riskKeys(); track k) { <option [ngValue]="+k">{{ cfg()!.risks[k].name }}</option> }</select></label>
                <div class="row"><label class="field" style="min-width:90px"><span>PA</span><input class="input" formControlName="pa" placeholder="120x80" /></label><label class="field" style="min-width:70px"><span>FC</span><input class="input" type="number" formControlName="fc" /></label><label class="field" style="min-width:70px"><span>Temp.</span><input class="input" type="number" step="0.1" formControlName="temp" /></label><label class="field" style="min-width:70px"><span>Sat. %</span><input class="input" type="number" formControlName="sat" /></label><label class="field" style="min-width:70px"><span>Dor 0-10</span><input class="input" type="number" formControlName="dor" /></label></div>
                <button class="btn">Classificar</button></form>
            } @else if (e.status === 'TRIAGEM') {
              <form class="grid" [formGroup]="call" (ngSubmit)="doCall(e)"><h3>Chamar no painel</h3>
                <label class="field"><span>Setor</span><select class="input" formControlName="sector">@for (s of cfg()?.panel?.sectors ?? []; track s) { <option [value]="s">{{ s }}</option> }</select></label>
                <label class="field"><span>Sala (opcional)</span><input class="input" formControlName="room" /></label><button class="btn btn-soft">📢 Chamar</button></form>
              <p style="margin-top:12px"><button class="btn" (click)="start(e)">Iniciar atendimento</button></p>
            } @else {
              <form class="grid" [formGroup]="finish" (ngSubmit)="doFinish(e)"><h3>Finalizar atendimento</h3>
                <label class="field"><span>Avaliação</span><textarea class="input" formControlName="assessment"></textarea></label><label class="field"><span>Conduta</span><textarea class="input" formControlName="plan"></textarea></label>
                <label class="field"><span>CID-10 (opcional)</span><input class="input" formControlName="cid" placeholder="I10" /></label><button class="btn" [disabled]="finish.invalid">Finalizar</button></form> }
          } @else { <p class="muted">Selecione um paciente da fila.</p> }
        </aside>
      </div>
    </section>
  `,
  styles: [`
    .risk { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: .72rem; font-weight: 700; color: #fff; }
    .enc { display: flex; flex-direction: column; gap: 6px; width: 100%; text-align: left; background: var(--surface); border: 0; border-left: 8px solid #94a3b8; border-radius: 18px; padding: 12px 16px; margin-bottom: 10px; box-shadow: var(--shadow); font: inherit; color: var(--ink); cursor: pointer; }
    .enc.sel { outline: 2px solid var(--primary); } .enc-top { display: flex; justify-content: space-between; } .enc-mid { display: flex; flex-wrap: wrap; gap: 6px; }
  `],
})
export class Pronto implements OnInit {
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService); private auth = inject(AuthService); private destroy = inject(DestroyRef);
  picker = viewChild(PatientPicker);
  readonly status = STATUS; q = signal<ProntoQueue | null>(null); cfg = signal<ProntoConfig | null>(null); sel = signal<EncounterRow | null>(null); patient = signal<PatientHit | null>(null); busy = signal(false); now = signal(Date.now());
  clinical = computed(() => CLINICAL.includes(this.auth.user()?.role ?? ''));
  riskKeys = computed(() => Object.keys(this.cfg()?.risks ?? {}));
  reception = this.fb.nonNullable.group({ complaint: '' });
  triage = this.fb.nonNullable.group({ risk: 3, pa: '', fc: '', temp: '', sat: '', dor: '' });
  call = this.fb.nonNullable.group({ sector: 'Consultório 1', room: '' });
  finish = this.fb.nonNullable.group({ assessment: ['', [Validators.required, Validators.minLength(3)]], plan: ['', [Validators.required, Validators.minLength(3)]], cid: '' });
  constructor() { interval(15_000).pipe(takeUntilDestroyed()).subscribe(() => void this.load()); interval(30_000).pipe(takeUntilDestroyed()).subscribe(() => this.now.set(Date.now())); }
  waited(r: EncounterRow) { return Math.max(r.waitMin, Math.round((this.now() - new Date(r.arrivedAt).getTime()) / 60_000)); }
  async ngOnInit() { try { this.cfg.set(await this.api.prontoConfig()); this.call.patchValue({ sector: this.cfg()!.panel.sectors[1] ?? this.cfg()!.panel.sectors[0] }); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async load() { try { const d = await this.api.prontoQueue(); this.q.set(d); const cur = this.sel(); if (cur) this.sel.set(d.rows.find((r) => r.id === cur.id) ?? null); } catch { /* mantém a última leitura */ } }
  select(r: EncounterRow) { this.sel.set(r); if (r.risk) this.triage.patchValue({ risk: r.risk }); }
  async receive() { this.busy.set(true); try { await this.api.prontoReceive({ patientId: this.patient()!.id, complaint: this.reception.getRawValue().complaint || undefined }); this.toast.ok('Paciente incluído na fila.'); this.picker()?.reset(); this.patient.set(null); this.reception.reset(); await this.load(); } catch (e) { this.toast.err(errorMessage(e)); } finally { this.busy.set(false); } }
  async doTriage(e: EncounterRow) {
    const v = this.triage.getRawValue(); const num = (x: string) => (x === '' ? undefined : Number(x));
    try { const r = await this.api.prontoTriage(e.id, { risk: v.risk, vitals: { pa: v.pa, fc: num(v.fc), temp: num(v.temp), sat: num(v.sat), dor: num(v.dor) } }); this.toast.ok(`Classificado: ${r.risk}.`); await this.load(); } catch (er) { this.toast.err(errorMessage(er)); }
  }
  async doCall(e: EncounterRow) { const v = this.call.getRawValue(); try { await this.api.prontoCall(e.id, { sector: v.sector, room: v.room || undefined }); this.toast.ok('Chamada enviada ao painel.'); } catch (er) { this.toast.err(errorMessage(er)); } }
  async start(e: EncounterRow) { try { await this.api.prontoStart(e.id); this.toast.ok('Atendimento iniciado.'); await this.load(); } catch (er) { this.toast.err(errorMessage(er)); } }
  async doFinish(e: EncounterRow) { const v = this.finish.getRawValue(); try { await this.api.prontoFinish(e.id, { assessment: v.assessment, plan: v.plan, cid: v.cid || undefined }); this.toast.ok('Atendimento finalizado.'); this.finish.reset(); this.sel.set(null); await this.load(); } catch (er) { this.toast.err(errorMessage(er)); } }
}
