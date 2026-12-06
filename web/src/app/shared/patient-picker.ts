import { Component, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { PatientHit } from '../core/models';

/** Busca de paciente por nome, CPF ou CNS com atraso (debounce) e seleção por clique. */
@Component({
  selector: 'app-patient-picker',
  imports: [FormsModule],
  template: `
    <label class="field">
      <span>{{ label() }}</span>
      <input class="input" [ngModel]="query()" (ngModelChange)="onType($event)" [placeholder]="'Nome, CPF ou CNS…'" autocomplete="off" aria-label="Buscar paciente" />
    </label>
    @if (selected(); as s) { <div class="chip">{{ s.name }} <button type="button" class="chip-x" (click)="clear()" aria-label="Trocar paciente">×</button></div> }
    @else if (results().length) { <ul class="picker-list">@for (p of results(); track p.id) { <li><button type="button" (click)="pick(p)">{{ p.name }} <small>{{ p.birthDate.slice(0, 10).split('-').reverse().join('/') }}</small></button></li> }</ul> }
  `,
})
export class PatientPicker {
  private api = inject(ApiService);
  label = input('Paciente');
  picked = output<PatientHit | null>();
  query = signal(''); results = signal<PatientHit[]>([]); selected = signal<PatientHit | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;
  onType(v: string) {
    this.query.set(v); this.selected.set(null); this.picked.emit(null); clearTimeout(this.timer);
    if (v.trim().length < 2) { this.results.set([]); return; }
    this.timer = setTimeout(async () => { try { this.results.set(await this.api.patients(v.trim())); } catch { this.results.set([]); } }, 220);
  }
  pick(p: PatientHit) { this.selected.set(p); this.results.set([]); this.query.set(p.name); this.picked.emit(p); }
  clear() { this.selected.set(null); this.query.set(''); this.picked.emit(null); }
  reset() { this.clear(); this.results.set([]); }
  constructor() { effect(() => { void this.label(); }); }
}
