import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { PanelCall, PanelPublic } from '../../core/models';
import { freshCalls, fillTemplate, spoken } from '../../shared/panel-utils';

/** Painel de chamadas para TV: tela cheia, pública (sem login) e só com iniciais. Atualiza a cada 3 s, com aviso sonoro e voz (pt-BR). */
@Component({
  selector: 'app-painel',
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main class="tv" [style.--tv]="data()?.color ?? '#e11d48'">
      <header><h1>{{ data()?.title ?? 'Chamadas' }}</h1><span class="clock">{{ now() | date: 'HH:mm' }}</span>
        @if (!audio()) { <button class="enable" (click)="enableAudio()">🔊 Ativar som e voz</button> }</header>
      <section class="current" aria-live="assertive" [class.flash]="flash()">
        @if (current(); as c) { <div class="who">{{ c.initials }}</div><div class="where">{{ c.sector }}@if (c.room) { <small> · sala {{ c.room }}</small> }</div><div class="phrase" data-testid="frase">{{ phrase(c) }}</div> }
        @else { <div class="where">Aguarde ser chamado</div> }
      </section>
      <section class="history"><h2>Últimas chamadas</h2><ul>@for (c of history(); track c.id) { <li><b>{{ c.initials }}</b><span>{{ c.sector }}{{ c.room ? ' · sala ' + c.room : '' }}</span><time>{{ c.calledAt | date: 'HH:mm' }}</time></li> }</ul></section>
      <footer>{{ news() }}</footer>
    </main>
  `,
  styles: [`
    :host { display: block; }
    .tv { min-height: 100vh; display: grid; grid-template-columns: 2fr 1fr; grid-template-rows: auto 1fr auto; gap: 24px; padding: 28px 40px; background: radial-gradient(circle at 20% 10%, color-mix(in srgb, var(--tv) 35%, #0b1220), #0b1220 60%); color: #fff; }
    header { grid-column: 1 / -1; display: flex; align-items: center; gap: 20px; } h1 { font-size: 2.2rem; margin: 0; flex: 1; } .clock { font-size: 2.4rem; font-weight: 800; }
    .enable { border: 0; border-radius: 999px; padding: 10px 18px; font: inherit; font-weight: 700; background: #fff; color: #0b1220; cursor: pointer; }
    .current { background: rgba(255,255,255,.07); border-radius: 36px; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 40px; transition: background .4s; } .current.flash { background: color-mix(in srgb, var(--tv) 55%, transparent); }
    .who { font-size: clamp(4rem, 12vw, 9rem); font-weight: 800; letter-spacing: .04em; line-height: 1; } .where { font-size: clamp(2rem, 5vw, 4rem); font-weight: 700; margin-top: 12px; } .where small { opacity: .8; } .phrase { margin-top: 18px; font-size: 1.4rem; opacity: .85; }
    .history { background: rgba(255,255,255,.07); border-radius: 36px; padding: 28px; } .history h2 { margin: 0 0 14px; font-size: 1.2rem; opacity: .8; } .history ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
    .history li { display: grid; grid-template-columns: 150px 1fr auto; gap: 10px; align-items: baseline; font-size: 1.35rem; border-bottom: 1px solid rgba(255,255,255,.12); padding-bottom: 10px; } .history b { font-size: 1.5rem; white-space: nowrap; } .history time { opacity: .7; }
    footer { grid-column: 1 / -1; font-size: 1.5rem; text-align: center; opacity: .9; min-height: 2.4rem; }
    @media (max-width: 900px) { .tv { grid-template-columns: 1fr; } }
  `],
})
export class Painel implements OnInit {
  private api = inject(ApiService); private destroy = inject(DestroyRef);
  data = signal<PanelPublic | null>(null); now = signal(new Date()); audio = signal(false); flash = signal(false); newsIdx = signal(0); private lastId: string | null = null; private ctx: AudioContext | null = null;
  current = computed(() => this.data()?.calls[0] ?? null);
  history = computed(() => (this.data()?.calls ?? []).slice(1, 7));
  news = computed(() => { const n = this.data()?.news ?? []; return n.length ? n[this.newsIdx() % n.length] : ''; });
  constructor() {
    interval(3000).pipe(takeUntilDestroyed()).subscribe(() => void this.poll()); interval(1000).pipe(takeUntilDestroyed()).subscribe(() => this.now.set(new Date()));
    interval(8000).pipe(takeUntilDestroyed()).subscribe(() => this.newsIdx.update((i) => i + 1));
  }
  ngOnInit() { void this.poll(); }
  phrase(c: PanelCall) { return fillTemplate(this.data()?.template ?? '{iniciais}, dirija-se ao {setor}', c); }
  enableAudio() { this.audio.set(true); try { this.ctx = new AudioContext(); } catch { this.ctx = null; } }
  async poll() {
    try {
      const d = await this.api.panel(); this.data.set(d); const fresh = freshCalls(this.lastId, d.calls); this.lastId = d.calls[0]?.id ?? this.lastId ?? '';
      if (fresh.length) { this.flash.set(true); setTimeout(() => this.flash.set(false), 4000); if (this.audio()) { this.beep(); for (const c of fresh) this.speak(spoken(this.phrase(c), c.initials)); } }
    } catch { /* tenta de novo no próximo ciclo */ }
  }
  private beep() { if (!this.ctx) return; const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(this.ctx.destination); o.start(); o.stop(this.ctx.currentTime + 0.35); }
  private speak(text: string) { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'pt-BR'; u.rate = 0.9; speechSynthesis.speak(u); } catch { /* sem síntese de voz */ } }
}
