import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ChartView } from './charts';
import { ChartData } from '../core/models';

const base: ChartData = { id: 'x', title: 'Teste', kind: 'bars', labels: ['A', 'B', 'C'], series: [{ name: 's', values: [10, 5, 0] }], total: 15, summary: 'Resumo' };
const render = (data: ChartData) => { const f = TestBed.createComponent(ChartView); f.componentRef.setInput('data', data); f.detectChanges(); return f.nativeElement as HTMLElement; };

describe('ChartView', () => {
  it('desenha barras proporcionais ao maior valor', () => {
    const el = render(base); const fills = [...el.querySelectorAll<HTMLElement>('.hb-fill')];
    expect(fills.length).toBe(3); expect(fills[0].style.width).toBe('100%'); expect(fills[1].style.width).toBe('50%'); expect(fills[2].style.width).toBe('0%');
  });
  it('mostra o indicador numérico quando não há categorias', () => {
    const el = render({ ...base, kind: 'value', labels: [], series: [{ name: 's', values: [] }], total: 1234.5 });
    expect(el.querySelector('.kpi strong')?.textContent).toContain('1.234,5');
  });
  it('gera uma fatia por categoria na pizza com os percentuais na legenda', () => {
    const el = render({ ...base, kind: 'pie', series: [{ name: 's', values: [3, 1, 0] }] });
    expect(el.querySelectorAll('svg circle').length).toBe(3); expect(el.querySelector('.legend')?.textContent).toContain('75%');
  });
  it('desenha colunas e linha em SVG com um ponto por rótulo', () => {
    expect(render({ ...base, kind: 'columns' }).querySelectorAll('svg rect').length).toBe(3);
    expect(render({ ...base, kind: 'line' }).querySelectorAll('svg circle').length).toBe(3);
  });
});
