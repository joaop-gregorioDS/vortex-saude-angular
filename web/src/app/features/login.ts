import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/http';
import { MfaChallenge } from '../core/models';

const DEMO_PASSWORD = 'Demo@2026';
const PROFILES = [
  { username: 'admin', label: 'Administrador — Ana Administradora' },
  { username: 'gestor', label: 'Gestor — Gustavo Gestor' },
  { username: 'recepcao', label: 'Recepção — Rita Recepção' },
  { username: 'regulador', label: 'Regulador — Dr. Renato Regulador' },
  { username: 'medico', label: 'Médico — Dra. Marta Médica' },
  { username: 'enfermeiro', label: 'Enfermeiro — Enf. Eduardo Enfermeiro' },
  { username: 'farmaceutico', label: 'Farmacêutico — Fabiana Farmacêutica' },
];

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    :host { display: grid; place-items: center; min-height: 100vh; padding: 24px; }
    .wrap { display: grid; grid-template-columns: 1.1fr 1fr; gap: 32px; width: min(1100px, 100%); align-items: center; }
    .hero { border-radius: 40px; padding: clamp(24px, 4vw, 46px); color: #fff; background: linear-gradient(135deg, #f0506e 0%, #cc0033 55%, #a8156d 100%); box-shadow: 0 24px 60px rgba(204, 0, 51, .28); }
    .hero h1 { font-size: clamp(1.7rem, 3vw, 2.4rem); line-height: 1.18; margin: 28px 0 14px; }
    .hero p, .hero li { font-size: 1.02rem; line-height: 1.6; opacity: .94; }
    .hero ul { padding-left: 20px; margin: 20px 0; }
    .hero .stack { font-size: .85rem; margin: 0; opacity: .85; }
    .brand { display: flex; gap: 14px; align-items: center; }
    .brand span { display: block; font-size: .78rem; text-transform: uppercase; letter-spacing: .04em; opacity: .8; }
    .logo { width: 52px; height: 52px; border-radius: 16px; background: rgba(255, 255, 255, .22); display: grid; place-items: center; font-size: 1.4rem; font-weight: 800; }
    .box { margin: 0; padding: 30px; }
    form { display: flex; flex-direction: column; gap: 14px; margin-top: 18px; }
    .code { font-size: 1.3rem; letter-spacing: .35em; text-align: center; }
    .hint { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; margin: 0; }
    .hint b { font-family: ui-monospace, Consolas, monospace; font-size: 1.1rem; letter-spacing: .15em; }
    .note { margin: 16px 0 0; }
    @media (max-width: 860px) { .wrap { grid-template-columns: 1fr; max-width: 520px; } }
  `],
  template: `
    <div class="wrap">
      <section class="hero">
        <div class="brand"><div class="logo">V</div><div><b>Vortex Saúde</b><span>Demonstração · Vortex Software</span></div></div>
        <h1>A saúde pública do município em um só lugar.</h1>
        <p>Sistema web que reúne recepção, pronto atendimento, agendamento, regulação e farmácia em um único fluxo, com acesso por perfil.</p>
        <ul>
          <li>Cadastro de pacientes com checagem de duplicidade</li>
          <li>Classificação de risco e painel de chamada para TV</li>
          <li>Agenda com cotas, bloqueios e comprovante</li>
          <li>Fila de regulação, estoque de medicamentos e indicadores</li>
        </ul>
        <p class="stack">Angular 22 · C# / .NET 10 · PostgreSQL</p>
      </section>

      <section class="card box">
        <h1>Entrar</h1>
        @if (error()) { <div class="alert alert-err" role="alert">{{ error() }}</div> }
        @if (!challenge()) {
          <form [formGroup]="form" (ngSubmit)="submit()">
            <label class="field"><span>Perfil de demonstração</span>
              <select class="input" (change)="pick($any($event.target).value)">
                <option value="">Selecione um perfil…</option>
                @for (p of profiles; track p.username) { <option [value]="p.username">{{ p.label }}</option> }
              </select>
            </label>
            <label class="field"><span>Usuário</span><input class="input" formControlName="username" autocomplete="username" /></label>
            <label class="field"><span>Senha</span><input class="input" type="password" formControlName="password" autocomplete="current-password" /></label>
            <button class="btn" [disabled]="form.invalid || busy()">{{ busy() ? 'Conferindo…' : 'Continuar' }}</button>
          </form>
        } @else {
          <form [formGroup]="mfa" (ngSubmit)="confirm()">
            <p class="muted">Autenticação em dois fatores: informe o código de 6 dígitos.</p>
            <label class="field"><span>Código de verificação</span><input class="input code" formControlName="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" /></label>
            <div class="alert alert-info hint">
              <span>Modo demonstração — código atual: <b data-testid="codigo-demo">{{ challenge()!.demoCode }}</b></span>
              <button type="button" class="btn btn-soft btn-sm" (click)="mfa.setValue({ code: challenge()!.demoCode })">Preencher</button>
            </div>
            <button class="btn" [disabled]="mfa.invalid || busy()">{{ busy() ? 'Entrando…' : 'Entrar' }}</button>
            <button type="button" class="btn btn-soft" (click)="back()">Voltar</button>
          </form>
        }
        <p class="note muted">Ambiente de demonstração com dados fictícios. Senha dos perfis: <b>Demo&#64;2026</b>.</p>
      </section>
    </div>
  `,
})
export class Login {
  private fb = inject(FormBuilder); private auth = inject(AuthService); private router = inject(Router);
  readonly profiles = PROFILES;
  form = this.fb.nonNullable.group({ username: ['', Validators.required], password: ['', Validators.required] });
  mfa = this.fb.nonNullable.group({ code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]] });
  challenge = signal<MfaChallenge | null>(null); busy = signal(false); error = signal('');

  pick(username: string) {
    this.error.set(''); if (username) this.form.setValue({ username, password: DEMO_PASSWORD });
  }
  back() { this.challenge.set(null); this.mfa.reset(); this.error.set(''); }

  async submit() {
    if (this.form.invalid) return;
    await this.run(async () => { const { username, password } = this.form.getRawValue(); this.challenge.set(await this.auth.login(username, password)); });
  }
  async confirm() {
    if (this.mfa.invalid) return;
    await this.run(async () => { await this.auth.verify(this.challenge()!.mfaToken, this.mfa.getRawValue().code); await this.router.navigate(['/inicio']); });
  }
  private async run(action: () => Promise<void>) {
    this.busy.set(true); this.error.set('');
    try { await action(); } catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
