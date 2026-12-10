// Falha se algum par crítico de cor dos tokens cair abaixo do limiar WCAG.
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');
const block = (sel) => css.slice(css.indexOf(sel), css.indexOf('}', css.indexOf(sel)));
const vars = (src) => Object.fromEntries([...src.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const light = vars(block(':root {'));
const dark = { ...light, ...vars(block(":root[data-theme='dark']")) };

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// [frente, fundo, mínimo]
const pairs = [
  ['text', 'bg', 4.5],
  ['text', 'surface', 4.5],
  ['text', 'stage', 4.5],
  ['text-muted', 'bg', 4.5],
  ['text-muted', 'surface', 4.5],
  ['text-muted', 'stage', 4.5],
  ['action', 'surface', 4.5],
  ['on-action', 'action', 4.5],
  ['step-problema', 'stage', 3],
  ['step-tradeoff', 'stage', 3],
  ['step-solucao', 'stage', 3],
  ['step-decisao', 'stage', 3],
  ['step-resumo', 'stage', 3],
  ['text', 'step-decisao-subtle', 4.5],
  // Item aberto na gaveta: fundo --action-subtle (texto e selo "caso").
  ['text', 'action-subtle', 4.5],
  ['text-muted', 'action-subtle', 4.5],
  ['text', 'step-tradeoff-subtle', 4.5],
  ['border-strong', 'surface', 3],
  ['diagram-link', 'stage', 3],
  ['text', 'diagram-stage', 4.5],
  ['text-muted', 'diagram-stage', 4.5],
  ['diagram-link', 'diagram-stage', 3],
  ['border-strong', 'diagram-stage', 3],
  ...['amarelo', 'verde', 'lilas', 'pessego', 'rosa'].map((c) => ['text', `tint-${c}`, 4.5]),
  // Nota do traço no nó: texto secundário sobre a tinta lilás.
  ['text-muted', 'tint-lilas', 4.5],
  // Sólido do diagrama: a borda é o traço --text; o ícone (traço --text) fica sobre a face de cima,
  // que é 42% do matiz sobre a superfície (case.css).
  ...['servico', 'banco', 'cache', 'fila', 'balanceador', 'externo'].map((k) => ['text', `kind-${k}`, 3, 0.42]),
];
// Mistura em sRGB: aproximação do color-mix(in oklab) de case.css, boa o bastante para o limiar.
const mix = (a, b, t) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');

let failed = 0;
for (const [name, theme] of [['claro', light], ['escuro', dark]]) {
  for (const [fg, bg, min, t] of pairs) {
    const r = ratio(theme[fg], t ? mix(theme[bg], theme.surface, t) : theme[bg]);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`${ok ? 'ok ' : 'FALHA'} ${name.padEnd(6)} ${fg} / ${bg}: ${r.toFixed(2)} (mín. ${min})`);
  }
}
process.exit(failed ? 1 : 0);
