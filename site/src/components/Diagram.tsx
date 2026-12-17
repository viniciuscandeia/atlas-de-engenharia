import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Entity, Hop, Link } from '../cases/types';
import type { SceneState } from '../cases/scene';
import { onSummaryClick, reducedMotion, cssMs, cssVar } from './motion';
import { t } from '../i18n/pt-br';
import Block, { IsoDefs, hull } from './IsoArt';
import Icon from './Icon';
import type React from 'react';

const COLS = 5;
const ROWS = 3;
/** Altura de cada coluna da grade quando ela vira linha na tela estreita. */
/** Traço: ~280 px/s na tela, cada salto entre 700 e 1300 ms, curva simétrica (sai e chega devagar); surge (240 ms) ao
 *  sair da primeira peça e some (190 ms) ao chegar na última; em cada peça, pulso (1 → 1,15 → 1). Toca em laço, com
 *  1,5 s de espera entre as voltas. */
const SPEED = 280;
const HOP_MIN = 700;
const HOP_MAX = 1300;
const FADE_IN = 240;
const FADE_OUT = 190;
const PULSE = 320;
const LOOP_GAP = 1500;
const EASE_HOP = 'cubic-bezier(0.45, 0, 0.55, 1)';
const EASE_EXIT = 'cubic-bezier(0.4, 0, 1, 1)';
/** Peças novas entram uma a uma (40 ms), no máximo 160 ms depois da primeira. */
const STAGGER = 40;
const STAGGER_MAX = 160;
const NARROW = 720; // px: abaixo disso o eixo gira (camadas viram linhas)
/** Vista iso: o desenho vive num "mundo" de escala fixa, espaçado o bastante para não sobrepor
 *  textos; uma câmera (escala + deslocamento, animados) enquadra os nós do passo no palco. */
const S0 = 80;
const ZOOM_MIN = 0.6;
const ZOOM_MAX = 2; // poucos nós: a câmera aproxima em vez de deixar o palco vazio (o texto não cresce: CSS divide por --zoom)
/** Vista iso: a coluna do caso anda para a direita (2S por coluna) e a linha para baixo (2S); colunas ímpares
 *  descem meio passo (S). Assim uma fileira do caso vira zigue-zague sobre a grade em losango, não uma reta
 *  diagonal, e vizinhos ficam ligados por um trecho no eixo da grade (inclinação ±1/2).
 *  Caixa em unidades de S: 2(COLS−1) de largura e 2(ROWS−1)+1 de altura, mais margem para sólido e pílula. */
const ISO_W = 2 * (COLS - 1) + 3;
const ISO_H = 2 * (ROWS - 1) + 1 + 2;
/** Meio passo das colunas ímpares, contínuo entre colunas (onda triangular: 0 nas pares, 1 nas ímpares). */
const zig = (c: number) => 1 - Math.abs((((c % 2) + 2) % 2) - 1);

type Mark = 'novo' | 'alterado' | 'removido' | undefined;

interface Props {
  scene: SceneState;
  /** Cena que o aluno via antes desta, para marcar o que mudou. */
  prev: SceneState | null;
  /** Voltou de um passo adiante: só o fantasma do que saiu, sem "+" nem "~". */
  volta?: boolean;
  trace: Hop[];
  /** Muda a cada passo/escolha: dispara o traço. */
  playKey: string;
  /** Movimento reduzido; vem do CasePlayer (falso no servidor, lido no cliente antes da primeira pintura). */
  reduce: boolean;
  /** O palco assentou depois da troca de passo (câmera, entradas e ligações), antes do traço. */
  onSettle?: () => void;
  /** Px no topo do palco cobertos por um painel (conta do passo): a câmera enquadra as peças abaixo dele. */
  reservaTopo?: number;
  /** Nota das métricas ("≈ estimativa…"): vai na legenda do palco, não na faixa de métricas. */
  legenda?: string;
}

// falha: o que está errado na peça, seja defeito, queda ou brecha de segurança (a meta diz qual).
const STATE_TEXT: Record<string, string> = { sobrecarga: 'sobrecarga', falha: 'falha', adiado: 'decisões adiadas' };
/** Estado como marca: glifo colorido + palavra, no mesmo estilo das outras linhas secundárias. */
const STATE_GLYPH: Record<string, string> = { sobrecarga: '▲', falha: '×', adiado: '◆' };

/** Número e unidade não se separam na quebra de linha ("460 ms", "2 GB em 5 anos", "R$ 3"): espaço vira U+00A0. */
const unir = (s: string) =>
  s
    .replace(/(\d) (?=(?:ms|s|min|h|dias?|mês|meses|anos?|[KMGT]B|req\/s|mil)(?![\p{L}\p{N}]))/gu, '$1\u00a0')
    .replace(/R\$ (?=\d)/g, 'R$\u00a0');

/** Linhas secundárias do nó (medidor de carga, estado, meta, notas do traço), um estilo só. Também na galeria. */
export function NodeChips({ e, notes }: { e: Entity; notes?: string[] }) {
  return (
    <>
      {e.state === 'sobrecarga' && e.carga !== undefined && (
        <span className="node-load">
          <Icon name="medidor" size={12} />
          <span className="node-load-bar">
            <span style={{ inlineSize: `${Math.min(100, Math.max(0, e.carga))}%` }} />
          </span>
          {e.carga}%
        </span>
      )}
      {e.state && STATE_GLYPH[e.state] && (
        <span className={`node-state is-${e.state}`}>
          <span className="node-state-glyph" aria-hidden="true">{STATE_GLYPH[e.state]}</span>
          {STATE_TEXT[e.state]}
        </span>
      )}
      {e.meta && <span className="node-meta">{unir(e.meta)}</span>}
      {notes?.map((n, i) => (
        <span key={i} className="node-note">
          {unir(n)}
        </span>
      ))}
    </>
  );
}
const HOP_TEXT: Record<Hop['kind'], string> = { req: 'requisição', res: 'resposta', falha: 'falha', hit: 'acerto de cache', fila: 'mensagem' };

/** Fração (0–1) de p→q onde o segmento cruza u→v; null se não cruza. */
function crossAt(p: Pt, q: Pt, u: Pt, v: Pt): number | null {
  const r = { x: q.x - p.x, y: q.y - p.y };
  const s = { x: v.x - u.x, y: v.y - u.y };
  const den = r.x * s.y - r.y * s.x;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((u.x - p.x) * s.y - (u.y - p.y) * s.x) / den;
  const w = ((u.x - p.x) * r.y - (u.y - p.y) * r.x) / den;
  return t >= 0 && t <= 1 && w >= 0 && w <= 1 ? t : null;
}
type Pt = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };

/** Ponta `p` recuada até a borda de `r` (mais 4 px) vindo de `q`, se o trecho q→p entra em r. */
function clipAt(p: Pt, q: Pt, r: Box | undefined): Pt {
  if (!r) return p;
  const [x0, y0, x1, y1] = [r.x - 4, r.y - 4, r.x + r.w + 4, r.y + r.h + 4];
  if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1) return p;
  const c = [
    crossAt(q, p, { x: x0, y: y0 }, { x: x1, y: y0 }),
    crossAt(q, p, { x: x1, y: y0 }, { x: x1, y: y1 }),
    crossAt(q, p, { x: x0, y: y1 }, { x: x1, y: y1 }),
    crossAt(q, p, { x: x0, y: y0 }, { x: x0, y: y1 }),
  ].filter((t): t is number => t !== null);
  if (!c.length) return p;
  const t = Math.min(...c);
  return { x: q.x + (p.x - q.x) * t, y: q.y + (p.y - q.y) * t };
}

/** Vista iso: colunas e linhas sem nó somem (as ocupadas ficam vizinhas), e o vazio antes do
 *  primeiro nó também. Nós distantes na grade do caso ficam perto quando o meio ainda está vazio. */
function squeeze(used: number[], n: number): (x: number) => number {
  const first = Math.min(...used);
  const f: number[] = [];
  let v = -1;
  for (let c = 0; c <= n; c++) {
    if (c < first) f[c] = 0;
    else f[c] = v += used.includes(c) || c === first ? 1 : 0;
  }
  return (x) => {
    const fl = Math.max(0, Math.min(n - 1, Math.floor(x)));
    return f[fl] + (x - fl) * (f[fl + 1] - f[fl]);
  };
}
function compact(scene: SceneState, prev: SceneState | null) {
  const ids = new Set(scene.entities.map((e) => e.id));
  // O que saiu também guarda a coluna e a linha: o fantasma fica onde estava, em vez de cair na célula de outra peça
  // (e sumir, ao voltar um passo).
  const all = [...scene.entities, ...(prev?.entities.filter((e) => !ids.has(e.id)) ?? [])];
  const cols = squeeze([...new Set(all.flatMap((e) => [Math.floor(e.col), Math.ceil(e.col)]))], COLS);
  const rows = squeeze([...new Set(all.flatMap((e) => [Math.floor(e.row), Math.ceil(e.row)]))], ROWS);
  const at = new Map(all.map((e) => [e.id, { col: cols(e.col), row: rows(e.row) }]));
  const move = (st: SceneState): SceneState => ({ ...st, entities: st.entities.map((e) => ({ ...e, ...at.get(e.id)! })) });
  return { scene: move(scene), prev: prev && move(prev) };
}

/**
 * Nota sem ligação. A que está no passo conta pelas ligações de agora; a que saiu (fantasma), pelas de antes: a
 * ligação dela sai junto, e sem isso o fantasma pulava da grade para o canto.
 */
function solta(scene: SceneState, prev: SceneState | null) {
  const ids = new Set(scene.entities.map((e) => e.id));
  const linked = new Set([
    ...scene.links.flatMap((l) => [l.from, l.to]),
    ...(prev?.links ?? []).flatMap((l) => [l.from, l.to]).filter((id) => !ids.has(id)),
  ]);
  return (e: Entity) => e.kind === 'nota' && !linked.has(e.id);
}

/** Palco estreito: colunas (viram faixas) e linhas que a cena compactada usa, mais a faixa das notas soltas. */
function spanOf(scene: SceneState, prev: SceneState | null) {
  const loose = solta(scene, prev);
  const all = [...scene.entities, ...(prev?.entities ?? [])];
  const grid = all.filter((e) => !loose(e));
  const used = grid.length ? grid : all;
  const c0 = Math.min(...used.map((e) => e.col));
  const n = (k: 'col' | 'row', from = 0) => Math.max(1, Math.ceil(Math.max(...used.map((e) => e[k])) - from) + 1);
  // top: altura da faixa das notas soltas, em faixas (0,8 × 13rem; cabe a nota abaixo dos controles do traço).
  return { c: Math.max(2, n('col', c0)), r: n('row'), c0, top: grid.length < all.length ? 0.8 : 0 };
}

/** Animações em curso no palco (câmera, entrada e FLIP dos nós, desenho das ligações); o pacote fica de fora. */
function stageAnims(st: Element) {
  return st.getAnimations({ subtree: true }).filter((an) => {
    const t = (an.effect as KeyframeEffect | null)?.target;
    return an.playState === 'running' && an.effect?.getComputedTiming().endTime !== Infinity && !t?.closest('.packet-run');
  });
}
/** Daqui a quanto (ms) o palco assenta: fim real das animações em curso, mínimo 150 ms. O anel de destaque e o pulo
 *  da pílula que mudou são só ênfase: o traço não espera por eles. */
function settleIn(st: Element) {
  const left = stageAnims(st)
    .filter((an) => {
      const ef = an.effect as KeyframeEffect;
      return !ef.pseudoElement && !['cue', 'pop'].includes((an as CSSAnimation).animationName);
    })
    .map((an) => (Number(an.effect!.getComputedTiming().endTime) - Number(an.currentTime ?? 0)) / (an.playbackRate || 1));
  return Math.max(150, ...left);
}

/** Polilinha com cantos arredondados (raio r, limitado à metade de cada trecho). */
function toD(pts: Pt[], r: number): string {
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q, n] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(q.x - p.x, q.y - p.y);
    const l2 = Math.hypot(n.x - q.x, n.y - q.y);
    // Trecho de comprimento zero (pontos repetidos, palco ainda sem tamanho): sem curva, senão 0/0 vira NaN no path.
    if (!l1 || !l2) {
      d += `L${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
      continue;
    }
    const k = Math.min(r, l1 / 2, l2 / 2);
    const s = { x: q.x - ((q.x - p.x) / l1) * k, y: q.y - ((q.y - p.y) / l1) * k };
    const e = { x: q.x + ((n.x - q.x) / l2) * k, y: q.y + ((n.y - q.y) / l2) * k };
    d += `L${s.x.toFixed(1)} ${s.y.toFixed(1)}Q${q.x.toFixed(1)} ${q.y.toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
  }
  const z = pts[pts.length - 1];
  return d + `L${z.x.toFixed(1)} ${z.y.toFixed(1)}`;
}

/** Contorno aproximado de cada sólido na vista iso, em px do mundo (célula de 100):
 *  meia largura da pegada, altura do desenho e, nas placas, altura da lateral que a linha cruza ao subir
 *  (a placa tem 7 de espessura; o que fica em cima dela é recuado, longe da borda). */
const SOLID: Partial<Record<Entity['kind'], { rx: number; h: number; side?: number }>> = {
  servico: { rx: 38, h: 30 },
  banco: { rx: 35, h: 40 },
  cache: { rx: 33, h: 20 },
  balanceador: { rx: 42, h: 14 },
  fila: { rx: 46, h: 15 },
  cliente: { rx: 46, h: 28, side: 8 },
  ator: { rx: 46, h: 28, side: 8 },
  pessoas: { rx: 46, h: 30, side: 8 },
  externo: { rx: 46, h: 42, side: 8 },
  arquivo: { rx: 46, h: 34, side: 6 },
  video: { rx: 46, h: 34, side: 6 },
  mapa: { rx: 46, h: 30, side: 6 },
  armazem: { rx: 42, h: 26 },
  modelo: { rx: 40, h: 22 },
  veiculo: { rx: 40, h: 32 },
  empresa: { rx: 30, h: 48 },
  legado: { rx: 34, h: 46 },
};
/** Recua a ponta `p` (centro do nó e) na direção de `q` até sair do contorno do sólido, mais 4 px.
 *  O contorno é a pegada (elipse 2:1) esticada para cima pela altura do desenho. */
function trim(p: Pt, q: Pt, e: Entity): Pt {
  const sh = SOLID[e.kind];
  if (!sh) return p;
  const len = Math.hypot(q.x - p.x, q.y - p.y);
  if (!len) return p;
  const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len];
  // Chegando por cima, a linha encontra a lateral do sólido: elipse deslocada para cima.
  const up = sh.side ?? sh.h;
  const [cy, ry] = uy < 0 ? [-up / 2, sh.rx / 2 + up / 2] : [0, sh.rx / 2];
  // Raio da elipse centrada em (0, cy) ao longo de (ux, uy) a partir da origem.
  const A = (ux / sh.rx) ** 2 + (uy / ry) ** 2;
  const B = (-2 * uy * cy) / ry ** 2;
  const C = (cy / ry) ** 2 - 1;
  const t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A) + 4;
  return t < len ? { x: p.x + ux * t, y: p.y + uy * t } : p;
}

export default function Diagram({ scene: rawScene, prev: rawPrev, volta = false, trace, playKey, reduce, onSettle, reservaTopo = 0, legenda }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const narrow = size.w > 0 && size.w < NARROW;
  // Vista isométrica (dimétrica 2:1, a mesma dos desenhos): x = 2(col − linha)·S, y = (col + linha)·S.
  // Em tela estreita, cai na grade girada.
  const iso = size.w > 0 && !narrow;
  // Compacta sempre (também no HTML do servidor), para a altura do palco já vir certa antes da medida.
  const { scene, prev } = useMemo(
    // Voltando um passo, o que "saiu" não saiu da história (ainda não existia): sem fantasma, e o layout é o da
    // primeira visita ao passo.
    () => {
      const before = volta ? null : rawPrev;
      return rawScene.entities.length ? compact(rawScene, before) : { scene: rawScene, prev: before };
    },
    [rawScene, rawPrev, volta],
  );
  // Nota sem ligação: na vista iso vira cartão de canto; na estreita, faixa própria no topo, com a largura
  // do palco (dividindo a faixa com as peças, a 320–375 px ela encostava no "Usuário" e no "App").
  const loose = useMemo(() => solta(scene, prev), [scene, prev]);
  // Tela estreita: o palco só tem as colunas (viram linhas) e linhas que o passo usa, não a grade inteira.
  const span = useMemo(() => spanOf(scene, prev), [scene, prev]);
  const bands = span.c + span.top;
  const S = S0;
  /** Caixa onde as posições em % valem: o mundo (iso) ou o próprio palco. */
  const box = iso ? { w: ISO_W * S0, h: ISO_H * S0 } : size;
  const ox = 1.5 * S0;
  const oy = S0;
  /** Ponto do mundo iso (px) de uma célula do caso. */
  const isoPt = (e: Pick<Entity, 'col' | 'row'>): Pt => ({ x: ox + 2 * e.col * S, y: oy + (2 * e.row + zig(e.col)) * S });
  const pos = (e: Pick<Entity, 'col' | 'row'>) =>
    iso
      ? { x: (isoPt(e).x / box.w) * 100, y: (isoPt(e).y / box.h) * 100 }
      : narrow
        ? { x: ((e.row + 0.5) / span.r) * 100, y: ((e.col - span.c0 + 0.5 + span.top) / bands) * 100 }
        : { x: ((e.col + 0.5) / COLS) * 100, y: ((e.row + 0.5) / ROWS) * 100 };
  const [cw, ch] = narrow ? [size.w / ROWS, size.h / bands] : [size.w / COLS, size.h / ROWS];
  const cell = iso
    ? Math.round(1.25 * S0)
    : Math.round(Math.min(cw * 0.72, ch * (narrow ? 0.78 : 0.69), 150)); // 0.69: etiqueta de 2 linhas cabe na faixa
  // 'medindo': HTML do servidor e primeiro render, antes de saber a largura. O CSS esconde as peças
  // (senão elas pulam de lugar ao medir e o pulo conta como deslocamento de layout).
  const mode = iso ? 'iso' : narrow ? 'narrow' : 'medindo';

  // Marcas do que mudou neste passo.
  const { marks, ghosts } = useMemo(() => {
    const marks = new Map<string, Mark>();
    const ghosts: Entity[] = [];
    if (!prev) return { marks, ghosts };
    const before = new Map(prev.entities.map((e) => [e.id, e]));
    const now = new Set(scene.entities.map((e) => e.id));
    for (const e of volta ? [] : scene.entities) {
      const b = before.get(e.id);
      if (!b) marks.set(e.id, 'novo');
      else if (b.state !== e.state || b.meta !== e.meta || b.label !== e.label || String(b.parts) !== String(e.parts)) marks.set(e.id, 'alterado');
    }
    // Fantasma só em célula livre (senão fica por cima do nó que tomou o lugar).
    for (const b of prev.entities)
      if (!now.has(b.id) && !scene.entities.some((e) => e.col === b.col && e.row === b.row)) ghosts.push(b);
    return { marks, ghosts };
  }, [scene, prev, volta]);

  const byId = new Map([...scene.entities, ...ghosts].map((e) => [e.id, e]));
  const linkById = new Map(scene.links.map((l) => [l.id, l]));

  // Rota numerada: ordem da primeira aparição de cada ligação no traço.
  const routeNumber = new Map<string, number>();
  trace.forEach((h) => {
    if (!routeNumber.has(h.link)) routeNumber.set(h.link, routeNumber.size);
  });

  const path = (l: Link) => {
    const a = byId.get(l.from);
    const b = byId.get(l.to);
    if (!a || !b) return null;
    if (iso) {
      // Vista iso: trechos só nos eixos da grade (u = 2S×S, v = −2S×S). Escolhe a rota que não passa por
      // outra peça; depois a que sai menos do vão entre as pontas; depois a de menos dobras; depois a de cima.
      const p = isoPt(a);
      const q = isoPt(b);
      const al = ((q.x - p.x) / (2 * S) + (q.y - p.y) / S) / 2;
      const be = ((q.y - p.y) / S - (q.x - p.x) / (2 * S)) / 2;
      const pct = (r: Pt) => ({ x: (r.x / box.w) * 100, y: (r.y / box.h) * 100 });
      if (Math.abs(al) < 1e-6 || Math.abs(be) < 1e-6) return [pct(p), pct(q)];
      // O fantasma também conta: fio que passa por ele parece ligado a ele.
      const others = [...scene.entities, ...ghosts].filter((e) => e !== a && e !== b && !cornered(e)).map(isoPt);
      const near = (u: Pt, v: Pt, c: Pt) => {
        const [dx, dy] = [v.x - u.x, v.y - u.y];
        const t = Math.max(0, Math.min(1, ((c.x - u.x) * dx + (c.y - u.y) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(u.x + t * dx - c.x, u.y + t * dy - c.y) < 0.9 * S;
      };
      const u = { x: 2 * S, y: S };
      const v = { x: -2 * S, y: S };
      const add = (r: Pt, d: Pt, f: number) => ({ x: r.x + d.x * f, y: r.y + d.y * f });
      // Candidatas: uma dobra (u depois v, ou v depois u) e duas dobras (meio eixo, o outro eixo, meio eixo),
      // que mantém a rota íngreme dentro do vão entre as pontas.
      const cands: Pt[][] = [
        [p, add(p, u, al), q],
        [p, add(p, v, be), q],
        [p, add(p, u, al / 2), add(add(p, u, al / 2), v, be), q],
        [p, add(p, v, be / 2), add(add(p, v, be / 2), u, al), q],
      ];
      const hits = (r: Pt[]) => others.filter((c) => r.slice(1).some((m, k) => near(r[k], m, c))).length;
      // Quanto a rota sai do vão horizontal entre as pontas.
      const out = (r: Pt[]) => Math.max(...r.map((m) => Math.max(0, m.x - Math.max(p.x, q.x), Math.min(p.x, q.x) - m.x)));
      const top = (r: Pt[]) => Math.min(...r.map((m) => m.y));
      const best = cands.sort(
        (x, y) => hits(x) - hits(y) || out(x) - out(y) || x.length - y.length || top(x) - top(y),
      )[0];
      return best.map(pct);
    }
    const at = (col: number, row: number) => pos({ col, row }); // x.5 = corredor entre células
    const hits = (row: number, c0: number, c1: number) =>
      [...scene.entities, ...ghosts].filter(
        (e) => e !== a && e !== b && e.row === row && e.col > Math.min(c0, c1) && e.col < Math.max(c0, c1),
      ).length;
    const [lo, hi] = [Math.min(a.col, b.col), Math.max(a.col, b.col)];
    if (a.row === b.row) {
      if (!hits(a.row, a.col, b.col)) return [pos(a), pos(b)];
      // Contorno por uma faixa entre linhas: evita a que tem etiqueta com `parts` pendurada
      // ou rótulo de cotovelo entre colunas vizinhas. Empate: a de cima.
      const cost = (L: number) =>
        scene.entities.filter((e) => e.parts?.length && e.row === L - 0.5 && e.col >= lo && e.col <= hi).length +
        scene.links.filter((k) => {
          const A = byId.get(k.from);
          const B = byId.get(k.to);
          return k !== l && k.label && A && B && Math.abs(A.col - B.col) === 1 && (A.row - L) * (B.row - L) < 0;
        }).length;
      const L =
        [a.row - 0.5, a.row + 0.5].filter((L) => L > 0 && L < ROWS - 1).sort((p, q) => cost(p) - cost(q))[0] ??
        a.row - 0.5;
      return [pos(a), at(a.col, L), at(b.col, L), pos(b)];
    }
    // ponytail: não contorna nó no meio da mesma coluna; nenhum caso tem isso hoje.
    if (a.col === b.col) return [pos(a), pos(b)];
    // Cotovelo: dobra num corredor entre colunas, nunca no centro de uma (não atravessa nó).
    // Escolhe o corredor que não cruza célula ocupada; empate: o mais perto do destino.
    let best = { g: lo + 0.5, k: Infinity, d: 0 };
    for (let g = lo + 0.5; g < hi; g++) {
      const k = hits(a.row, a.col, g) + hits(b.row, g, b.col);
      const d = -Math.abs(g - a.col);
      if (k < best.k || (k === best.k && d < best.d)) best = { g, k, d };
    }
    return [pos(a), at(best.g, a.row), at(best.g, b.row), pos(b)];
  };

  // Coreografia da troca de passo, uma só: câmera e FLIP juntos (--dur-stage) → peças novas entram (--dur-reveal,
  // 8 px, escalonadas) → ligações novas desenhadas quando as duas pontas já estão visíveis (--dur-draw) → traço.
  // FLIP pelo modelo: só anima quando a célula de um nó muda (não por medida do DOM). Entrada e desenho só na vista
  // iso e numa troca de passo (ao carregar, nada entra); no palco estreito, o CSS (node-in, fade) faz as entradas.
  const nodeRefs = useRef(new Map<string, HTMLDivElement>());
  const lastCell = useRef(new Map<string, { col: number; row: number }>());
  const lastMode = useRef(mode);
  const lastCam = useRef('');
  /** Elementos já pintados: o que não está aqui montou neste commit e entra. */
  const seen = useRef(new WeakSet<Element>());
  // Vista iso: pílula de cada peça no mundo (px), medida no DOM; a ligação que chega por baixo para nela.
  const [pills, setPills] = useState<Record<string, Box>>({});
  useLayoutEffect(() => {
    const st = stageRef.current;
    // Só anima mudança de célula; troca de vista (ou redimensionar) não.
    const ok = !!st && !reducedMotion() && size.w > 0 && lastMode.current === mode;
    lastMode.current = mode;
    const camKey = `${cam.k} ${cam.tx} ${cam.ty}`;
    let moveu = iso && !!lastCam.current && lastCam.current !== camKey;
    lastCam.current = camKey;
    const ms = (name: string) => cssMs(st!, name);
    const next = new Map<string, { col: number; row: number }>();
    for (const e of scene.entities) {
      const o = lastCell.current.get(e.id);
      next.set(e.id, { col: e.col, row: e.row });
      if (!ok || !o || (o.col === e.col && o.row === e.row) || parked(e)) continue;
      moveu = true;
      const [from, to] = [pos(o), pos(e)];
      nodeRefs.current.get(e.id)?.animate(
        [
          { transform: `translate(${((from.x - to.x) / 100) * box.w}px, ${((from.y - to.y) / 100) * box.h}px)` },
          { transform: 'none' },
        ],
        { duration: ms('--dur-stage'), easing: cssVar(st!, '--ease-standard') },
      );
    }
    lastCell.current = next;
    const anima = ok && iso;
    // Quando cada peça está inteira na tela: as que já estavam, ao fim do movimento; as novas, ao fim da entrada.
    // A entrada começa no último quarto do movimento (a câmera já desacelerou; a vizinha já saiu do caminho).
    const t0 = moveu ? ms('--dur-stage') * 0.75 : 0;
    const pronto = new Map<string, number>();
    const novos = scene.entities
      .filter((e) => {
        const el = nodeRefs.current.get(e.id);
        return el && !cornered(e) && !seen.current.has(el);
      })
      .sort((a, b) => a.col + a.row - (b.col + b.row) || (a.id < b.id ? -1 : 1)); // de trás para a frente
    if (anima)
      novos.forEach((e, k) => {
        const el = nodeRefs.current.get(e.id)!;
        const d = t0 + Math.min(k * STAGGER, STAGGER_MAX);
        el.style.setProperty('--d', `${d}ms`); // o anel de destaque (CSS) espera a peça aparecer
        el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], {
          duration: ms('--dur-reveal'),
          delay: d,
          easing: cssVar(st!, '--ease-enter'),
          fill: 'backwards',
        });
        pronto.set(e.id, d + ms('--dur-reveal'));
      });
    nodeRefs.current.forEach((el) => seen.current.add(el));
    if (!st) return;
    for (const g of st.querySelectorAll<SVGGElement>('.links > g[data-link]')) {
      if (seen.current.has(g)) continue;
      seen.current.add(g);
      const l = linkById.get(g.dataset.link!);
      const label = st.querySelector(`.link-label[data-link="${g.dataset.link}"]`);
      if (label) seen.current.add(label);
      if (!anima || !l) continue;
      const d = Math.max(pronto.get(l.from) ?? t0, pronto.get(l.to) ?? t0);
      const draw = ms('--dur-draw');
      const line = g.querySelector('.link')!;
      const head = g.querySelector('.link-head');
      if (head) {
        // Sem o ponto da ponta redonda antes de começar; a seta aparece nos últimos 80 ms do traço.
        line.animate([{ strokeDashoffset: 1, opacity: 0 }, { opacity: 1, offset: 0.01 }, { strokeDashoffset: 0 }], {
          duration: draw,
          delay: d,
          easing: cssVar(st, '--ease-draw'),
          fill: 'backwards',
        });
        head.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms('--dur-fade'), delay: d + draw - 80, fill: 'backwards' });
      } else line.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms('--dur-state'), delay: d, fill: 'backwards' });
      label?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms('--dur-state'), delay: d + draw / 2, fill: 'backwards' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, mode]);

  // Traço: um pacote por vez, salto a salto.
  const packetRef = useRef<HTMLSpanElement>(null);
  const current = useRef<Animation | null>(null);
  const token = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const slowRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Traço marcado para daqui a pouco (espera o palco assentar): o botão já diz "Pausar", não "Repetir".
  const [agendado, setAgendado] = useState(false);
  // Notas que já chegaram, valendo para um playKey. No primeiro quadro de um passo novo, antes de o efeito decidir
  // se o traço toca, nenhuma aparece se ele pode tocar (senão apareciam, sumiam no começo do traço e voltavam).
  const [chegada, setChegada] = useState({ key: '', n: 0 });
  const arrived = chegada.key === playKey ? chegada.n : reduce || !trace.length ? trace.length : 0;
  // Ainda não decidido (HTML do servidor, primeiro quadro do passo) conta como agendado, como as notas.
  const vaiTocar = agendado || (chegada.key !== playKey && !reduce && trace.length > 0);
  const setArrived = (n: number) => setChegada({ key: playKey, n });

  /** Palco estreito: ponta do fio na caixa do nó (na vista iso o fio desenhado já para no sólido e na pílula). */
  const cut = (p: Pt, q: Pt, id: string): Pt => {
    const n = nodeRefs.current.get(id);
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    if (!n || !len) return p;
    const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len];
    const t = Math.min(n.offsetWidth / 2 / Math.abs(ux || 1e-9), n.offsetHeight / 2 / Math.abs(uy || 1e-9)) + 4;
    return t < len ? { x: p.x + ux * t, y: p.y + uy * t } : p;
  };
  /** Pontos de um salto, lidos na hora do salto do fio como está desenhado agora (a câmera e as pílulas podem ter
   *  mudado depois de o traço sair); a escala da câmera vem junto, para a velocidade na tela. */
  const hopRef = useRef<(hop: Hop) => { px: Pt[]; k: number } | null>(() => null);
  const play = async () => {
    clearTimeout(timer.current);
    setAgendado(false);
    const my = ++token.current;
    const el = packetRef.current;
    if (!el || size.w === 0 || reducedMotion()) {
      setArrived(trace.length);
      return;
    }
    setPlaying(true);
    setPaused(false);
    setArrived(0);
    /** Animação que pode ser pausada pelo botão; false se foi cancelada ou o passo mudou. */
    const run = async (anim: Animation) => {
      anim.playbackRate = slowRef.current ? 0.5 : 1;
      current.current = anim;
      try {
        await anim.finished;
      } catch {
        return false;
      }
      return my === token.current;
    };
    // Posição pela propriedade translate, não por transform: o scale (surgir, sumir, pulso) vem depois do translate
    // e antes do transform; com transform, a escala multiplicava também o deslocamento e o ponto saía do fio.
    const T = (p: Pt) => `${p.x}px ${p.y}px`;
    const dot = el.firstElementChild as HTMLElement;
    const rate = (a: Animation) => (a.playbackRate = slowRef.current ? 0.5 : 1);
    const hopsOf = () =>
      trace.flatMap((hop, i) => {
        const g = hopRef.current(hop);
        if (!g) return [];
        const px = hop.reverse ? [...g.px].reverse() : g.px;
        const l = linkById.get(hop.link)!;
        // Falha que chega a uma peça em sobrecarga: recusada na borda (o pacote some ali, não atravessa a peça).
        const [de, para] = hop.reverse ? [l.to, l.from] : [l.from, l.to];
        const recusa = hop.kind === 'falha' && byId.get(para)?.state === 'sobrecarga';
        return [{ hop, i, px, k: g.k, recusa, de, para }];
      });
    // Laço: cada volta relê os fios; as notas chegam salto a salto só na primeira e depois ficam.
    for (let volta = 0; ; volta++) {
      el.getAnimations({ subtree: true }).forEach((a) => a.cancel()); // fill acumularia a cada vez
      el.hidden = false;
      const hops = hopsOf();
      for (const [n, { hop, i, recusa }] of hops.entries()) {
        // Saltos de ponta a ponta do fio, não de centro a centro: para na peça e o próximo começa onde o fio
        // seguinte sai dela. Relido agora: o salto anterior pode ter durado o bastante para a câmera mudar.
        const { px, k } = hopsOf()[n] ?? hops[n];
        const dist = px.slice(1).reduce((s, p, j) => s + Math.hypot(p.x - px[j].x, p.y - px[j].y), 0);
        // Velocidade na tela: o mundo iso está na escala da câmera.
        const dur = Math.min(HOP_MAX, Math.max(HOP_MIN, ((dist * k) / SPEED) * 1000));
        el.dataset.kind = hop.kind;
        let acc = 0;
        const frames = px.map((p, j) => {
          if (j > 0) acc += Math.hypot(p.x - px[j - 1].x, p.y - px[j - 1].y);
          return { translate: T(p), offset: dist ? acc / dist : j / (px.length - 1) };
        });
        // Surge ao sair da primeira peça e some ao chegar na última; no meio fica à vista. É outro pacote (o anterior
        // some ao chegar, este surge na peça) quando não sai de onde o anterior chegou (pedidos independentes) ou
        // quando muda de tipo: o servidor recebe a requisição e emite a resposta, não devolve o mesmo ponto pintado.
        const segue = (a: (typeof hops)[number], b: (typeof hops)[number]) =>
          !a.recusa && a.para === b.de && a.hop.kind === b.hop.kind;
        const entra = n === 0 || !segue(hops[n - 1], hops[n]);
        const sai = n === hops.length - 1 || !segue(hops[n], hops[n + 1]);
        const show = [
          { opacity: entra ? 0 : 1, scale: entra ? 0.6 : 1, easing: cssVar(el, '--ease-enter') || EASE_HOP },
          { opacity: 1, scale: 1, offset: FADE_IN / dur },
          { opacity: 1, scale: 1, offset: 1 - FADE_OUT / dur, easing: EASE_EXIT },
          { opacity: sai ? 0 : 1, scale: sai ? 0.6 : 1 },
        ];
        el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        const anims = [
          dot.animate(frames, { duration: dur, easing: EASE_HOP, fill: 'both' }),
          dot.animate(show, { duration: dur, fill: 'both' }),
        ];
        anims.forEach(rate);
        if (!(await run(anims[0]))) return;
        if (volta === 0) setArrived(i + 1);
        if (recusa) {
          // Anel (450 ms) e estouro com × (650 ms) na borda; o próximo pacote sai do começo do fio dele.
          const rj = el.querySelector<HTMLElement>('.reject')!;
          rj.style.translate = T(px[px.length - 1]);
          const [ring, burst, x] = [...rj.children];
          const fx = [
            ring.animate([{ scale: 0.8, opacity: 0.9 }, { scale: 2, opacity: 0 }], { duration: 450, easing: 'ease-out', fill: 'both' }),
            burst.animate([{ scale: 0.7, opacity: 1 }, { scale: 1.25, opacity: 0.8, offset: 0.35 }, { scale: 2.3, opacity: 0 }], {
              duration: 650,
              easing: 'ease-out',
              fill: 'both',
            }),
            x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'both' }),
          ];
          fx.forEach(rate);
          if (!(await run(fx[1]))) return;
          continue;
        }
        // Na peça: pulso, passando (por baixo dela) até onde sai o próximo fio.
        const nxt = n + 1 < hops.length && segue(hops[n], hops[n + 1]) && (hopsOf()[n + 1] ?? hops[n + 1]);
        if (nxt) {
          const pulse = dot.animate([{ translate: T(px[px.length - 1]), scale: 1 }, { scale: 1.15 }, { translate: T(nxt.px[0]), scale: 1 }], {
            duration: PULSE,
            easing: EASE_HOP,
            fill: 'forwards',
          });
          rate(pulse);
          if (!(await run(pulse))) return;
        }
      }
      // Fim da volta: notas à vista, espera (pausável, acompanha o 0,5×) e recomeça.
      el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      dot.style.opacity = '0';
      if (volta === 0) setArrived(trace.length);
      const gap = el.animate([], { duration: LOOP_GAP });
      rate(gap);
      const ok = await run(gap);
      dot.style.opacity = '';
      if (!ok) return;
    }
  };

  const stop = () => {
    clearTimeout(timer.current);
    token.current++;
    packetRef.current?.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    current.current = null;
    if (packetRef.current) packetRef.current.hidden = true;
    setPlaying(false);
    setPaused(false);
    setAgendado(false);
    setArrived(trace.length);
  };

  // Desfaz sobreposição medindo o DOM (iso e plano). Pílula que encosta numa anterior desliza para o lado;
  // rótulo de ligação procura, em passos de meia linha, a posição livre mais perto da rota.
  useLayoutEffect(() => {
    const st = stageRef.current;
    if (!st) return;
    const moving = () => stageAnims(st);
    // Mede na geometria final: avança cada animação até um instante antes do fim (sem terminar, para não disparar
    // `finished`), mede e devolve o tempo no mesmo tick, sem pintar. Medir no meio do caminho fazia rótulos e pontas
    // de ligação pularem quando o traço começava.
    const layout = () => {
      const anims = moving();
      const saved = anims.map((an) => an.currentTime);
      anims.forEach((an) => (an.currentTime = Number(an.effect!.getComputedTiming().endTime) - 0.01));
      try {
        measure();
      } finally {
        anims.forEach((an, k) => (an.currentTime = saved[k]));
      }
    };
    const measure = () => {
      const pills = [...st.querySelectorAll<HTMLElement>('.node:not(.kind-nota) > .node-pill')];
      const labels = [...st.querySelectorAll<HTMLElement>('.link-label')];
      [...pills, ...labels].forEach((el) => (el.style.translate = ''));
      // Retângulos no espaço do mundo: independem da escala atual da câmera (que pode estar em transição).
      const wr = worldRef.current!.getBoundingClientRect();
      const kc = iso ? wr.width / box.w || 1 : 1; // plano: sem câmera
      const R = (el: Element) => {
        const r = el.getBoundingClientRect();
        return new DOMRect((r.x - wr.x) / kc, (r.y - wr.y) / kc, r.width / kc, r.height / kc);
      };
      const hit = (a: DOMRect, b: DOMRect) =>
        a.left < b.right + 3 && a.right > b.left - 3 && a.top < b.bottom + 2 && a.bottom > b.top - 2;
      const fixed: DOMRect[] = [];
      for (const p of pills) {
        let r = R(p);
        for (const f of fixed) {
          if (!hit(r, f)) continue;
          const right = r.left + r.width / 2 >= f.left + f.width / 2;
          const dx = right ? f.right - r.left + 6 : f.left - r.right - 6;
          p.style.translate = `${(parseFloat(p.style.translate) || 0) + dx}px 0`;
          r = R(p);
        }
        fixed.push(r);
      }
      if (iso) {
        const next: Record<string, Box> = {};
        nodeRefs.current.forEach((n, id) => {
          const p = n.isConnected && n.querySelector(':scope > .node-pill');
          if (!p) return;
          const r = R(p);
          next[id] = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
        });
        setPills((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      }
      // Sólido: a caixa do que está desenhado (o SVG tem folga em volta), sem os cantos de fora do losango.
      const solidOf = (b: Element) => {
        const rs = [...b.children].filter((c) => !c.classList.contains('iso-shadow')).map(R).filter((r) => r.width && r.height);
        if (!rs.length) return R(b);
        const [x0, y0] = [Math.min(...rs.map((r) => r.left)), Math.min(...rs.map((r) => r.top))];
        const [x1, y1] = [Math.max(...rs.map((r) => r.right)), Math.max(...rs.map((r) => r.bottom))];
        const ix = (x1 - x0) * 0.1;
        return new DOMRect(x0 + ix, y0, x1 - x0 - 2 * ix, y1 - y0);
      };
      const blocks = [...st.querySelectorAll('.node .block')];
      const solids = blocks.map(solidOf);
      const area = (a: DOMRect, o: DOMRect) =>
        Math.max(0, Math.min(a.right, o.right + 3) - Math.max(a.left, o.left - 3)) *
        Math.max(0, Math.min(a.bottom, o.bottom + 2) - Math.max(a.top, o.top - 2));
      const tr = (el: HTMLElement) => `${el.style.translate} 0 0`.split(' ').map((v) => parseFloat(v) || 0);
      /** Desloca el (a partir de onde está) para o candidato de menor sobreposição com obs (desempate: menor deslocamento). */
      const nudge = (el: HTMLElement, obs: DOMRect[], dxs: number[], ks: number[]) => {
        const b = R(el);
        const [x0, y0] = tr(el);
        const step = b.height / 2 + 2;
        let best = { dx: 0, dy: 0, cost: Infinity };
        for (const f of dxs)
          for (const k of ks) {
            const [dx, dy] = [f * b.width, k * step];
            const r = new DOMRect(b.x + dx, b.y + dy, b.width, b.height);
            const cost = obs.reduce((sum, o) => sum + area(r, o), 0) * 100 + Math.abs(dx) + Math.abs(dy);
            if (cost < best.cost) best = { dx, dy, cost };
          }
        el.style.translate = `${x0 + best.dx}px ${y0 + best.dy}px`;
        return new DOMRect(b.x + best.dx, b.y + best.dy, b.width, b.height);
      };
      // Chips: presos à própria peça. Começam 4 px acima do topo do sólido desenhado (o sólido baixo, como o cache, não
      // fica com um vão) e só sobem ou andam um quarto da largura para fugir de pílulas, sólidos, selos e outros chips:
      // nunca derivam para perto de outra peça.
      const chipEls = [...st.querySelectorAll<HTMLElement>('.node-chips')];
      chipEls.forEach((c) => (c.style.translate = ''));
      const chips: DOMRect[] = [];
      for (const c of chipEls) {
        const b = c.parentElement?.querySelector(':scope > .block');
        if (b) c.style.translate = `0px ${solidOf(b).top - 4 - R(c).bottom}px`;
      }
      // A câmera enquadra sólidos e pílulas, não a largura dos chips: chip longo na borda volta para dentro do palco.
      const sb = R(st);
      const inside = (el: HTMLElement, r: DOMRect) => {
        const dx = Math.max(0, sb.left + 4 - r.left) + Math.min(0, sb.right - 4 - r.right);
        const dy = Math.max(0, sb.top + 4 - r.top) + Math.min(0, sb.bottom - 4 - r.bottom);
        if (!dx && !dy) return r;
        const [x, y] = tr(el);
        el.style.translate = `${x + dx}px ${y + dy}px`;
        return new DOMRect(r.x + dx, r.y + dy, r.width, r.height);
      };
      // Selo (+ ~ −) da própria peça não empurra os chips para longe dela: se os chips o cobrem, o selo vai para o lado
      // direito deles, rente ao topo.
      const badgeEls = [...st.querySelectorAll<HTMLElement>('.node-badge')];
      badgeEls.forEach((b) => (b.style.translate = ''));
      const badges = badgeEls.map(R);
      for (const c of chipEls) {
        const node = c.parentElement!;
        const b = node.querySelector(':scope > .block');
        const outros = solids.filter((_, k) => blocks[k] !== b);
        const selo = node.querySelector<HTMLElement>(':scope > .node-badge');
        const alheios = badges.filter((_, k) => badgeEls[k] !== selo);
        const r = inside(c, nudge(c, [...fixed, ...outros, ...alheios, ...chips], [0, -0.25, 0.25], [0, -1, -2, -3, -4]));
        chips.push(r);
        const sr = selo && R(selo);
        if (selo && sr && hit(sr, r)) selo.style.translate = `${r.right + 3 - sr.left}px ${r.top - sr.top}px`;
      }
      // Notas: as de canto (.stage-notes) e as presas a uma ligação, que ficam na grade.
      const notes = [...st.querySelectorAll('.stage-notes, .node.kind-nota > .node-pill')].map(R);
      const obstacles = [...fixed, ...solids, ...chips, ...notes];
      // Rótulos de ligação: já estão sobre o fio (render). Se colidem, deslizam ao longo do próprio trecho (até data-room)
      // e só então para o lado, perpendicular ao fio. Sem lugar livre: só o número (o texto está em "Componentes e
      // ligações"); ainda sem lugar, a posição de menor sobreposição.
      const placed: DOMRect[] = [];
      labels.forEach((l) => l.classList.remove('is-short'));
      for (const l of labels) {
        const obs = [...obstacles, ...placed];
        const [ux, uy, room] = ['ux', 'uy', 'room'].map((k) => Number(l.dataset[k]) || 0);
        const pick = () => {
          l.style.translate = '';
          const b = R(l);
          const step = b.height / 2 + 2;
          // Desliza só enquanto a pílula inteira cabe no trecho livre (meia projeção dela no eixo do fio).
          const reach = room - (Math.abs(ux) * b.width + Math.abs(uy) * b.height) / 2;
          const along = [0];
          for (let t = 8; t <= reach; t += 8) along.push(t, -t);
          const cands = [
            ...along.map((t) => [ux * t, uy * t]),
            ...[1, -1, 2, -2, 3, -3].map((k) => [-uy * k * step, ux * k * step]),
          ];
          let best = { dx: 0, dy: 0, cost: Infinity };
          for (const [dx, dy] of cands) {
            const cost = obs.reduce((sum, o) => sum + area(new DOMRect(b.x + dx, b.y + dy, b.width, b.height), o), 0);
            if (cost < best.cost) best = { dx, dy, cost };
            if (!cost) break;
          }
          l.style.translate = `${best.dx}px ${best.dy}px`;
          return { r: new DOMRect(b.x + best.dx, b.y + best.dy, b.width, b.height), cost: best.cost };
        };
        let { r, cost } = pick();
        if (cost && l.querySelector('.route-n') && l.querySelector('.link-text')) {
          l.classList.add('is-short');
          const short = pick();
          if (short.cost) {
            l.classList.remove('is-short');
            r = pick().r;
          } else r = short.r;
        }
        placed.push(inside(l, r));
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    };
    layout();
    // Garantia: mede de novo quando tudo assenta (nó que entra depois deste efeito, fonte que carrega).
    const entering = moving();
    let alive = true;
    Promise.allSettled(entering.map((an) => an.finished)).then(() => alive && layout());
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, size.w, size.h, arrived, iso, trace, pills]);

  // Começa ao entrar no passo, quando o palco assenta (fim real das animações, não um tempo fixo), e segue em laço.
  // Pausar para; R e Repetir tocam de novo; movimento reduzido não anima. O assentar vale com ou sem traço
  // (o painel de conta espera por ele).
  useEffect(() => {
    if (size.w === 0) return; // sem medida o palco nem aparece: decide quando medir
    stop();
    const stage = stageRef.current!;
    const wait = reducedMotion() ? 0 : settleIn(stage);
    const assenta = setTimeout(() => onSettle?.(), wait);
    const fim = () => {
      clearTimeout(assenta);
      stop();
    };
    if (!trace.length || reducedMotion()) return fim;
    const box = stage.getBoundingClientRect();
    // Só toca se boa parte do palco estiver à vista.
    const seen = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
    if (document.hidden || seen < 0.6 * Math.min(box.height, innerHeight)) return fim;
    // Vai tocar: as notas esperam o pacote chegar.
    setArrived(0);
    setAgendado(true);
    timer.current = setTimeout(play, wait);
    return fim;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey, size.w > 0, reduce]);

  // Redimensionar durante o traço: mostra o estado final.
  useEffect(() => {
    if (playing) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h]);

  const togglePause = () => {
    // Movimento e esmaecimento andam juntos: pausa todas as animações do pacote.
    const all = packetRef.current?.getAnimations({ subtree: true }) ?? [];
    if (!current.current || !all.length) return;
    all.forEach((a) => (paused ? a.play() : a.pause()));
    setPaused(!paused);
  };

  // Atalhos R (repetir) e Espaço (pausar) chegam do CasePlayer como eventos no palco.
  useEffect(() => {
    const st = stageRef.current;
    if (!st || trace.length === 0 || reduce) return;
    const repetir = () => play();
    const pausar = () => playing && togglePause();
    st.addEventListener('pd:repetir', repetir);
    st.addEventListener('pd:pausar', pausar);
    return () => {
      st.removeEventListener('pd:repetir', repetir);
      st.removeEventListener('pd:pausar', pausar);
    };
  });

  // Notas que já chegaram (persistem no nó de destino).
  const notes = new Map<string, string[]>();
  trace.slice(0, arrived).forEach((h) => {
    const l = linkById.get(h.link);
    if (!h.note || !l) return;
    const at = h.reverse ? l.from : l.to;
    notes.set(at, [...(notes.get(at) ?? []), h.note]);
  });

  // Ordem estável: o fantasma no fim não pode fazer o React reinserir (e reanimar) os nós.
  const entities = [...scene.entities, ...ghosts].sort((a, b) => (a.id < b.id ? -1 : 1));
  const linkLabel = (l: Link) => `${byId.get(l.from)?.label} → ${byId.get(l.to)?.label}`;

  // Nota sem ligação, na vista iso: cartão fixo no canto (não ocupa célula).
  const cornered = (e: Entity) => iso && loose(e);
  const parked = (e: Entity) => narrow && loose(e);
  // Câmera: enquadra os nós do passo e os fantasmas (com folga para chips em cima e pílula embaixo).
  const cam = (() => {
    const pts = [...scene.entities, ...ghosts].filter((e) => !cornered(e)).map(isoPt);
    if (!iso || !pts.length) return { k: 1, tx: 0, ty: 0, cx: box.w / 2, cy: box.h / 2, corner: 'bl' };
    // Com zona, folga maior: o contorno passa por fora das peças e o nome fica em cima dele.
    const z = scene.entities.some((e) => e.zona) ? 0.5 * S : 0;
    const [x0, x1] = [Math.min(...pts.map((p) => p.x)) - 1.4 * S - z, Math.max(...pts.map((p) => p.x)) + 1.4 * S + z];
    const [y0, y1] = [Math.min(...pts.map((p) => p.y)) - 1.4 * S - 2 * z, Math.max(...pts.map((p) => p.y)) + 1.2 * S + z];
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const frame = (padL: number, padT = 0) => {
      const [w, h] = [size.w - padL, size.h - padT];
      const k = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, w / (x1 - x0), h / (y1 - y0)));
      return { k, tx: padL + w / 2 - k * cx, ty: padT + h / 2 - k * cy, cx, cy };
    };
    /** Algum nó (sólido, chips em cima e pílula embaixo) cai no retângulo [l, t, r, b] da tela com a câmera f? */
    const covers = (f: ReturnType<typeof frame>, [l, t, r, b]: number[]) =>
      pts.some((p) => {
        const [nl, nr] = [f.tx + f.k * (p.x - 0.8 * S), f.tx + f.k * (p.x + 0.8 * S)];
        const [nt, nb] = [f.ty + f.k * (p.y - 1.4 * S), f.ty + f.k * (p.y + 1.2 * S)];
        return nl < r && nr > l && nt < b && nb > t;
      });
    // Painel de conta no canto de cima à direita (~22rem): só se ele cobriria um nó, a câmera enquadra abaixo dele.
    let full = frame(0);
    let padT = Math.min(reservaTopo, size.h * 0.3);
    if (padT && covers(full, [size.w - 360, 0, size.w, padT])) full = frame(0, padT);
    else padT = 0;
    // Notas do canto (~240 × 150 px): vão para o primeiro canto do palco sem nó; sem canto livre,
    // ficam embaixo à esquerda e a câmera enquadra os nós na faixa à direita delas.
    if (!scene.entities.some(cornered)) return { ...full, corner: 'bl' };
    const [NW, NH] = [240, 150];
    const free = (c: string) => {
      const [nl, nt] = [c[1] === 'l' ? 0 : size.w - NW, c[0] === 't' ? 0 : size.h - NH];
      return !covers(full, [nl, nt, nl + NW, nt + NH]);
    };
    const corner = ['bl', 'tl', 'tr', 'br'].find(free);
    return corner ? { ...full, corner } : { ...frame(NW, padT), corner: 'bl' };
  })();
  // Zonas: contorno tracejado em volta das peças que têm a mesma `zona`; o nome deita no chão ou fica no ponto mais alto.
  const zonas = (() => {
    const by = new Map<string, Entity[]>();
    for (const e of scene.entities) if (e.zona && e.kind !== 'nota') by.set(e.zona, [...(by.get(e.zona) ?? []), e]);
    return [...by].map(([nome, es]) => {
      if (iso) {
        // Losango um pouco maior que a pegada de cada peça, subindo pela altura do sólido e descendo até a pílula.
        const pts = es.flatMap((e) => {
          const c = isoPt(e);
          return [
            [c.x - 1.75 * S, c.y], [c.x + 1.75 * S, c.y], [c.x - 1.75 * S, c.y - 0.7 * S], [c.x + 1.75 * S, c.y - 0.7 * S],
            [c.x, c.y - 1.55 * S], [c.x, c.y + 0.95 * S], [c.x - 0.9 * S, c.y + 0.6 * S], [c.x + 0.9 * S, c.y + 0.6 * S],
          ] as [number, number][];
        });
        const h = hull(pts);
        const d = `M${h.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;
        // Nome deitado no chão, junto da aresta mais longa da frente à esquerda (a que desce para a direita no
        // ângulo do chão), por fora do contorno; sem aresta assim (ou curta para o nome), fica no ponto mais alto.
        const [mx, my] = [h.reduce((s, p) => s + p[0], 0) / h.length, h.reduce((s, p) => s + p[1], 0) / h.length];
        // Largura do nome no mundo (mono 13 px, ~0,72 em por letra com o espaçamento; o texto não cresce com a câmera).
        const meio = (nome.length * 0.72 * 13) / Math.max(1, cam.k) / 2;
        // Cada peça põe um vértice no contorno: arestas seguidas no ângulo do chão viram um trecho só (a corda).
        const fundo = h.map((p, k) => {
          const q = h[(k + 1) % h.length];
          const [dx, dy] = p[0] < q[0] ? [q[0] - p[0], q[1] - p[1]] : [p[0] - q[0], p[1] - q[1]];
          const [ax, ay] = p[0] < q[0] ? p : q;
          return dx > 0 && dy / dx > 0.3 && dy / dx < 0.8 && dx * (my - ay) - dy * (mx - ax) < 0; // miolo acima e à direita
        });
        const k0 = fundo.findIndex((f) => !f); // começa fora de um trecho (o contorno é um ciclo)
        const trechos: [number, number][][] = [];
        if (k0 >= 0)
          for (let j = 1; j <= h.length; j++) {
            const k = (k0 + j) % h.length;
            if (!fundo[k]) continue;
            const prev = (k - 1 + h.length) % h.length;
            if (!fundo[prev] || !trechos.length) trechos.push([h[k]]);
            trechos[trechos.length - 1].push(h[(k + 1) % h.length]);
          }
        const chao = trechos
          .map((t) => {
            const [a, b] = [t.reduce((u, v) => (v[0] < u[0] ? v : u)), t.reduce((u, v) => (v[0] > u[0] ? v : u))];
            const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
            const len = Math.hypot(dx, dy);
            // A corda de um trecho convexo passa por dentro: quanto o contorno estufa para fora (baixo e esquerda).
            const bojo = Math.max(0, ...t.map((v) => (-(v[0] - a[0]) * dy + (v[1] - a[1]) * dx) / len));
            return { a, dx, dy, len, bojo };
          })
          .filter((e) => e.len > 2 * meio + 0.3 * S) // o nome cabe na aresta, com folga nas pontas
          .sort((u, v) => v.len - u.len)[0];
        /** O nome deitado em (x, y) passaria por cima de uma pílula ou de um sólido? */
        const bate = (x: number, y: number, c: number, sn: number) => {
          const caixas = [
            ...Object.values(pills),
            ...scene.entities.filter((e) => !cornered(e)).map((e) => {
              const q = isoPt(e);
              return { x: q.x - 0.9 * S, y: q.y - 1.4 * S, w: 1.8 * S, h: 1.8 * S };
            }),
          ];
          for (let t = -meio; t <= meio; t += 6)
            for (const o of [-6, 0, 6]) {
              const [px, py] = [x + t * c - o * sn, y + t * sn + o * c];
              if (caixas.some((r) => px > r.x - 3 && px < r.x + r.w + 3 && py > r.y - 3 && py < r.y + r.h + 3)) return true;
            }
          return false;
        };
        if (chao) {
          const [c, sn] = [chao.dx / chao.len, chao.dy / chao.len];
          const fora = chao.bojo + 0.3 * S; // normal para fora (baixo e esquerda), além do contorno
          const [x, y] = [chao.a[0] + chao.dx / 2 - sn * fora, chao.a[1] + chao.dy / 2 + c * fora];
          if (!bate(x, y, c, sn)) return { nome, d, label: { x: (x / box.w) * 100, y: (y / box.h) * 100 }, chao: `matrix(${c.toFixed(3)}, ${sn.toFixed(3)}, ${(-c).toFixed(3)}, ${sn.toFixed(3)}, 0, 0)` };
        }
        const top = h.reduce((a, b) => (b[1] < a[1] ? b : a));
        return { nome, d, label: { x: (top[0] / box.w) * 100, y: (top[1] / box.h) * 100 } };
      }
      // Grade plana: retângulo em volta das células, em %.
      const ps = es.map(pos);
      const [x0, x1, y0, y1] = [Math.min(...ps.map((p) => p.x)), Math.max(...ps.map((p) => p.x)), Math.min(...ps.map((p) => p.y)), Math.max(...ps.map((p) => p.y))];
      const [px, py] = narrow ? [100 / span.r / 2.2, 100 / bands / 2.2] : [100 / COLS / 2.2, 100 / ROWS / 2.2];
      return { nome, rect: { x: x0 - px, y: y0 - py, w: x1 - x0 + 2 * px, h: y1 - y0 + 2 * py }, label: { x: (x0 + x1) / 2, y: y0 - py } };
    });
  })();

  // Grade cheia até a metade do raio e some só perto da borda: o raio (~ meia largura e meia altura visíveis)
  // põe a borda do palco a ~94% dele, onde a grade já está quase transparente, sem corte seco.
  const [mw, mh] = [(0.53 * size.w) / cam.k, (0.53 * size.h) / cam.k];
  const gridMask = `radial-gradient(ellipse ${mw}px ${mh}px at ${(size.w / 2 - cam.tx) / cam.k + box.w}px ${(size.h / 2 - cam.ty) / cam.k + box.h}px, #000 0%, #000 50%, rgb(0 0 0 / .6) 80%, transparent 100%)`;
  const renderNode = (e: Entity) => {
          const p = parked(e) ? { x: 50, y: 0 } : pos(e);
          const mark: Mark = !scene.entities.includes(e) ? 'removido' : marks.get(e.id);
          // Vista iso: estado, meta e notas viram chips acima do sólido; a pílula embaixo fica só com o nome.
          const chipsOut = iso && e.kind !== 'nota';
          const chips = <NodeChips e={e} notes={notes.get(e.id)} />;
          const selo = mark && (
            <span className="node-badge" aria-hidden="true">
              {mark === 'novo' ? '+' : mark === 'alterado' ? '~' : '−'}
            </span>
          );
          return (
            <div
              key={e.id}
              ref={(el) => {
                if (el) nodeRefs.current.set(e.id, el);
                else nodeRefs.current.delete(e.id);
              }}
              className={`node kind-${e.kind} state-${e.state ?? 'ok'}${mark ? ` mark-${mark}` : ''}${parked(e) ? ' is-solta' : ''}`}
              style={
                cornered(e)
                  ? undefined
                  : {
                      left: e.kind === 'nota' ? `clamp(var(--half), ${p.x}%, calc(100% - var(--half)))` : `${p.x}%`,
                      top: `${p.y}%`,
                    } as React.CSSProperties
              }
            >
              {e.state === 'sobrecarga' && <span className="node-glow" aria-hidden="true" />}
              {e.kind !== 'nota' && <Block kind={e.kind} />}
              {e.kind !== 'nota' && selo}
              <span className="node-pill">
                <span className="node-label">{e.label}</span>
                {!chipsOut && chips}
                {e.parts && e.parts.length > 0 && (
                  <ul className="node-parts">
                    {e.parts.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
                {/* Nota não tem desenho: o selo vai no canto da própria pílula (a caixa que se vê). */}
                {e.kind === 'nota' && selo}
              </span>
              {chipsOut && <span className="node-chips">{chips}</span>}
            </div>
          );
  };

  /** Traçado de cada ligação como é desenhado, em px do mundo (iso: para no contorno do sólido e na pílula). Serve ao
   *  fio e ao rótulo, que fica sobre ele. */
  const wires = new Map<string, Pt[]>();
  for (const l of scene.links) {
    const pct = path(l);
    if (!pct) continue;
    const pts = pct.map((p) => ({ x: (p.x / 100) * box.w, y: (p.y / 100) * box.h }));
    if (iso) {
      const [p1, q1] = [pts[1], pts[pts.length - 2]];
      pts.splice(0, 1, clipAt(trim(pts[0], p1, byId.get(l.from)!), p1, pills[l.from]));
      pts.splice(pts.length - 1, 1, clipAt(trim(pts[pts.length - 1], q1, byId.get(l.to)!), q1, pills[l.to]));
    }
    wires.set(l.id, pts);
  }
  hopRef.current = (hop) => {
    const w = wires.get(hop.link);
    const l = linkById.get(hop.link);
    if (!w || !l) return null;
    const px = iso ? w : [cut(w[0], w[1], l.from), ...w.slice(1, -1), cut(w[w.length - 1], w[w.length - 2], l.to)];
    return { px, k: iso ? cam.k : 1 };
  };

  return (
    <div className="diagram">
      <div className="diagram-controls" role="group" aria-label={t.traceControls}>
        {trace.length > 0 && !reduce && (
          <>
            {playing || vaiTocar ? (
              // Agendado: "Pausar" cancela o traço que ia começar.
              <button type="button" className="btn btn-sm" onClick={vaiTocar ? stop : togglePause} title={paused ? t.play : t.pause}>
                <Icon name={paused ? 'tocar' : 'pausar'} size={16} className="ctl-icone" />
                <span className="ctl-rotulo">{paused ? t.play : t.pause}</span>
              </button>
            ) : (
              <button type="button" className="btn btn-sm" onClick={play} title={t.replay}>
                <Icon name="repetir" size={16} className="ctl-icone" />
                <span className="ctl-rotulo">{t.replay}</span>
              </button>
            )}
            <button type="button" className="btn btn-sm" aria-pressed={slow} aria-label={t.slowLabel} title={t.slowLabel} onClick={() => {
                slowRef.current = !slow;
                packetRef.current?.getAnimations({ subtree: true }).forEach((a) => a.updatePlaybackRate(slowRef.current ? 0.5 : 1));
                setSlow(!slow);
              }}>
              {t.slow}
            </button>
          </>
        )}
      </div>
      <div
        className={`stage is-${mode}${playing && !paused ? ' is-tocando' : ''}`}
        ref={stageRef}
        style={{ '--cell': `${cell}px`, '--span-c': bands } as React.CSSProperties} role="img" aria-label="Diagrama da arquitetura neste passo (descrição em texto abaixo)">
        <IsoDefs />
        <div
          className="world"
          ref={worldRef}
          style={iso ? ({ width: box.w, height: box.h, transform: `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.k})`, '--zoom': Math.max(1, cam.k) } as React.CSSProperties) : undefined}
        >
        {iso && (
          // Grade do chão: linhas nos dois eixos iso a cada meia célula, passando pelos centros; esmaece nas bordas.
          <svg
            className="iso-grid"
            width={3 * box.w}
            height={3 * box.h}
            style={{
              left: -box.w,
              top: -box.h,
              maskImage: gridMask,
              WebkitMaskImage: gridMask,
            }}
            aria-hidden="true"
          >
            <pattern
              id="pd-iso-grid"
              patternUnits="userSpaceOnUse"
              x={box.w + ox - S}
              y={box.h + oy - S / 2}
              width={S / 2}
              height={S / 4}
            >
              <path d={`M0 0L${S / 2} ${S / 4}M0 ${S / 4}L${S / 2} 0`} />
            </pattern>
            <rect width="100%" height="100%" fill="url(#pd-iso-grid)" />
          </svg>
        )}
        {zonas.length > 0 && (
          <svg className="zonas" viewBox={`0 0 ${box.w || 1} ${box.h || 1}`} preserveAspectRatio="none" aria-hidden="true">
            {zonas.map((z) =>
              z.d ? (
                <path key={z.nome} className="zona" d={z.d} />
              ) : (
                <rect key={z.nome} className="zona" x={`${z.rect!.x}%`} y={`${z.rect!.y}%`} width={`${z.rect!.w}%`} height={`${z.rect!.h}%`} rx="12" />
              ),
            )}
          </svg>
        )}
        {zonas.map((z) => (
          <span
            key={z.nome}
            className={`zona-nome${'chao' in z && z.chao ? ' is-chao' : ''}`}
            style={{ left: `${z.label.x}%`, top: `${z.label.y}%`, transform: 'chao' in z ? z.chao : undefined }}
          >
            {z.nome}
          </span>
        ))}
        <svg
          className="links"
          viewBox={`0 0 ${box.w || 1} ${box.h || 1}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {scene.links.map((l) => {
            const pts = wires.get(l.id);
            if (!pts) return null;
            const d = toD(pts, iso ? 10 : 0);
            // Vista iso, ligação sólida: a linha é desenhada (pathLength 1 + dashoffset) e a ponta só aparece
            // quando o traço chega. A ponta é um path próprio: um marcador apareceria antes da linha.
            const desenha = iso && !l.dashed;
            const [a, b] = pts.slice(-2);
            const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
            // Vista iso: chave só pelo id, então a ligação que já estava não é apagada e redesenhada quando as peças
            // mudam de célula; o traçado desliza junto com elas (transição de `d`, CSS). Plano/girado: sem desenho,
            // a ligação que mudou de célula entra de novo com fade depois das peças.
            // Se a rota muda de forma (outro número de pontos: reta ↔ dobra), `d` não interpola: a ligação é recriada
            // (desenhada de novo) em vez de arriscar o traçado velho preso sob as peças novas.
            const [ea, eb] = [byId.get(l.from)!, byId.get(l.to)!];
            const key = iso ? `${l.id}:iso:${pts.length}` : `${l.id}:${ea.col},${ea.row}:${eb.col},${eb.row}`;
            return (
              <g key={key} data-link={l.id}>
                <path
                  d={d}
                  // Propriedade CSS `d` (atributo fica para quem não a tem): é ela que transiciona.
                  style={iso ? ({ d: `path("${d}")` } as React.CSSProperties) : undefined}
                  className={`link${l.dashed ? ' is-dashed' : ''}${desenha ? ' is-drawn' : ''}`}
                  pathLength={desenha ? 1 : undefined}
                  vectorEffect={iso ? undefined : 'non-scaling-stroke'}
                />
                {desenha && (
                  <path
                    className="link-head"
                    d="M1 1.2L9 5L1 8.8z"
                    // Mesma forma e escala do antigo marcador: 5,2 × traço de 1,9 = 9,9 em 10 unidades; ponta em (8, 5).
                    // Transform em CSS (não atributo) para deslizar junto com o traçado.
                    style={{ transform: `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px) rotate(${ang.toFixed(1)}deg) scale(0.988) translate(-8px, -5px)` }}
                  />
                )}
              </g>
            );
          })}
        </svg>
        {scene.links.map((l) => {
          // Rótulo centrado sobre o fio (a pílula cobre o fio), no meio do trecho reto mais longo e livre do traçado
          // desenhado: sem cruzar outra ligação e longe das pontas. Colisão é com o DOM medido (efeito abaixo): primeiro
          // desliza ao longo do trecho (data-ux/uy, até data-room), só depois para o lado.
          const own = wires.get(l.id);
          if (!own) return null;
          const n = routeNumber.get(l.id);
          // No eixo girado não há espaço para o texto: fica só o número da rota (texto completo abaixo).
          const text = narrow ? undefined : l.label;
          if (!text && n === undefined) return null;
          const end = iso ? 8 : cell * 0.43; // iso: o traçado já para no sólido e na pílula; plano: vai de centro a centro
          let at = { free: -1, x: (own[0].x + own[own.length - 1].x) / 2, y: (own[0].y + own[own.length - 1].y) / 2, ux: 1, uy: 0 };
          own.slice(1).forEach((q, k) => {
            const p = own[k];
            const len = Math.hypot(q.x - p.x, q.y - p.y);
            if (len < 1) return;
            const cuts = [k === 0 ? end : 0, len - (k === own.length - 2 ? end : 0)];
            wires.forEach((r, id) => {
              if (id === l.id) return;
              r.slice(1).forEach((v, j) => {
                const c = crossAt(p, q, r[j], v);
                if (c !== null && c * len > cuts[0] && c * len < cuts[1]) cuts.push(c * len);
              });
            });
            cuts.sort((x, y) => x - y);
            for (let j = 1; j < cuts.length; j++) {
              const free = cuts[j] - cuts[j - 1];
              const m = (cuts[j] + cuts[j - 1]) / 2;
              if (free > at.free)
                at = { free, x: p.x + ((q.x - p.x) * m) / len, y: p.y + ((q.y - p.y) * m) / len, ux: (q.x - p.x) / len, uy: (q.y - p.y) / len };
            }
          });
          return (
            <span
              key={l.id}
              className="link-label"
              data-link={l.id}
              data-ux={at.ux.toFixed(3)}
              data-uy={at.uy.toFixed(3)}
              data-room={Math.max(0, at.free / 2).toFixed(0)}
              style={{ left: `${box.w ? (at.x / box.w) * 100 : 50}%`, top: `${box.h ? (at.y / box.h) * 100 : 50}%` }}
              aria-hidden="true"
            >
              {n !== undefined && <span className="route-n">{n + 1}</span>}
              {text && <span className="link-text">{text}</span>}
            </span>
          );
        })}
        {entities.filter((e) => !cornered(e)).map(renderNode)}
        <span className="packet-run" ref={packetRef} hidden aria-hidden="true">
          <span className="packet" />
          {/* Pedido recusado por peça em sobrecarga: anel, estouro e ×, na borda da peça. */}
          <span className="reject">
            <span className="reject-ring" />
            <span className="reject-burst" />
            <span className="reject-x">×</span>
          </span>
        </span>
        </div>
        {iso && <div className={`stage-notes at-${cam.corner}`}>{entities.filter(cornered).map(renderNode)}</div>}
      </div>
      <p className="diagram-legend text-small muted" aria-hidden="true">
        {/* A mesma forma do pacote em trânsito, só dos tipos que este passo usa. */}
        {[...new Set(trace.map((h) => h.kind))].map((k) => (
          <span key={k} className="legend-item">
            <span className="packet is-sample" data-kind={k} />
            {HOP_TEXT[k]}
          </span>
        ))}
        {(
          [
            ['adicionado', '+', 'novo'],
            ['mudou', '~', 'mudou'],
            ['removido', '−', 'saiu'],
          ] as const
        ).map(([k, m, txt]) => (
          <span key={k} className="legend-item">
            <span className={`legend-mark is-${k}`}>{m}</span>
            {txt}
          </span>
        ))}
        {trace.length > 0 && <span className="legend-item"><span className="route-n">1</span>ordem do caminho</span>}
        {legenda && <span className="legend-item">{legenda}</span>}
      </p>
      <details className="diagram-text">
        <summary
          className="btn btn-sm"
          onClick={(ev) => onSummaryClick(ev)}
        >
          <Icon name="pecas" size={16} />
          {t.components}
        </summary>
        <div className="diagram-text-panel">
          <section>
            <p className="label">Componentes</p>
            <dl>
              {scene.entities.map((e) => (
                <div key={e.id}>
                  <dt>
                    {e.label}
                    {e.state && e.state !== 'ok' && <span className="dt-state"> · {STATE_TEXT[e.state] ?? e.state}{e.carga !== undefined && ` ${e.carga}%`}</span>}
                  </dt>
                  {(e.meta || e.parts?.length) && (
                    <dd>{unir([e.meta, e.parts?.join('; ')].filter(Boolean).join(' · '))}</dd>
                  )}
                </div>
              ))}
            </dl>
          </section>
          {scene.links.length > 0 && (
            <section>
              <p className="label">Ligações</p>
              <dl>
                {scene.links.map((l) => (
                  <div key={l.id}>
                    <dt>{linkLabel(l)}</dt>
                    {l.label && <dd>{l.label}</dd>}
                  </div>
                ))}
              </dl>
            </section>
          )}
          {trace.length > 0 && (
            <section className="diagram-text-route">
              <p className="label">{t.route}</p>
              <ol>
                {trace.map((h, i) => {
                  const l = linkById.get(h.link);
                  if (!l) return null;
                  const [a, b] = h.reverse ? [l.to, l.from] : [l.from, l.to];
                  return (
                    <li key={i}>
                      <span className="route-kind">{HOP_TEXT[h.kind]}</span> {byId.get(a)?.label} → {byId.get(b)?.label}
                      {h.note && <span className="muted"> ({h.note})</span>}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      </details>
    </div>
  );
}
