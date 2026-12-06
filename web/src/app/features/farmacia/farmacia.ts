import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { errorMessage } from '../../core/http';
import { BmpoRow, Competence, Item, Lot, Overview, PatientHit, Ref, RequisitionRow, RequisitionView, SupplyRow } from '../../core/models';
import { PatientPicker } from '../../shared/patient-picker';
import { ToastService } from '../../shared/toast';

type Tab = 'estoque' | 'requisicoes' | 'compras' | 'portaria' | 'abastecimento' | 'competencias';
const TABS: [Tab, string][] = [['estoque', 'Estoque e dispensação'], ['requisicoes', 'Requisições'], ['compras', 'Compras'], ['portaria', 'Portaria 344'], ['abastecimento', 'Abastecimento'], ['competencias', 'Competências']];
const thisMonth = () => new Date().toISOString().slice(0, 7);

/** Central de Medicamentos: estoque FEFO, dispensação, requisições entre locais, sugestão de compra, Portaria 344, abastecimento e competências. */
@Component({
  selector: 'app-farmacia',
  imports: [ReactiveFormsModule, DatePipe, PatientPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Central de Medicamentos</h1><p>Estoque por lote e validade (FEFO), dispensação com controle especial, requisições entre locais e relatórios sanitários.</p></div></header>
      <nav class="tabs" aria-label="Seções">@for (t of tabs; track t[0]) { <button type="button" [class.on]="tab() === t[0]" (click)="go(t[0])">{{ t[1] }}</button> }</nav>

      @switch (tab()) {
        @case ('estoque') {
          @if (ov(); as o) { <div class="grid g4"><div class="card stat"><b>{{ o.items }}</b><span>itens cadastrados</span></div><div class="card stat"><b>{{ o.soonCount }}</b><span>lotes vencem em 60 dias</span></div><div class="card stat"><b>{{ o.expiredCount }}</b><span>lotes vencidos</span></div><div class="card stat"><b>{{ o.lowCount }}</b><span>abaixo do estoque mínimo</span></div></div>
            <div class="grid g2" style="align-items:start">
              <div class="card"><h2>Abaixo do mínimo</h2><div class="table-wrap"><table class="t"><thead><tr><th>Item</th><th>Local</th><th>Saldo</th><th>Mínimo</th></tr></thead><tbody>@for (l of o.low; track l.itemId + l.unitId) { <tr><td>{{ l.item }}</td><td>{{ l.unit }}</td><td><span class="badge badge-warn">{{ l.qty }}</span></td><td>{{ l.min }}</td></tr> } @empty { <tr><td colspan="4" class="muted">Nenhum item abaixo do mínimo.</td></tr> }</tbody></table></div></div>
              <div class="card"><h2>Vencimento próximo (60 dias)</h2><div class="table-wrap"><table class="t"><thead><tr><th>Item</th><th>Lote</th><th>Validade</th><th>Qtd</th></tr></thead><tbody>@for (l of o.soon; track l.id) { <tr><td>{{ l.item }}</td><td>{{ l.lot }}</td><td>{{ l.expiry | date: 'dd/MM/yyyy' }}</td><td>{{ l.qty }}</td></tr> } @empty { <tr><td colspan="4" class="muted">Nada a vencer.</td></tr> }</tbody></table></div></div>
            </div> }
          <div class="grid g2" style="align-items:start">
            <form class="card grid" [formGroup]="dispenseForm" (ngSubmit)="dispense()"><h2>Dispensar (baixa FEFO)</h2>
              <label class="field"><span>Medicamento</span><select class="input" formControlName="itemId">@for (i of items(); track i.id) { <option [value]="i.id">{{ i.name }}{{ i.controlled ? ' ⚠ ' + i.list344 : '' }}</option> }</select></label>
              <label class="field"><span>Local</span><select class="input" formControlName="unitId">@for (u of units(); track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
              <app-patient-picker (picked)="patient.set($event)" />
              <div class="row"><label class="field"><span>Quantidade</span><input class="input" type="number" min="1" formControlName="qty" /></label><label class="field"><span>Receita (controlados)</span><input class="input" formControlName="prescriptionNumber" placeholder="NR-0001" /></label></div>
              <button class="btn" [disabled]="dispenseForm.invalid || !patient() || busy()">Dispensar</button></form>
            @if (canManage()) { <form class="card grid" [formGroup]="entryForm" (ngSubmit)="entry()"><h2>Entrada de estoque</h2>
              <label class="field"><span>Medicamento</span><select class="input" formControlName="itemId">@for (i of items(); track i.id) { <option [value]="i.id">{{ i.name }}</option> }</select></label>
              <label class="field"><span>Local</span><select class="input" formControlName="unitId">@for (u of units(); track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
              <div class="row"><label class="field"><span>Lote</span><input class="input" formControlName="lot" /></label><label class="field"><span>Validade</span><input class="input" type="date" formControlName="expiry" /></label></div>
              <div class="row"><label class="field"><span>Quantidade</span><input class="input" type="number" min="1" formControlName="qty" /></label><label class="field"><span>Custo unitário</span><input class="input" type="number" step="0.01" min="0" formControlName="cost" /></label></div>
              <button class="btn btn-soft" [disabled]="entryForm.invalid || busy()">Registrar entrada</button></form> }
          </div>
          <div class="card"><h2>Lotes em estoque (por validade)</h2><div class="table-wrap"><table class="t"><thead><tr><th>Item</th><th>Local</th><th>Lote</th><th>Validade</th><th>Qtd</th></tr></thead><tbody>@for (l of lots().slice(0, 40); track l.id) { <tr><td>{{ l.item }}</td><td>{{ l.unit }}</td><td>{{ l.lot }}</td><td>{{ l.expiry | date: 'dd/MM/yyyy' }}</td><td>{{ l.qty }}</td></tr> }</tbody></table></div></div>
        }
        @case ('requisicoes') {
          <div class="grid g2" style="align-items:start">
            <form class="card grid" [formGroup]="reqForm" (ngSubmit)="createReq()"><h2>Nova requisição entre locais</h2>
              <label class="field"><span>Local solicitante</span><select class="input" formControlName="fromUnitId">@for (u of units(); track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
              <label class="field"><span>Local de estoque</span><select class="input" formControlName="toUnitId">@for (u of units(); track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
              <label class="field"><span>Item</span><select class="input" formControlName="itemId">@for (i of items(); track i.id) { <option [value]="i.id">{{ i.name }}</option> }</select></label>
              <div class="row"><label class="field"><span>Quantidade</span><input class="input" type="number" min="1" formControlName="qty" /></label><label class="field" style="flex:1"><span>Observação do pedido</span><input class="input" formControlName="note" /></label></div>
              <button class="btn" [disabled]="reqForm.invalid">Solicitar</button></form>
            <div class="card"><h2>Requisições</h2><div class="table-wrap"><table class="t"><thead><tr><th>Número</th><th>De → Para</th><th>Situação</th><th></th></tr></thead><tbody>@for (r of reqs(); track r.id) { <tr><td>{{ r.number }}</td><td>{{ r.from }} → {{ r.to }}</td><td><span class="badge" [class.badge-ok]="r.status === 'ATENDIDA'">{{ r.status }}</span></td><td><button class="btn btn-soft btn-sm" (click)="viewReq(r.id)">Verificar</button></td></tr> } @empty { <tr><td colspan="4" class="muted">Nenhuma requisição.</td></tr> }</tbody></table></div></div>
          </div>
          @if (reqView(); as v) { <div class="card" data-testid="requisicao"><h2>{{ v.number }} — {{ v.from }} → {{ v.to }}</h2>
            <div class="table-wrap"><table class="t"><thead><tr><th>Item</th><th>Pedido</th><th>Atendido</th><th>Saldo no destino</th><th>Observação</th><th>Entregas previstas</th></tr></thead><tbody>@for (l of v.lines; track l.lineId) { <tr><td>{{ l.item }}</td><td>{{ l.qty }}</td><td>{{ l.servedQty }}</td><td><span class="badge" [class.badge-ok]="l.enough" [class.badge-warn]="!l.enough">{{ l.destBalance }}</span></td><td>{{ l.note ?? '—' }}</td><td class="muted">@for (p of l.pending; track p.number) { {{ p.number }}: {{ p.qty }}{{ p.expectedDate ? ' em ' + p.expectedDate : '' }}; } @empty { — }</td></tr> }</tbody></table></div>
            @if (canManage() && v.status !== 'ATENDIDA' && v.status !== 'CANCELADA') { <p><button class="btn" (click)="serve(v.id)">Atender requisição</button></p> } </div> }
        }
        @case ('compras') {
          <div class="card"><h2>Sugestão de requisição de compra</h2><p class="muted">Itens abaixo do mínimo no local; a quantidade repõe o estoque até o dobro do mínimo.</p>
            <label class="field" style="max-width:360px"><span>Local</span><select class="input" [value]="purchaseUnit()" (change)="loadPurchase($any($event.target).value)">@for (u of units(); track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
            <div class="table-wrap"><table class="t"><thead><tr><th>Item</th><th>Saldo</th><th>Mínimo</th><th>Sugerido</th></tr></thead><tbody>@for (s of purchase(); track s.itemId) { <tr><td>{{ s.item }}</td><td>{{ s.balance }}</td><td>{{ s.min }}</td><td><b>{{ s.qty }}</b></td></tr> } @empty { <tr><td colspan="4" class="muted">Nenhum item abaixo do mínimo neste local.</td></tr> }</tbody></table></div></div>
        }
        @case ('portaria') {
          <div class="card"><h2>BMPO — Balanço de substâncias de controle especial</h2>
            <form class="row" [formGroup]="bmpoForm" (ngSubmit)="loadBmpo()"><label class="field"><span>Período</span><select class="input" formControlName="tipo"><option value="TRIMESTRAL">Trimestral</option><option value="ANUAL">Anual</option></select></label><label class="field"><span>Ano</span><input class="input" type="number" formControlName="ano" /></label><label class="field"><span>Trimestre</span><input class="input" type="number" min="1" max="4" formControlName="tri" /></label><button class="btn btn-soft">Atualizar</button></form>
            <div class="table-wrap"><table class="t"><thead><tr><th>Substância</th><th>Lista</th><th>Saldo inicial</th><th>Entradas</th><th>Saídas</th><th>Perdas</th><th>Saldo final</th></tr></thead><tbody>@for (r of bmpo(); track r.item) { <tr><td>{{ r.item }}</td><td><span class="badge badge-warn">{{ r.list }}</span></td><td>{{ r.initial }}</td><td>{{ r.entries }}</td><td>{{ r.outputs }}</td><td>{{ r.losses }}</td><td>{{ r.final }}</td></tr> }</tbody></table></div></div>
          <div class="card"><h2>RMNRA — Notificações de Receita “A”</h2><label class="field" style="max-width:200px"><span>Mês</span><input class="input" type="month" [value]="rmMonth()" (change)="loadRmnra($any($event.target).value)" /></label>
            <div class="table-wrap"><table class="t"><thead><tr><th>Data</th><th>Notificação</th><th>Paciente</th><th>Item</th><th>Qtd</th></tr></thead><tbody>@for (r of rmnra(); track $index) { <tr><td>{{ r.date.split('-').reverse().join('/') }}</td><td>{{ r.notification }}</td><td>{{ r.patient }}</td><td>{{ r.item }}</td><td>{{ r.qty }}</td></tr> } @empty { <tr><td colspan="5" class="muted">Sem dispensações da lista A no mês.</td></tr> }</tbody></table></div></div>
          <div class="card"><h2>Livro de registro</h2><div class="row"><label class="field"><span>Substância controlada</span><select class="input" [value]="bookItem()" (change)="loadLivro($any($event.target).value)"><option value="">Selecione…</option>@for (i of controlled(); track i.id) { <option [value]="i.id">{{ i.name }}</option> }</select></label></div>
            @if (livro(); as lv) { <p class="muted">Saldo inicial {{ lv.initial }} · saldo final {{ lv.final }}</p><div class="table-wrap"><table class="t"><thead><tr><th>Data</th><th>Tipo</th><th>Documento</th><th>Paciente</th><th>Entrada</th><th>Saída</th><th>Saldo</th></tr></thead><tbody>@for (e of lv.entries; track $index) { <tr><td>{{ e.date.split('-').reverse().join('/') }}</td><td>{{ e.kind }}</td><td>{{ e.document }}</td><td>{{ e.patient }}</td><td>{{ e.entry || '' }}</td><td>{{ e.output || '' }}</td><td>{{ e.balance }}</td></tr> }</tbody></table></div> } </div>
        }
        @case ('abastecimento') {
          <div class="card"><h2>Abastecimento dos pontos de distribuição</h2><p class="muted">Consumo dos últimos 30 dias e dias que o estoque atual consegue suprir.</p>
            <div class="table-wrap"><table class="t"><thead><tr><th>Item</th><th>Local</th><th>Estoque</th><th>Consumo (30 d)</th><th>Por dia</th><th>Cobertura</th></tr></thead><tbody>@for (r of supply().slice(0, 50); track r.itemId + r.unitId) { <tr><td>{{ r.item }}</td><td>{{ r.unit }}</td><td>{{ r.balance }}</td><td>{{ r.consumption }}</td><td>{{ r.daily }}</td><td>@if (r.coverageDays === null) { — } @else { <span class="badge" [class.badge-warn]="r.coverageDays < 15" [class.badge-ok]="r.coverageDays >= 15">{{ r.coverageDays }} dias</span> }</td></tr> }</tbody></table></div></div>
        }
        @case ('competencias') {
          <div class="card"><h2>Competências de estoque</h2><p class="muted">Com a competência fechada, as movimentações do mês ficam bloqueadas.</p>
            @if (canManage()) { <form class="row" [formGroup]="compForm" (ngSubmit)="closeComp()"><label class="field"><span>Competência</span><input class="input" type="month" formControlName="month" /></label><button class="btn btn-danger">Fechar</button><button type="button" class="btn btn-soft" (click)="openComp()">Abrir</button></form> }
            <div class="table-wrap"><table class="t"><thead><tr><th>Competência</th><th>Situação</th><th>Fechada em</th></tr></thead><tbody>@for (c of comps(); track c.id) { <tr><td>{{ c.month }}</td><td><span class="badge" [class.badge-warn]="c.status === 'FECHADA'">{{ c.status }}</span></td><td>{{ c.closedAt ? (c.closedAt | date: 'dd/MM/yyyy HH:mm') : '—' }}</td></tr> } @empty { <tr><td colspan="3" class="muted">Todas as competências estão abertas.</td></tr> }</tbody></table></div></div>
        }
      }
    </section>
  `,
})
export class Farmacia implements OnInit {
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService); private auth = inject(AuthService);
  picker = viewChild(PatientPicker);
  readonly tabs = TABS; tab = signal<Tab>('estoque'); busy = signal(false);
  ov = signal<Overview | null>(null); items = signal<Item[]>([]); lots = signal<Lot[]>([]); ref = signal<Ref | null>(null); patient = signal<PatientHit | null>(null);
  reqs = signal<RequisitionRow[]>([]); reqView = signal<RequisitionView | null>(null); purchase = signal<{ itemId: string; item: string; balance: number; min: number; qty: number }[]>([]); purchaseUnit = signal('');
  bmpo = signal<BmpoRow[]>([]); rmnra = signal<{ date: string; notification: string; patient: string; item: string; qty: number }[]>([]); rmMonth = signal(thisMonth()); livro = signal<Awaited<ReturnType<ApiService['livro']>> | null>(null); bookItem = signal('');
  supply = signal<SupplyRow[]>([]); comps = signal<Competence[]>([]);
  units = computed(() => this.ref()?.units.filter((u) => ['FARMACIA', 'ALMOXARIFADO', 'UBS', 'PA'].includes(u.type)) ?? []);
  controlled = computed(() => this.items().filter((i) => i.controlled));
  canManage = computed(() => ['ADMIN', 'GESTOR', 'FARMACEUTICO'].includes(this.auth.user()?.role ?? ''));
  dispenseForm = this.fb.nonNullable.group({ itemId: ['', Validators.required], unitId: ['', Validators.required], qty: [1, [Validators.required, Validators.min(1)]], prescriptionNumber: '' });
  entryForm = this.fb.nonNullable.group({ itemId: ['', Validators.required], unitId: ['', Validators.required], lot: ['', Validators.required], expiry: ['', Validators.required], qty: [1, [Validators.required, Validators.min(1)]], cost: 0 });
  reqForm = this.fb.nonNullable.group({ fromUnitId: ['', Validators.required], toUnitId: ['', Validators.required], itemId: ['', Validators.required], qty: [1, [Validators.required, Validators.min(1)]], note: '' });
  bmpoForm = this.fb.nonNullable.group({ tipo: 'TRIMESTRAL', ano: new Date().getFullYear(), tri: 1 });
  compForm = this.fb.nonNullable.group({ month: thisMonth() });

  async ngOnInit() {
    try {
      const [ref, items] = await Promise.all([this.api.ref(), this.api.items()]); this.ref.set(ref); this.items.set(items);
      const farm = ref.units.find((u) => u.type === 'FARMACIA') ?? ref.units[0], almox = ref.units.find((u) => u.type === 'ALMOXARIFADO') ?? ref.units[0];
      this.dispenseForm.patchValue({ itemId: items[0]?.id, unitId: farm?.id }); this.entryForm.patchValue({ itemId: items[0]?.id, unitId: farm?.id }); this.reqForm.patchValue({ itemId: items[0]?.id, fromUnitId: farm?.id, toUnitId: almox?.id }); this.purchaseUnit.set(farm?.id ?? '');
      await this.refreshStock();
    } catch (e) { this.toast.err(errorMessage(e)); }
  }
  async refreshStock() { const [ov, lots] = await Promise.all([this.api.overview(), this.api.lots({})]); this.ov.set(ov); this.lots.set(lots); }
  async go(t: Tab) {
    this.tab.set(t);
    try {
      if (t === 'requisicoes') this.reqs.set(await this.api.requisitions());
      if (t === 'compras') await this.loadPurchase(this.purchaseUnit());
      if (t === 'portaria') { await this.loadBmpo(); await this.loadRmnra(this.rmMonth()); }
      if (t === 'abastecimento') this.supply.set((await this.api.supply({ days: 30 })).rows);
      if (t === 'competencias') this.comps.set(await this.api.competences());
    } catch (e) { this.toast.err(errorMessage(e)); }
  }
  async dispense() {
    this.busy.set(true); const v = this.dispenseForm.getRawValue();
    try { const r = await this.api.dispense({ itemId: v.itemId, unitId: v.unitId, qty: v.qty, patientId: this.patient()?.id, prescriptionNumber: v.prescriptionNumber || null }); this.toast.ok(r.message); if (r.warn) this.toast.warn(r.warn); this.picker()?.reset(); this.patient.set(null); this.dispenseForm.patchValue({ qty: 1, prescriptionNumber: '' }); await this.refreshStock(); }
    catch (e) { this.toast.err(errorMessage(e)); } finally { this.busy.set(false); }
  }
  async entry() { this.busy.set(true); try { await this.api.entry(this.entryForm.getRawValue()); this.toast.ok('Entrada registrada e estoque atualizado.'); this.entryForm.patchValue({ lot: '', qty: 1 }); await this.refreshStock(); } catch (e) { this.toast.err(errorMessage(e)); } finally { this.busy.set(false); } }
  async createReq() { const v = this.reqForm.getRawValue(); try { await this.api.createRequisition({ fromUnitId: v.fromUnitId, toUnitId: v.toUnitId, lines: [{ itemId: v.itemId, qty: v.qty, note: v.note || undefined }] }); this.toast.ok('Requisição registrada.'); this.reqs.set(await this.api.requisitions()); } catch (e) { this.toast.err(errorMessage(e)); } }
  async viewReq(id: string) { try { this.reqView.set(await this.api.requisition(id)); } catch (e) { this.toast.err(errorMessage(e)); } }
  async serve(id: string) { try { const r = await this.api.serveRequisition(id); this.toast.ok(`Requisição ${r.status.toLowerCase()}.`); this.reqs.set(await this.api.requisitions()); await this.viewReq(id); await this.refreshStock(); } catch (e) { this.toast.err(errorMessage(e)); } }
  async loadPurchase(unitId: string) { this.purchaseUnit.set(unitId); try { this.purchase.set(await this.api.suggestPurchase(unitId)); } catch (e) { this.toast.err(errorMessage(e)); } }
  async loadBmpo() { try { this.bmpo.set(await this.api.bmpo(this.bmpoForm.getRawValue())); } catch (e) { this.toast.err(errorMessage(e)); } }
  async loadRmnra(m: string) { this.rmMonth.set(m); try { this.rmnra.set((await this.api.rmnra(m)).rows); } catch (e) { this.toast.err(errorMessage(e)); } }
  async loadLivro(id: string) { this.bookItem.set(id); if (!id) { this.livro.set(null); return; } try { const f = this.bmpoForm.getRawValue(); this.livro.set(await this.api.livro(id, { tipo: 'ANUAL', ano: f.ano })); } catch (e) { this.toast.err(errorMessage(e)); } }
  async closeComp() { try { await this.api.closeCompetence(this.compForm.getRawValue().month); this.toast.ok('Competência fechada.'); this.comps.set(await this.api.competences()); } catch (e) { this.toast.err(errorMessage(e)); } }
  async openComp() { try { await this.api.openCompetence(this.compForm.getRawValue().month); this.toast.ok('Competência aberta.'); this.comps.set(await this.api.competences()); } catch (e) { this.toast.err(errorMessage(e)); } }
}
