import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ChartData } from '../core/models';

const PALETTE = ['#E11D48', '#0EA5E9', '#16A34A', '#F59E0B', '#8B5CF6', '#14B8A6', '#F97316', '#64748B', '#EC4899', '#84CC16'];
const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** Gráfico desenhado em SVG puro (barras, colunas, linha, pizza/rosca e indicador), sem biblioteca externa. */
@Component({
  selector: 'app-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure class="chart" [attr.aria-label]="data().title">
      <figcaption>
        <b>{{ data().title }}</b>
        <span class="muted">{{ data().summary }}</span>
      </figcaption>
      @switch (mode()) {
        @case ('value') { <div class="kpi"><strong>{{ total() }}</strong><small>{{ data().unit ?? '' }}</small></div> }
        @case ('pie') {
          <div class="pie-wrap">
            <svg viewBox="0 0 120 120" width="150" height="150" role="img" [attr.aria-label]="'Distribuição: ' + data().title">
              @for (s of slices(); track s.label) { <circle cx="60" cy="60" r="40" fill="none" [attr.stroke]="s.color" stroke-width="22" [attr.stroke-dasharray]="s.dash" [attr.stroke-dashoffset]="s.offset" transform="rotate(-90 60 60)"><title>{{ s.label }}: {{ s.text }}</title></circle> }
              <text x="60" y="64" text-anchor="middle" class="pie-total">{{ total() }}</text>
            </svg>
            <ul class="legend">@for (s of slices(); track s.label) { <li><i [style.background]="s.color"></i>{{ s.label }} <b>{{ s.text }}</b></li> }</ul>
          </div>
        }
        @case ('bars') {
          <div class="hbars">@for (r of rows(); track r.label) { <div class="hbar"><span class="hb-label" [title]="r.label">{{ r.label }}</span><span class="hb-track"><span class="hb-fill" [style.width.%]="r.pct" [style.background]="r.color"></span></span><b>{{ r.text }}</b></div> }</div>
        }
        @default {
          <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" class="plot" role="img" [attr.aria-label]="'Série: ' + data().title">
            @for (g of grid(); track g.y) { <line [attr.x1]="PAD" [attr.x2]="W - 8" [attr.y1]="g.y" [attr.y2]="g.y" class="grid" /><text [attr.x]="PAD - 4" [attr.y]="g.y + 3" text-anchor="end" class="axis">{{ g.text }}</text> }
            @if (mode() === 'line') { <polyline [attr.points]="line()" fill="none" stroke="#E11D48" stroke-width="2.2" /> @for (p of pts(); track p.label) { <circle [attr.cx]="p.x" [attr.cy]="p.y" r="3" fill="#E11D48"><title>{{ p.label }}: {{ p.text }}</title></circle> } }
            @else { @for (p of pts(); track p.label) { <rect [attr.x]="p.x - p.w / 2" [attr.y]="p.y" [attr.width]="p.w" [attr.height]="H - BOT - p.y" rx="3" fill="#E11D48"><title>{{ p.label }}: {{ p.text }}</title></rect> } }
            @for (p of pts(); track p.label; let i = $index) { @if (i % step() === 0) { <text [attr.x]="p.x" [attr.y]="H - 8" text-anchor="middle" class="axis">{{ p.label }}</text> } }
          </svg>
        }
      }
    </figure>
  `,
})
export class ChartView {
  data = input.required<ChartData>();
  readonly W = 460; readonly H = 200; readonly PAD = 40; readonly BOT = 26;
  mode = computed(() => (this.data().labels.length === 0 ? 'value' : this.data().kind === 'columns' ? 'col' : this.data().kind));
  private vals = computed(() => this.data().series[0]?.values ?? []);
  total = computed(() => fmt(this.data().total));
  rows = computed(() => { const v = this.vals(), max = Math.max(...v, 1); return this.data().labels.map((label, i) => ({ label, pct: (v[i] / max) * 100, text: fmt(v[i]), color: PALETTE[i % PALETTE.length] })); });
  slices = computed(() => { const v = this.vals(), sum = v.reduce((a, b) => a + b, 0) || 1, c = 2 * Math.PI * 40; let acc = 0; return this.data().labels.map((label, i) => { const part = (v[i] / sum) * c; const s = { label, text: `${fmt(v[i])} (${Math.round((v[i] / sum) * 100)}%)`, color: PALETTE[i % PALETTE.length], dash: `${part} ${c - part}`, offset: -acc }; acc += part; return s; }); });
  private scale = computed(() => { const v = this.vals(); const max = Math.max(...v, 1); return { max, y: (n: number) => this.H - this.BOT - (n / max) * (this.H - this.BOT - 14) }; });
  pts = computed(() => { const v = this.vals(), n = Math.max(v.length, 1), inner = this.W - this.PAD - 8, sc = this.scale(); return this.data().labels.map((label, i) => ({ label, text: fmt(v[i]), x: this.PAD + (inner / n) * (i + 0.5), y: sc.y(v[i]), w: Math.min(26, (inner / n) * 0.65) })); });
  line = computed(() => this.pts().map((p) => `${p.x},${p.y}`).join(' '));
  grid = computed(() => { const sc = this.scale(); return [0, 0.5, 1].map((f) => ({ y: sc.y(sc.max * f), text: fmt(sc.max * f) })); });
  step = computed(() => Math.max(1, Math.ceil(this.data().labels.length / 8)));
}
