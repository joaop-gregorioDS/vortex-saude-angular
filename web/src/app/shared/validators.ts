import { AbstractControl, ValidationErrors } from '@angular/forms';

const digits = (v: unknown) => String(v ?? '').replace(/\D/g, '');

/** Valida o CPF pelos dígitos verificadores (vazio é aceito: use Validators.required junto, se for obrigatório). */
export function validCpf(raw: string): boolean {
  const c = digits(raw); if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const dv = (len: number) => { let s = 0; for (let i = 0; i < len; i++) s += Number(c[i]) * (len + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}
/** Valida o Cartão Nacional de Saúde (definitivo iniciado em 1/2 e provisório em 7/8/9). */
export function validCns(raw: string): boolean {
  const c = digits(raw); if (!/^\d{15}$/.test(c)) return false;
  if (/^[12]/.test(c)) { const pis = c.slice(0, 11); let sum = 0; for (let i = 0; i < 11; i++) sum += Number(pis[i]) * (15 - i); let dv = sum % 11 === 0 ? 0 : 11 - (sum % 11); let res: string; if (dv === 10) { sum += 2; dv = 11 - (sum % 11); res = `${pis}001${dv}`; } else res = `${pis}000${dv}`; return res === c; }
  if (/^[789]/.test(c)) { let sum = 0; for (let i = 0; i < 15; i++) sum += Number(c[i]) * (15 - i); return sum % 11 === 0; }
  return false;
}
export const cpfValidator = (c: AbstractControl): ValidationErrors | null => (!c.value || validCpf(c.value) ? null : { cpf: true });
export const cnsValidator = (c: AbstractControl): ValidationErrors | null => (!c.value || validCns(c.value) ? null : { cns: true });
/** Data no formato AAAA-MM-DD que não esteja no futuro. */
export const pastDateValidator = (c: AbstractControl): ValidationErrors | null => (!c.value || new Date(`${c.value}T12:00:00`).getTime() <= Date.now() ? null : { future: true });
/** Exige ao menos nome e sobrenome. */
export const fullNameValidator = (c: AbstractControl): ValidationErrors | null => (!c.value || String(c.value).trim().split(/\s+/).length >= 2 ? null : { fullName: true });
