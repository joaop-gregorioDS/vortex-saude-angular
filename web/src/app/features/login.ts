import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { errorMessage } from '../core/http';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`:host { display: grid; place-items: center; min-height: 100vh; padding: 20px; } .box { width: min(420px, 100%); } .logo { width: 52px; height: 52px; border-radius: 18px; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); display: grid; place-items: center; color: #fff; font-size: 1.6rem; font-weight: 800; margin-bottom: 14px; } form { display: flex; flex-direction: column; gap: 14px; margin-top: 18px; } .demo { margin-top: 18px; font-size: .78rem; }`],
  template: `
    <div class="card box">
      <div class="logo">V</div>
      <h1>Vortex Saúde</h1>
      <p class="muted">Gestão em saúde pública — demonstração com dados fictícios.</p>
      @if (error()) { <div class="alert alert-err" role="alert">{{ error() }}</div> }
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label class="field"><span>Usuário</span><input class="input" formControlName="username" autocomplete="username" /></label>
        <label class="field"><span>Senha</span><input class="input" type="password" formControlName="password" autocomplete="current-password" /></label>
        <button class="btn" [disabled]="form.invalid || busy()">{{ busy() ? 'Entrando…' : 'Entrar' }}</button>
      </form>
      <p class="demo muted">Perfis de demonstração: <b>admin</b>, <b>gestor</b>, <b>recepcao</b>, <b>regulador</b>, <b>farmaceutico</b>, <b>medico</b> — senha <b>Demo&#64;2026</b>.</p>
    </div>
  `,
})
export class Login {
  private fb = inject(FormBuilder); private auth = inject(AuthService); private router = inject(Router);
  form = this.fb.nonNullable.group({ username: ['', Validators.required], password: ['', Validators.required] });
  busy = signal(false); error = signal('');
  async submit() {
    if (this.form.invalid) return; this.busy.set(true); this.error.set('');
    try { const { username, password } = this.form.getRawValue(); await this.auth.login(username, password); await this.router.navigate(['/inicio']); }
    catch (e) { this.error.set(errorMessage(e)); } finally { this.busy.set(false); }
  }
}
