import { Component, Injectable, signal } from '@angular/core';

export interface Toast { id: number; tone: 'ok' | 'err' | 'warn'; text: string }

/** Avisos rápidos (sucesso, erro e alerta) exibidos no canto da tela. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly items = signal<Toast[]>([]);
  private seq = 0;
  show(tone: Toast['tone'], text: string, ms = 6000) {
    const t = { id: ++this.seq, tone, text }; this.items.update((l) => [...l, t]);
    setTimeout(() => this.dismiss(t.id), ms);
  }
  ok(text: string) { this.show('ok', text); }
  err(text: string) { this.show('err', text, 9000); }
  warn(text: string) { this.show('warn', text, 9000); }
  dismiss(id: number) { this.items.update((l) => l.filter((x) => x.id !== id)); }
}

@Component({
  selector: 'app-toasts',
  template: `<div class="toasts" role="status" aria-live="polite">@for (t of svc.items(); track t.id) { <div class="toast" [class]="'toast-' + t.tone" (click)="svc.dismiss(t.id)">{{ t.text }}</div> }</div>`,
})
export class Toasts { constructor(public svc: ToastService) {} }
