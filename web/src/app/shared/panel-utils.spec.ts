import { describe, expect, it } from 'vitest';
import { freshCalls, fillTemplate, spoken } from './panel-utils';

const call = (id: string, initials = 'M. S.', sector = 'Triagem', room: string | null = null) => ({ id, initials, sector, room, calledAt: '2026-01-01T10:00:00Z' });

describe('painel de chamadas', () => {
  it('preenche o modelo com iniciais, setor e sala', () => {
    expect(fillTemplate('{iniciais}, dirija-se ao {setor}', call('1'))).toBe('M. S., dirija-se ao Triagem');
    expect(fillTemplate('{iniciais}, dirija-se ao {setor}', call('1', 'J. P.', 'Consultório 2', '2B'))).toBe('J. P., dirija-se ao Consultório 2, sala 2B');
  });
  it('não anuncia nada na primeira leitura', () => { expect(freshCalls(null, [call('3'), call('2')])).toEqual([]); });
  it('anuncia só as chamadas novas, da mais antiga para a mais recente', () => {
    const calls = [call('5'), call('4'), call('3'), call('2')];
    expect(freshCalls('3', calls).map((c) => c.id)).toEqual(['4', '5']); expect(freshCalls('5', calls)).toEqual([]);
  });
  it('anuncia tudo se a última chamada vista saiu da lista', () => { expect(freshCalls('x', [call('2'), call('1')]).map((c) => c.id)).toEqual(['1', '2']); });
  it('soletra as iniciais para a voz', () => { expect(spoken('M. S., dirija-se ao Triagem', 'M. S.')).toBe('M, S, dirija-se ao Triagem'); });
});
