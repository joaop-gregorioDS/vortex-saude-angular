import { PanelCall } from '../core/models';

/** Monta a frase da chamada a partir do modelo configurado ({iniciais} e {setor}), incluindo a sala quando houver. */
export function fillTemplate(template: string, c: Pick<PanelCall, 'initials' | 'sector' | 'room'>): string {
  const place = c.room ? `${c.sector}, sala ${c.room}` : c.sector;
  return template.split('{iniciais}').join(c.initials).split('{setor}').join(place);
}

/** Chamadas novas desde a última vista (a lista vem da mais recente para a mais antiga). Na primeira leitura nada é anunciado. */
export function freshCalls(lastSeenId: string | null, calls: PanelCall[]): PanelCall[] {
  if (lastSeenId === null || !calls.length) return [];
  const i = calls.findIndex((c) => c.id === lastSeenId);
  return (i < 0 ? calls : calls.slice(0, i)).slice().reverse();
}

/** Texto falado pelo sintetizador: as iniciais são soletradas para não virarem uma palavra. */
export function spoken(text: string, initials: string): string {
  const spelled = initials.replace(/\./g, '').trim().split(/\s+/).join(', ');
  return text.split(initials).join(spelled);
}
