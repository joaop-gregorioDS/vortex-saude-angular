import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { ChartData, DashboardInfo, Ref } from '../../core/models';
import { ChartView } from '../../shared/charts';
import { ToastService } from '../../shared/toast';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Dashboards por perfil: o servidor executa os indicadores e o Angular desenha os gráficos em SVG. */
@Component({
  selector: 'app-dashboards',
  imports: [ReactiveFormsModule, ChartView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Dashboards</h1><p>Indicadores liberados para o seu perfil, com filtro de período e unidade.</p></div></header>
      <nav class="tabs" aria-label="Dashboards">@for (d of dashes(); track d.id) { <button type="button" [class.on]="current() === d.id" (click)="open(d.id)">{{ d.title }}</button> }</nav>
      <form class="card row" [formGroup]="f" (ngSubmit)="reload()">
        <label class="field"><span>De</span><input class="input" type="date" formControlName="from" /></label>
        <label class="field"><span>Até</span><input class="input" type="date" formControlName="to" /></label>
        <label class="field"><span>Unidade</span><select class="input" formControlName="unitId"><option value="">Todas</option>@for (u of ref()?.units ?? []; track u.id) { <option [value]="u.id">{{ u.name }}</option> }</select></label>
        <button class="btn">Aplicar</button>
      </form>
      @if (loading()) { <p class="muted">Calculando indicadores…</p> }
      <div class="grid g2" data-testid="charts">@for (c of charts(); track c.id) { <div class="card">@if (c.error) { <b>{{ c.title }}</b><p class="muted">Indisponível: {{ c.error }}</p> } @else { <app-chart [data]="c" /> }</div> }</div>
    </section>
  `,
})
export class Dashboards implements OnInit {
  private api = inject(ApiService); private fb = inject(FormBuilder); private toast = inject(ToastService);
  dashes = signal<DashboardInfo[]>([]); current = signal(''); charts = signal<ChartData[]>([]); loading = signal(false); ref = signal<Ref | null>(null);
  f = this.fb.nonNullable.group({ from: iso(new Date(Date.now() - 90 * 86_400_000)), to: iso(new Date()), unitId: '' });
  async ngOnInit() { try { const [d, ref] = await Promise.all([this.api.dashboards(), this.api.ref()]); this.dashes.set(d.dashboards); this.ref.set(ref); if (d.dashboards[0]) await this.open(d.dashboards[0].id); } catch (e) { this.toast.err(errorMessage(e)); } }
  async open(id: string) { this.current.set(id); await this.reload(); }
  async reload() { const id = this.current(); if (!id) return; this.loading.set(true); try { this.charts.set((await this.api.charts(id, this.f.getRawValue())).charts as ChartData[]); } catch (e) { this.charts.set([]); this.toast.err(errorMessage(e)); } finally { this.loading.set(false); } }
}
