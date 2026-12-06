import { ChangeDetectionStrategy, Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { Voucher } from '../../core/models';

/** Comprovante do agendamento com senha única e código de barras Code 39 (SVG gerado pela API). */
@Component({
  selector: 'app-comprovante',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <div class="no-print row" style="margin-bottom:14px"><a routerLink="/agenda" class="muted">← Agenda</a><button class="btn btn-sm" (click)="print()">Imprimir</button></div>
      @if (v(); as c) {
        <div class="card voucher" data-testid="comprovante">
          <p class="muted" style="text-transform:uppercase;letter-spacing:.1em">Secretaria Municipal de Saúde · demonstração</p>
          <h1>Comprovante de agendamento</h1>
          <dl class="grid g2" style="margin:18px 0">
            <div><dt class="muted">Paciente</dt><dd><b>{{ c.patient }}</b></dd></div><div><dt class="muted">CNS</dt><dd>{{ c.cns ?? '—' }}</dd></div>
            <div><dt class="muted">Data e hora</dt><dd><b>{{ c.date.split('-').reverse().join('/') }} às {{ c.time }}</b></dd></div><div><dt class="muted">Protocolo</dt><dd>{{ c.protocol }}</dd></div>
            <div><dt class="muted">Especialidade</dt><dd>{{ c.specialty }}</dd></div><div><dt class="muted">Profissional</dt><dd>{{ c.professional }}</dd></div>
            <div><dt class="muted">Local</dt><dd>{{ c.unit }}{{ c.room ? ' · ' + c.room : '' }}</dd></div>
            @if (c.group) { <div><dt class="muted">Grupo</dt><dd>{{ c.group }}</dd></div> }
          </dl>
          @if (c.orientations.length) { <div class="alert alert-info"><b>Orientações e recomendações</b><ul>@for (o of c.orientations; track o.text) { <li><b>{{ o.source }}:</b> {{ o.text }}</li> }</ul></div> }
          @if (c.obs) { <p class="muted">{{ c.obs }}</p> }
          <div [innerHTML]="svg()" aria-label="Código de barras da senha única"></div>
          <p style="text-align:center" class="muted">Senha única <b>{{ c.code }}</b> · compareça 15 minutos antes, com documento e Cartão SUS.</p>
        </div>
      } @else if (error()) { <div class="alert alert-err">{{ error() }}</div> }
    </section>
  `,
})
export class Comprovante implements OnInit {
  id = input.required<string>();
  private api = inject(ApiService); private san = inject(DomSanitizer);
  v = signal<Voucher | null>(null); svg = signal<SafeHtml>(''); error = signal('');
  async ngOnInit() { try { const v = await this.api.voucher(this.id()); this.v.set(v); this.svg.set(this.san.bypassSecurityTrustHtml(v.svg ?? '')); } catch (e) { this.error.set(errorMessage(e)); } }
  print() { window.print(); }
}
