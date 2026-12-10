// Ícones de traço, 24×24, desenhados para o site (sem dependência).
// Herdam a cor do texto; são decorativos (aria-hidden) — o rótulo vem do elemento pai.

const P = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  busca: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13zM15.5 15.5L20 20',
  sol: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  lua: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z',
  fechar: 'M6 6l12 12M18 6L6 18',
  alvo: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9zM12 11.2a.8.8 0 1 0 0 1.6a.8.8 0 1 0 0-1.6z',
  livro: 'M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  relogio: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 7.5V12l3 2',
  passos: 'M9 6h11M9 12h11M9 18h11M4.5 5.5h1v1h-1zM4.5 11.5h1v1h-1zM4.5 17.5h1v1h-1z',
  losango: 'M12 3.5l8.5 8.5-8.5 8.5L3.5 12z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  // Em andamento: círculo com a metade direita hachurada (a mesma hachura do estado do nó).
  andamento: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM12 3.5v17M12 8l5.2-2.6M12 13l7.8-3.9M12 18l7-3.5',
  licao: 'M6 3.5h9l3 3v14H6zM15 3.5v3h3M9 11h6M9 15h6',
  caso: 'M4 8h16v11.5H4zM9 8V5.5h6V8M4 13h16',
  seta: 'M5 12h14M13 6l6 6-6 6',
  voltar: 'M19 12H5M11 6l-6 6 6 6',
  atividade: 'M3 12h4l3-7 4 14 3-7h4',
  cronometro: 'M12 7.5a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM12 11v3.5M10 2.5h4M18 7l1.5-1.5',
  escudo: 'M12 3l7.5 3v5.5c0 4.6-3.2 8.2-7.5 9.5-4.3-1.3-7.5-4.9-7.5-9.5V6zM8.5 12l2.5 2.5 4.5-4.5',
  moedas: 'M9 4c3 0 5.5 1 5.5 2.3S12 8.6 9 8.6 3.5 7.6 3.5 6.3 6 4 9 4zM3.5 6.3v4.4c0 1.3 2.5 2.3 5.5 2.3M3.5 10.7v4.4c0 1.3 2.5 2.3 5.5 2.3M15 11c3 0 5.5 1 5.5 2.3s-2.5 2.3-5.5 2.3-5.5-1-5.5-2.3S12 11 15 11zM9.5 13.3v4.4c0 1.3 2.5 2.3 5.5 2.3s5.5-1 5.5-2.3v-4.4',
  pecas: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  bandeira: 'M5 21V4M5 4h11l-2 4 2 4H5',
  atlas: 'M3.5 6l5.5-2.5 6 2.5 5.5-2.5v14L15 20l-6-2.5L3.5 20zM9 3.5v14M15 6v14',
  conceitos: 'M12 3.5a5.5 5.5 0 0 0-3.2 10c.7.5 1.2 1.3 1.2 2.2V17h4v-1.3c0-.9.5-1.7 1.2-2.2A5.5 5.5 0 0 0 12 3.5zM10 20h4',
  globo: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
  movimento: 'M3 8h5M2 12h6M3 16h5M15 6a6 6 0 1 0 0 12a6 6 0 1 0 0-12z',
  nivel: 'M5 19v-3M10 19v-7M15 19v-11M20 19V4',
  medidor: 'M4 17a8 8 0 1 1 16 0M12 17l4-5M7.5 17h9',
  tocar: 'M7 4.5l12 7.5-12 7.5z',
  pausar: 'M8.5 5v14M15.5 5v14',
  repetir: 'M4 12a8 8 0 1 0 2.34-5.66L4 8.5M4 4v4.5h4.5',
} satisfies Record<string, string>;

export type IconName = keyof typeof P;

export default function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={className ? `icon ${className}` : 'icon'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={P[name]} />
    </svg>
  );
}
