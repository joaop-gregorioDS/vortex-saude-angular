import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { cnsValidator, cpfValidator, fullNameValidator, pastDateValidator, validCns, validCpf } from './validators';

describe('validadores de cadastro', () => {
  it('valida CPF pelos dígitos verificadores, com ou sem máscara', () => {
    expect(validCpf('529.982.247-25')).toBe(true); expect(validCpf('52998224725')).toBe(true);
    expect(validCpf('529.982.247-24')).toBe(false); expect(validCpf('111.111.111-11')).toBe(false); expect(validCpf('123')).toBe(false);
  });
  it('valida CNS provisório (soma ponderada múltipla de 11) e recusa números inválidos', () => {
    const provisorio = () => { for (let n = 0; n < 1e5; n++) { const base = '7' + String(n * 7919 % 1e13).padStart(13, '0'); const sum = [...base].reduce((a, d, k) => a + Number(d) * (15 - k), 0); const last = (11 - (sum % 11)) % 11; if (last <= 9) return base + last; } return ''; };
    const ok = provisorio(); expect(ok).toHaveLength(15); expect(validCns(ok)).toBe(true); expect(validCns(ok.slice(0, 14) + ((Number(ok[14]) + 1) % 10))).toBe(false);
    expect(validCns('123456789012345')).toBe(false); expect(validCns('')).toBe(false); expect(validCns('70000')).toBe(false);
  });
  it('validadores de formulário aceitam vazio e apontam o erro correto', () => {
    expect(cpfValidator(new FormControl(''))).toBeNull(); expect(cpfValidator(new FormControl('123'))).toEqual({ cpf: true });
    expect(cnsValidator(new FormControl('123'))).toEqual({ cns: true });
    expect(fullNameValidator(new FormControl('Maria'))).toEqual({ fullName: true }); expect(fullNameValidator(new FormControl('Maria Souza'))).toBeNull();
    expect(pastDateValidator(new FormControl('2999-01-01'))).toEqual({ future: true }); expect(pastDateValidator(new FormControl('1990-05-02'))).toBeNull();
  });
});
