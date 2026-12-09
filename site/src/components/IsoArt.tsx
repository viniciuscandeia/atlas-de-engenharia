import type React from 'react';
import type { EntityKind } from '../cases/types';

/*
 * Desenhos isométricos dos nós. Cada objeto é um prisma: uma "pegada" no chão
 * (plano a, b ∈ [−1, 1]) extrudada em z. A lateral é o fecho convexo da pegada
 * embaixo e em cima, o que serve para caixas, hexágonos e cilindros iguais.
 * viewBox 100 × 100; o chão da placa fica em z = 0.
 */

type V = [number, number];
type Pt = [number, number];

const K = 23;
const CX = 50;
const CY = 64;

const proj = ([a, b]: V, z: number): Pt => [CX + (a - b) * K, CY + ((a + b) * K) / 2 - z];
const d = (pts: Pt[]) => `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
const line = (pts: Pt[]) => `M${pts.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}`;
const at = (foot: V[], z: number) => foot.map((p) => proj(p, z));

/** Retângulo de cantos arredondados no plano do chão. */
function rect(a0: number, a1: number, b0: number, b1: number, r = 0.12): V[] {
  return rounded([[a0, b0], [a1, b0], [a1, b1], [a0, b1]], r);
}

/** Arredonda os cantos de um polígono convexo (Bézier quadrática em cada vértice). */
function rounded(poly: V[], r: number, seg = 5): V[] {
  const out: V[] = [];
  poly.forEach((p, i) => {
    const prev = poly[(i + poly.length - 1) % poly.length];
    const next = poly[(i + 1) % poly.length];
    const toward = (q: V): V => {
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const k = Math.min(r, len / 2) / len;
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    };
    const s = toward(prev);
    const e = toward(next);
    for (let k = 0; k <= seg; k++) {
      const t = k / seg;
      const u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]);
    }
  });
  return out;
}

function polygon(n: number, r: number, start: number, cr = 0): V[] {
  const pts: V[] = Array.from({ length: n }, (_, i) => {
    const t = ((start + (360 / n) * i) * Math.PI) / 180;
    return [r * Math.cos(t), r * Math.sin(t)];
  });
  return cr ? rounded(pts, cr) : pts;
}

/** Fecho convexo (cadeia monótona). */
export function hull(pts: Pt[]): Pt[] {
  const p = [...pts].sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: Pt[] = [];
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function Prism({ foot, top: topFoot = foot, z0, z1, className, rim = false }: { foot: V[]; top?: V[]; z0: number; z1: number; className: string; rim?: boolean }) {
  const side = d(hull([...at(foot, z0), ...at(topFoot, z1)]));
  const top = d(at(topFoot, z1));
  return (
    <g className={className}>
      <path className="iso-side" d={side} />
      <path className="iso-shade" d={side} />
      <path className="iso-top" d={top} />
      <path className="iso-sheen" d={top} />
      {rim && <path className="iso-rim" d={d(at(topFoot.map(([a, b]) => [a * 0.93, b * 0.93] as V), z1))} />}
    </g>
  );
}

/** Sombra suave no chão, um pouco maior que a pegada. */
const Shadow = ({ foot, z = 0 }: { foot: V[]; z?: number }) => (
  <path className="iso-shadow" d={d(at(foot.map(([a, b]) => [a * 1.06 + 0.08, b * 1.06 + 0.08] as V), z))} />
);

/** Quadrilátero num plano vertical a = const (frente voltada para +a). */
type Plane = (z: number) => number;
const flat = (a: number): Plane => () => a;
const face = (A: Plane, b0: number, b1: number, z0: number, z1: number) =>
  d([proj([A(z0), b0], z0), proj([A(z0), b1], z0), proj([A(z1), b1], z1), proj([A(z1), b0], z1)]);

const SLAB = rect(-1, 1, -1, 1, 0.42);
const Slab = ({ h = 9 }: { h?: number }) => (
  <>
    <Shadow foot={SLAB} z={-h} />
    <Prism foot={SLAB} z0={-h} z1={0} className="iso-slab" rim />
  </>
);

/** Tela com uma interface esquemática: barra de destaque e linhas de texto. */
function Glass({ A, b0, b1, z0, z1 }: { A: Plane; b0: number; b1: number; z0: number; z1: number }) {
  const B = (t: number) => b0 + (b1 - b0) * t;
  const Z = (t: number) => z0 + (z1 - z0) * t;
  const ln = (t0: number, t1: number, z: number) => line([proj([A(z), B(t0)], z), proj([A(z), B(t1)], z)]);
  return (
    <>
      <path className="iso-glass" d={face(A, b0, b1, z0, z1)} />
      <path className="iso-ui-bar" d={face(A, B(0.1), B(0.9), Z(0.6), Z(0.84))} />
      <path className="iso-ui-line" d={ln(0.1, 0.75, Z(0.4)) + ln(0.1, 0.55, Z(0.22))} />
    </>
  );
}

/** Notebook: tela de moldura escura inclinada na borda de trás, teclado à frente. */
function Laptop({ b0, b1, a0 = -0.55 }: { b0: number; b1: number; a0?: number }) {
  const a1 = a0 + 0.95;
  const deck = rect(a0, a1, b0, b1, 0.07);
  const B = (t: number) => b0 + (b1 - b0) * t;
  const keyA: [number, number] = [a0 + 0.1, a0 + 0.55];
  const keys = rect(keyA[0], keyA[1], B(0.08), B(0.92), 0.03);
  const grid: string[] = [];
  for (let i = 1; i < 4; i++) {
    const a = keyA[0] + ((keyA[1] - keyA[0]) * i) / 4;
    grid.push(line([proj([a, B(0.08)], 2.6), proj([a, B(0.92)], 2.6)]));
  }
  for (let i = 1; i < 12; i++) {
    const b = B(0.08 + (0.84 * i) / 12);
    grid.push(line([proj([keyA[0], b], 2.6), proj([keyA[1], b], 2.6)]));
  }
  const [zb, zt, tilt] = [1.5, 27, 0.16];
  const A: Plane = (z) => a0 - tilt * ((z - zb) / (zt - zb));
  const panel = rect(a0 - 0.08, a0, b0, b1, 0.03);
  return (
    <g>
      <Shadow foot={deck} />
      <Prism foot={panel} top={panel.map(([a, b]) => [a - tilt, b] as V)} z0={zb} z1={zt} className="iso-ink" />
      <Glass A={(z) => A(z) + 0.001} b0={B(0.06)} b1={B(0.94)} z0={4} z1={24.5} />
      <Prism foot={deck} z0={0} z1={2.5} className="iso-device" />
      <path className="iso-keys" d={d(at(keys, 2.6))} />
      <path className="iso-keygrid" d={grid.join('')} />
      <path className="iso-keys" d={d(at(rect(a0 + 0.64, a1 - 0.07, B(0.38), B(0.62), 0.03), 2.6))} />
    </g>
  );
}

/** Celular em pé, tela voltada para frente. */
function Phone({ a, b0, b1 }: { a: number; b0: number; b1: number }) {
  const B = (t: number) => b0 + (b1 - b0) * t;
  return (
    <g>
      <Shadow foot={rect(a - 0.08, a, b0, b1, 0.03)} />
      <Prism foot={rect(a - 0.08, a, b0, b1, 0.03)} z0={0} z1={24} className="iso-ink" />
      <Glass A={flat(a + 0.001)} b0={B(0.12)} b1={B(0.88)} z0={3} z1={21} />
    </g>
  );
}

/** Monitor de site: tela sobre um pé. */
function Monitor() {
  return (
    <g>
      <Shadow foot={rect(-0.45, 0.15, -0.3, 0.3, 0.08)} />
      <Prism foot={rect(-0.45, 0.15, -0.3, 0.3, 0.08)} z0={0} z1={2} className="iso-device" />
      <Prism foot={rect(-0.22, -0.1, -0.06, 0.06, 0.02)} z0={2} z1={10} className="iso-ink" />
      <Prism foot={rect(-0.28, -0.18, -0.8, 0.8, 0.04)} z0={8} z1={42} className="iso-ink" />
      <Glass A={flat(-0.179)} b0={-0.72} b1={0.72} z0={11} z1={39} />
    </g>
  );
}

/** Multidão: bonecos (corpo em cápsula, cabeça redonda) em grade sobre a placa, de trás para a frente. */
const CORES = ['lilas', 'laranja', 'azul', 'amarelo', 'verde', 'teal'];
/** Três fileiras desencontradas, para os bonecos não se empilharem em colunas retas. */
const LUGARES: V[] = (
  [
    [-0.65, -0.7], [-0.05, -0.7], [0.55, -0.7],
    [-0.4, -0.25], [0.2, -0.25], [0.78, -0.25],
    [-0.65, 0.2], [-0.05, 0.2], [0.55, 0.2],
    [-0.4, 0.65], [0.2, 0.65], [0.78, 0.65],
  ] as V[]
).sort((u, v) => u[0] + u[1] - (v[0] + v[1]));
function Pessoas() {
  return (
    <g>
      {LUGARES.map(([a, b], i) => {
        const [x, y] = proj([a, b], 0);
        return (
          <g key={i} className={`iso-pessoa cor-${CORES[(i * 5) % CORES.length]}`}>
            <rect x={x - 4.4} y={y - 15} width={8.8} height={16} rx={4.4} />
            <circle className="iso-cabeca" cx={x} cy={y - 19.5} r={4.2} />
          </g>
        );
      })}
    </g>
  );
}

/** Uma pessoa só: boneco maior, no centro da placa. */
function Pessoa() {
  const [x, y] = proj([0.05, 0.05], 0);
  return (
    <g className="iso-pessoa cor-laranja">
      <rect x={x - 10} y={y - 27} width={20} height={29} rx={10} />
      <circle className="iso-cabeca" cx={x} cy={y - 36} r={8.5} />
    </g>
  );
}

/** Ponto num plano vertical b = const (frente voltada para +b), em coordenadas (a, z). */
const onB = (b: number) => (a: number, z: number) => proj([a, b], z);
/** Ponto num plano vertical a = const (frente voltada para +a), em coordenadas (b, z). */
const onA = (a: number) => (b: number, z: number) => proj([a, b], z);

/** Círculo desenhado num plano vertical. */
const circleOn = (P: (u: number, z: number) => Pt, u: number, z: number, r: number) =>
  d(Array.from({ length: 24 }, (_, i) => P(u + r * Math.cos((i / 24) * 2 * Math.PI), z + r * 23 * Math.sin((i / 24) * 2 * Math.PI))));

/** Folha em pé com a ponta dobrada e linhas de texto; `play` troca as linhas por um triângulo de vídeo. */
function Folha({ a, b0, b1, z1, play = false }: { a: number; b0: number; b1: number; z1: number; play?: boolean }) {
  const P = onA(a);
  const dob = (b1 - b0) * 0.3;
  const dz = dob * 23;
  const corpo = d([P(b0, 0), P(b1, 0), P(b1, z1 - dz), P(b1 - dob, z1), P(b0, z1)]);
  const orelha = d([P(b1 - dob, z1), P(b1 - dob, z1 - dz), P(b1, z1 - dz)]);
  const B = (t: number) => b0 + (b1 - b0) * t;
  const linhas = [0.72, 0.56, 0.4, 0.24].map((t, i) => line([P(B(0.15), z1 * t), P(B(i === 0 ? 0.6 : 0.85), z1 * t)])).join('');
  const tri = d([P(B(0.38), z1 * 0.32), P(B(0.38), z1 * 0.68), P(B(0.7), z1 * 0.5)]);
  return (
    <g className="iso-folha">
      <path className="iso-papel" d={corpo} />
      <path className="iso-dobra" d={orelha} />
      {play ? <path className="iso-play" d={tri} /> : <path className="iso-ui-line" d={linhas} />}
    </g>
  );
}

/** Veículo de entrega: baú atrás, cabine à frente com vidro, rodas no lado visível. */
function Veiculo() {
  const bau = rect(-0.85, 0.25, -0.42, 0.42, 0.06);
  const cab = rect(0.25, 0.8, -0.42, 0.42, 0.12);
  const P = onB(0.42);
  return (
    <g>
      <Shadow foot={rect(-0.85, 0.8, -0.42, 0.42, 0.1)} />
      <Prism foot={bau} z0={4} z1={30} className="iso-tone" />
      <Prism foot={cab} top={rect(0.25, 0.62, -0.42, 0.42, 0.12)} z0={4} z1={20} className="iso-tone" />
      <path className="iso-glass" d={d([proj([0.8, -0.32], 12), proj([0.8, 0.32], 12), proj([0.64, 0.32], 19), proj([0.64, -0.32], 19)])} />
      {[-0.55, 0.52].map((a) => (
        <g key={a}>
          <path className="iso-roda" d={circleOn(P, a, 5, 0.17)} />
          <path className="iso-cubo" d={circleOn(P, a, 5, 0.06)} />
        </g>
      ))}
    </g>
  );
}

/** Mapa: placa com quarteirões, uma rua que dobra e um alfinete em pé. */
function Mapa() {
  const quadras: V[][] = [rect(-0.85, -0.2, -0.85, -0.2, 0.06), rect(0.15, 0.85, -0.85, -0.2, 0.06), rect(-0.85, -0.2, 0.15, 0.85, 0.06)];
  const parque = rect(0.15, 0.85, 0.15, 0.85, 0.2);
  const rota = line([proj([-0.95, -0.02], 0.3), proj([-0.02, -0.02], 0.3), proj([-0.02, 0.95], 0.3)]);
  const [px, py] = proj([0.5, 0.5], 0);
  return (
    <g>
      <Slab h={5} />
      {quadras.map((q, i) => (
        <path key={i} className="iso-quadra" d={d(at(q, 0.2))} />
      ))}
      <path className="iso-parque" d={d(at(parque, 0.2))} />
      <path className="iso-rota" d={rota} />
      <g className="iso-alfinete">
        <path d={`M${px} ${py}C${px - 2} ${py - 9} ${px - 8} ${py - 14} ${px - 8} ${py - 21}A8 8 0 1 1 ${px + 8} ${py - 21}C${px + 8} ${py - 14} ${px + 2} ${py - 9} ${px} ${py}Z`} />
        <circle cx={px} cy={py - 21} r={3.2} />
      </g>
    </g>
  );
}

/** Prédio de uma empresa cliente: bloco alto com janelas nas duas faces visíveis. */
function Predio() {
  const foot = rect(-0.6, 0.6, -0.6, 0.6, 0.06);
  const h = 46;
  const janelas: string[] = [];
  for (const z of [10, 20, 30, 40])
    for (const t of [-0.3, 0.12]) {
      janelas.push(d([proj([0.6, t], z - 5), proj([0.6, t + 0.22], z - 5), proj([0.6, t + 0.22], z), proj([0.6, t], z)]));
      janelas.push(d([proj([t, 0.6], z - 5), proj([t + 0.22, 0.6], z - 5), proj([t + 0.22, 0.6], z), proj([t, 0.6], z)]));
    }
  return (
    <g>
      <Shadow foot={foot} z={-2} />
      <Prism foot={foot} z0={-2} z1={h} className="iso-tone" />
      <path className="iso-janela" d={janelas.join('')} />
    </g>
  );
}

/** Sistema antigo: armário alto de quinas vivas, com duas fitas e frestas na frente. */
function Legado() {
  const foot = rect(-0.55, 0.55, -0.75, 0.75, 0.02);
  const P = onA(0.551);
  return (
    <g>
      <Shadow foot={foot} z={-2} />
      <Prism foot={foot} z0={-2} z1={44} className="iso-legado" />
      <path className="iso-glass" d={d([P(-0.62, 22), P(0.62, 22), P(0.62, 40), P(-0.62, 40)])} />
      <path className="iso-roda" d={circleOn(P, -0.3, 31, 0.2) + circleOn(P, 0.3, 31, 0.2)} />
      <path className="iso-cubo" d={circleOn(P, -0.3, 31, 0.06) + circleOn(P, 0.3, 31, 0.06)} />
      <path className="iso-fita" d={line([P(-0.3, 31 - 0.2 * 23), P(0.3, 31 - 0.2 * 23)])} />
      <path className="iso-ui-line" d={[6, 10, 14, 18].map((z) => line([P(-0.6, z), P(0.6, z)])).join('')} />
    </g>
  );
}

/** Modelo de linguagem: base neutra com um chip escuro em cima e uma faísca. */
function Modelo() {
  const base = rect(-0.85, 0.85, -0.85, 0.85, 0.3);
  const chip = rect(-0.5, 0.5, -0.5, 0.5, 0.12);
  const pinos: string[] = [];
  for (const t of [-0.3, 0, 0.3]) {
    pinos.push(line([proj([0.5, t], 12), proj([0.68, t], 12)]));
    pinos.push(line([proj([t, 0.5], 12), proj([t, 0.68], 12)]));
  }
  return (
    <g>
      <Shadow foot={base} z={-2} />
      <Prism foot={base} z0={-2} z1={12} className="iso-device" />
      <path className="iso-pino" d={pinos.join('')} />
      <Prism foot={chip} z0={12} z1={20} className="iso-ink" />
      <Icon c={proj([0, 0], 20)} path={ICON.sparkle} s={0.75} />
    </g>
  );
}

/** Armazém: balde largo (boca maior que o fundo), para muito arquivo ou muito dado de análise. */
function Armazem() {
  const fundo = polygon(48, 0.62, 0);
  const boca = polygon(48, 0.92, 0);
  const front: V = [0.55, 0.55];
  return (
    <g>
      <Shadow foot={fundo} z={-2} />
      <Prism foot={fundo} top={boca} z0={-2} z1={24} className="iso-tone" />
      <path className="iso-ring" d={ring(0.86, 18)} />
      <Icon c={proj(front, 9)} path={ICON.layers} s={0.7} />
    </g>
  );
}

/** Ícone plano (traço 24 × 24) centrado num ponto da tela. */
const Icon = ({ c, path, s = 0.55 }: { c: Pt; path: string; s?: number }) => (
  <path className="iso-icon" d={path} transform={`translate(${c[0] - 12 * s} ${c[1] - 12 * s}) scale(${s})`} />
);

const ICON = {
  code: 'M8 7 3 12l5 5M16 7l5 5-5 5',
  rows: 'M4 6h16M4 12h16M4 18h16',
  bolt: 'M13 3 5 14h6l-1 7 8-11h-6z',
  sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 7l1.6 3.4L17 12l-3.4 1.6L12 17l-1.6-3.4L7 12l3.4-1.6z',
  layers: 'M12 4 3 8.5 12 13l9-4.5zM3 12.5 12 17l9-4.5M3 16.5 12 21l9-4.5',
  split: 'M3 12h6l5-6h6M9 12l5 6h6M9 12h11M17 3l3 3-3 3M17 9l3 3-3 3M17 15l3 3-3 3',
};

/** Arco da frente de um cilindro na altura z. */
const ring = (r: number, z: number) =>
  line(Array.from({ length: 25 }, (_, i) => {
    const t = ((-45 + (180 * i) / 24) * Math.PI) / 180;
    return proj([r * Math.cos(t), r * Math.sin(t)], z);
  }));

export function IsoDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="pd-top-laranja" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--solid-laranja-top-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-laranja-top-b)' }} />
        </linearGradient>
        <linearGradient id="pd-side-laranja" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--solid-laranja-side-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-laranja-side-b)' }} />
        </linearGradient>
        <linearGradient id="pd-top-lilas" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--solid-lilas-top-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-lilas-top-b)' }} />
        </linearGradient>
        <linearGradient id="pd-side-lilas" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--solid-lilas-side-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-lilas-side-b)' }} />
        </linearGradient>
        <linearGradient id="pd-top-verde" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--solid-verde-top-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-verde-top-b)' }} />
        </linearGradient>
        <linearGradient id="pd-side-verde" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--solid-verde-side-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-verde-side-b)' }} />
        </linearGradient>
        <linearGradient id="pd-top-amarelo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--solid-amarelo-top-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-amarelo-top-b)' }} />
        </linearGradient>
        <linearGradient id="pd-side-amarelo" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--solid-amarelo-side-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-amarelo-side-b)' }} />
        </linearGradient>
        <linearGradient id="pd-top-teal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--solid-teal-top-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-teal-top-b)' }} />
        </linearGradient>
        <linearGradient id="pd-side-teal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--solid-teal-side-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-teal-side-b)' }} />
        </linearGradient>
        <linearGradient id="pd-top-rosa" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--solid-rosa-top-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-rosa-top-b)' }} />
        </linearGradient>
        <linearGradient id="pd-side-rosa" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--solid-rosa-side-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-rosa-side-b)' }} />
        </linearGradient>
        <linearGradient id="pd-top-placa" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--solid-placa-top-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-placa-top-b)' }} />
        </linearGradient>
        <linearGradient id="pd-side-placa" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" style={{ stopColor: 'var(--solid-placa-side-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--solid-placa-side-b)' }} />
        </linearGradient>
        <linearGradient id="pd-sheen" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pd-shade" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#000" stopOpacity="0.14" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function Block({ kind }: { kind: EntityKind }) {
  let body: React.ReactNode;
  switch (kind) {
    case 'cliente':
      body = (
        <>
          <Slab />
          <Laptop b0={-0.25} b1={0.85} />
          <Phone a={0.35} b0={-0.85} b1={-0.5} />
        </>
      );
      break;
    case 'ator':
      body = (
        <>
          <Slab />
          <Pessoa />
        </>
      );
      break;
    case 'arquivo':
      body = (
        <>
          <Slab h={5} />
          <Folha a={-0.2} b0={-0.55} b1={0.45} z1={30} />
          <Folha a={0.25} b0={-0.4} b1={0.6} z1={30} />
        </>
      );
      break;
    case 'video':
      body = (
        <>
          <Slab h={5} />
          <Folha a={0.05} b0={-0.55} b1={0.55} z1={32} play />
        </>
      );
      break;
    case 'mapa':
      body = <Mapa />;
      break;
    case 'veiculo':
      body = <Veiculo />;
      break;
    case 'empresa':
      body = <Predio />;
      break;
    case 'legado':
      body = <Legado />;
      break;
    case 'modelo':
      body = <Modelo />;
      break;
    case 'armazem':
      body = <Armazem />;
      break;
    case 'pessoas':
      body = (
        <>
          <Slab />
          <Pessoas />
        </>
      );
      break;
    case 'externo':
      body = (
        <>
          <Slab />
          <Monitor />
        </>
      );
      break;
    case 'servico': {
      // Caixa de pegada quadrada e cantos bem arredondados (a silhueta iso fica com seis pontas).
      const foot = rect(-0.82, 0.82, -0.82, 0.82, 0.36);
      body = (
        <>
          <Shadow foot={foot} z={-2} />
          <Prism foot={foot} z0={-2} z1={28} className="iso-tone" />
          <Icon c={proj([0, 0], 28)} path={ICON.code} s={0.8} />
        </>
      );
      break;
    }
    case 'banco':
    case 'cache': {
      const r = kind === 'banco' ? 0.85 : 0.8;
      const h = kind === 'banco' ? 38 : 18;
      const foot = polygon(48, r, 0);
      const front: V = [r * Math.SQRT1_2, r * Math.SQRT1_2];
      body = (
        <>
          <Shadow foot={foot} z={-2} />
          <Prism foot={foot} z0={-2} z1={h} className="iso-tone" />
          {kind === 'banco' && <path className="iso-ring" d={ring(r, h / 3) + ring(r, (2 * h) / 3)} />}
          <Icon c={proj(front, kind === 'banco' ? h / 2 : h / 2 + 1)} path={kind === 'banco' ? ICON.rows : ICON.bolt} s={0.7} />
        </>
      );
      break;
    }
    case 'balanceador': {
      const foot = rect(-0.9, 0.9, -0.9, 0.9, 0.22);
      body = (
        <>
          <Shadow foot={foot} z={-2} />
          <Prism foot={foot} z0={-2} z1={12} className="iso-tone" />
          <Icon c={proj([0, 0], 12)} path={ICON.split} s={1.25} />
        </>
      );
      break;
    }
    case 'fila':
      body = (
        <>
          <Slab h={5} />
          {[-0.85, -0.25, 0.35].map((a) => (
            <Prism key={a} foot={rect(a, a + 0.48, -0.42, 0.42, 0.08)} z0={0} z1={13} className="iso-tone" />
          ))}
        </>
      );
      break;
    default:
      body = <Slab h={4} />;
  }
  return (
    <svg className="block" viewBox="0 0 100 100" aria-hidden="true">
      {body}
    </svg>
  );
}
