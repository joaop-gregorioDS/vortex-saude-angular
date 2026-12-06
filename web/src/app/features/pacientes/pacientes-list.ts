import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService } from '../../core/api.service';
import { errorMessage } from '../../core/http';
import { PatientPage } from '../../core/models';
import { ToastService } from '../../shared/toast';

@Component({
  selector: 'app-pacientes-list',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page">
      <header class="page-head"><div><h1>Pacientes</h1><p>Cadastro único com consistência de duplicidades por documento e por nome fonético.</p></div><a class="btn" routerLink="/pacientes/novo">Novo paciente</a></header>
      <div class="card">
        <label class="field" style="max-width:420px"><span>Buscar por nome, CPF ou CNS</span><input class="input" [formControl]="search" placeholder="Digite ao menos 2 letras" aria-label="Buscar paciente" /></label>
        <div class="table-wrap" style="margin-top:14px"><table class="t"><thead><tr><th>Nome</th><th>Nascimento</th><th>Idade</th><th>Sexo</th><th>CPF</th><th>CNS</th><th>Telefone</th><th></th></tr></thead><tbody>
          @for (p of data()?.rows ?? []; track p.id) { <tr><td><b>{{ p.name }}</b>@if (p.socialName) { <div class="muted">Nome social: {{ p.socialName }}</div> }</td><td>{{ p.birthDate | date: 'dd/MM/yyyy' }}</td><td>{{ p.age }}</td><td>{{ p.sex }}</td><td>{{ p.cpf ?? '—' }}</td><td>{{ p.cns ?? '—' }}</td><td>{{ p.phone ?? '—' }}</td><td><a class="btn btn-soft btn-sm" [routerLink]="['/pacientes', p.id]">Abrir</a></td></tr>
          } @empty { <tr><td colspan="8" class="muted">{{ loading() ? 'Carregando…' : 'Nenhum paciente encontrado.' }}</td></tr> }
        </tbody></table></div>
        <div class="row" style="justify-content:space-between;margin-top:12px"><span class="muted">{{ data()?.total ?? 0 }} paciente(s) · página {{ page() }} de {{ pages() }}</span>
          <span><button class="btn btn-soft btn-sm" [disabled]="page() <= 1" (click)="go(page() - 1)">Anterior</button> <button class="btn btn-soft btn-sm" [disabled]="page() >= pages()" (click)="go(page() + 1)">Próxima</button></span></div>
      </div>
    </section>
  `,
})
export class PacientesList implements OnInit {
  private api = inject(ApiService); private toast = inject(ToastService);
  search = new FormControl('', { nonNullable: true }); data = signal<PatientPage | null>(null); page = signal(1); loading = signal(false);
  pages = computed(() => Math.max(1, Math.ceil((this.data()?.total ?? 0) / (this.data()?.size ?? 15))));
  constructor() { this.search.valueChanges.pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed()).subscribe(() => { this.page.set(1); void this.load(); }); }
  ngOnInit() { void this.load(); }
  go(p: number) { this.page.set(p); void this.load(); }
  async load() { this.loading.set(true); try { this.data.set(await this.api.patientList({ q: this.search.value.trim(), page: this.page() })); } catch (e) { this.toast.err(errorMessage(e)); } finally { this.loading.set(false); } }
}
