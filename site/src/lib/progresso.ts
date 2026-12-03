// Progresso dos itens no navegador. Lê o mesmo estado que o CasePlayer grava (pd:v1:caso:<id>).

export interface ItemMeta {
  id: string;
  passos: number;
  decisoes: string[];
}
export type Estado = 'concluido' | 'andamento' | 'novo';

/** Concluído = chegou ao último passo e respondeu todas as decisões. */
export function estado(m: ItemMeta): Estado {
  try {
    const raw = localStorage.getItem(`pd:v1:caso:${m.id}`);
    if (!raw) return 'novo';
    const p = JSON.parse(raw) as { max?: number; escolhas?: Record<string, string> };
    const fim = (p.max ?? 0) >= m.passos - 1;
    return fim && m.decisoes.every((d) => p.escolhas?.[d]) ? 'concluido' : 'andamento';
  } catch {
    return 'novo';
  }
}

/** Lê os data-* que a gaveta e a home põem nos links de item. */
export const metaDe = (el: HTMLElement): ItemMeta => ({
  id: el.dataset.item!,
  passos: Number(el.dataset.passos),
  decisoes: (el.dataset.decisoes ?? '').split(',').filter(Boolean),
});
