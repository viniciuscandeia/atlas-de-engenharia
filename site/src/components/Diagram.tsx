import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Entity, Hop, Link } from '../cases/types';
import type { SceneState } from '../cases';
import { EASE_STANDARD, reducedMotion } from './motion';
import { t } from '../i18n/pt-br';
import type React from 'react';

// Isometria 2:1 no viewBox 100×100: (a, b) ∈ [−1, 1] no chão, z para cima.
const CY = 64;
const P = (a: number, b: number, z = 0) => `${(50 + (a - b) * 22.5).toFixed(1)},${(CY + (a + b) * 11.5 - z).toFixed(1)}`;
const quad = (pts: [number, number, number][]) => pts.map(([a, b, z]) => P(a, b, z)).join(' ');

/** Caixa alinhada aos eixos: topo + as duas faces visíveis. */
function Box({ a0, a1, b0, b1, z0, z1, className = '' }: { a0: number; a1: number; b0: number; b1: number; z0: number; z1: number; className?: string }) {
  return (
    <g className={className}>
      <polygon className="face-left" points={quad([[a0, b1, z1], [a1, b1, z1], [a1, b1, z0], [a0, b1, z0]])} />
      <polygon className="face-right" points={quad([[a1, b0, z1], [a1, b1, z1], [a1, b1, z0], [a1, b0, z0]])} />
      <polygon className="face-top" points={quad([[a0, b0, z1], [a1, b0, z1], [a1, b1, z1], [a0, b1, z1]])} />
    </g>
  );
}

const Slab = ({ h = 7 }: { h?: number }) => <Box a0={-1} a1={1} b0={-1} b1={1} z0={-h} z1={0} className="slab" />;

/** Notebook sobre o chão: base com teclado e tela erguida na borda de trás. */
function Laptop({ b0, b1 }: { b0: number; b1: number }) {
  const [a0, a1, top] = [-0.45, 0.55, 40];
  const sb = (t: number) => b0 + (b1 - b0) * t;
  return (
    <g>
      <polygon className="device-back" points={quad([[a0, b0, 3], [a0, b1, 3], [a0 - 0.12, b1, top], [a0 - 0.12, b0, top]])} />
      <polygon className="screen" points={quad([[a0 + 0.01, sb(0.1), 7], [a0 + 0.01, sb(0.9), 7], [a0 - 0.1, sb(0.9), top - 4], [a0 - 0.1, sb(0.1), top - 4]])} />
      <Box a0={a0} a1={a1} b0={b0} b1={b1} z0={0} z1={3} className="device" />
      <polygon className="glyph-fill" points={quad([[a0 + 0.12, sb(0.12), 3], [a0 + 0.5, sb(0.12), 3], [a0 + 0.5, sb(0.88), 3], [a0 + 0.12, sb(0.88), 3]])} />
      <polygon className="glyph-fill" points={quad([[a0 + 0.62, sb(0.35), 3], [a1 - 0.1, sb(0.35), 3], [a1 - 0.1, sb(0.65), 3], [a0 + 0.62, sb(0.65), 3]])} />
    </g>
  );
}

/** Desenho isométrico por tipo de entidade (o rótulo diz o tipo; o desenho só ilustra). */
function Block({ kind }: { kind: Entity['kind'] }) {
  let body: React.ReactNode;
  switch (kind) {
    case 'cliente':
      body = (
        <>
          <Slab />
          <Laptop b0={-0.8} b1={0.2} />
          <Box a0={-0.6} a1={-0.15} b0={0.75} b1={0.87} z0={0} z1={30} className="device" />
          <polygon className="screen" points={quad([[-0.53, 0.87, 4], [-0.22, 0.87, 4], [-0.22, 0.87, 27], [-0.53, 0.87, 27]])} />
        </>
      );
      break;
    case 'ator':
      body = (
        <>
          <Slab />
          <Laptop b0={-0.55} b1={0.55} />
        </>
      );
      break;
    case 'externo':
      body = (
        <>
          <Slab />
          <Box a0={-0.1} a1={0.2} b0={-0.15} b1={0.15} z0={0} z1={6} className="device" />
          <polygon className="device-back" points={quad([[-0.15, -0.8, 6], [-0.15, 0.8, 6], [-0.15, 0.8, 46], [-0.15, -0.8, 46]])} />
          <polygon className="screen" points={quad([[-0.15, -0.7, 10], [-0.15, 0.7, 10], [-0.15, 0.7, 36], [-0.15, -0.7, 36]])} />
          <polyline className="glyph" points={quad([[-0.15, -0.7, 40], [-0.15, -0.3, 40]])} />
        </>
      );
      break;
    case 'servico': {
      const [rx, ry, cy, h] = [44, 22, 40, 26];
      const v = [0, 60, 120, 180, 240, 300].map((d) => [50 + rx * Math.cos((d * Math.PI) / 180), cy + ry * Math.sin((d * Math.PI) / 180)]);
      const side = (i: number, j: number) => [v[i], v[j], [v[j][0], v[j][1] + h], [v[i][0], v[i][1] + h]].map((q) => q.join(',')).join(' ');
      body = (
        <>
          <polygon className="face-right" points={side(0, 1)} />
          <polygon className="face-mid" points={side(1, 2)} />
          <polygon className="face-left" points={side(2, 3)} />
          <polygon className="face-top" points={v.map((q) => q.join(',')).join(' ')} />
        </>
      );
      break;
    }
    case 'balanceador':
      body = (
        <>
          <Slab h={16} />
          {[-0.6, 0, 0.6].map((b) => (
            <polyline key={b} className="glyph" points={quad([[0.7, 0, 0], [-0.55, b, 0]])} />
          ))}
        </>
      );
      break;
    case 'fila':
      body = (
        <>
          <Slab />
          {[-0.85, -0.25, 0.35].map((a) => (
            <Box key={a} a0={a} a1={a + 0.45} b0={-0.4} b1={0.4} z0={0} z1={14} />
          ))}
        </>
      );
      break;
    case 'banco':
    case 'cache': {
      const ry = 14;
      const top = kind === 'cache' ? 40 : 24;
      const bottom = 70;
      body = (
        <>
          <path className="face-left" d={`M5 ${top} V${bottom} A45 ${ry} 0 0 0 50 ${bottom + ry} V${top + ry} A45 ${ry} 0 0 1 5 ${top}Z`} />
          <path className="face-right" d={`M95 ${top} V${bottom} A45 ${ry} 0 0 1 50 ${bottom + ry} V${top + ry} A45 ${ry} 0 0 0 95 ${top}Z`} />
          <ellipse className="face-top" cx="50" cy={top} rx="45" ry={ry} />
          {kind === 'banco' && <path className="edge" d={`M5 ${top + 16} A45 ${ry} 0 0 0 95 ${top + 16}`} />}
          {kind === 'banco' && <path className="edge" d={`M5 ${top + 32} A45 ${ry} 0 0 0 95 ${top + 32}`} />}
        </>
      );
      break;
    }
    default:
      body = <Slab h={4} />;
  }
  return (
    <svg className="block" viewBox="0 0 100 100" aria-hidden="true">
      {body}
    </svg>
  );
}

const COLS = 5;
const ROWS = 3;
const NARROW = 720; // px: abaixo disso o eixo gira (camadas viram linhas)

type Mark = 'novo' | 'alterado' | 'removido' | undefined;

interface Props {
  scene: SceneState;
  /** Cena exibida no passo anterior, para marcar o que mudou. */
  prev: SceneState | null;
  trace: Hop[];
  /** Muda a cada passo/escolha: dispara o traço. */
  playKey: string;
}

const circled = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];

export default function Diagram({ scene, prev, trace, playKey }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const narrow = size.w > 0 && size.w < NARROW;
  // Grade 2D legível (camadas da esquerda para a direita); só os objetos são isométricos.
  const pos = (e: Pick<Entity, 'col' | 'row'>) =>
    narrow
      ? { x: ((e.row + 0.5) / ROWS) * 100, y: ((e.col + 0.5) / COLS) * 100 }
      : { x: ((e.col + 0.5) / COLS) * 100, y: ((e.row + 0.5) / ROWS) * 100 };
  const [cw, ch] = narrow ? [size.w / ROWS, size.h / COLS] : [size.w / COLS, size.h / ROWS];
  const cell = Math.round(Math.min(cw * 0.6, ch * 0.65, 120));

  // Marcas do que mudou neste passo.
  const { marks, ghosts } = useMemo(() => {
    const marks = new Map<string, Mark>();
    const ghosts: Entity[] = [];
    if (!prev) return { marks, ghosts };
    const before = new Map(prev.entities.map((e) => [e.id, e]));
    const now = new Set(scene.entities.map((e) => e.id));
    for (const e of scene.entities) {
      const b = before.get(e.id);
      if (!b) marks.set(e.id, 'novo');
      else if (b.state !== e.state || b.meta !== e.meta || b.label !== e.label) marks.set(e.id, 'alterado');
    }
    for (const b of prev.entities) if (!now.has(b.id)) ghosts.push(b);
    return { marks, ghosts };
  }, [scene, prev]);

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
    const p = pos(a);
    const q = pos(b);
    // Ortogonal: sai na horizontal (ou vertical, se girado), dobra no meio.
    if (narrow) {
      const my = (p.y + q.y) / 2;
      return [p, { x: p.x, y: my }, { x: q.x, y: my }, q];
    }
    const mx = (p.x + q.x) / 2;
    return [p, { x: mx, y: p.y }, { x: mx, y: q.y }, q];
  };

  // FLIP: nós que mudaram de lugar deslizam até a nova posição.
  const nodeRefs = useRef(new Map<string, HTMLDivElement>());
  const lastRects = useRef(new Map<string, DOMRect>());
  const lastCell = useRef(0);
  useLayoutEffect(() => {
    // Só anima mudança de posição na mesma escala (não na primeira medição nem ao redimensionar).
    const reduce = reducedMotion() || lastCell.current !== cell;
    lastCell.current = cell;
    const next = new Map<string, DOMRect>();
    nodeRefs.current.forEach((el, id) => {
      const r = el.getBoundingClientRect();
      next.set(id, r);
      const old = lastRects.current.get(id);
      if (!reduce && old && (Math.abs(old.left - r.left) > 1 || Math.abs(old.top - r.top) > 1)) {
        el.animate(
          [{ transform: `translate(${old.left - r.left}px, ${old.top - r.top}px)` }, { transform: 'translate(0, 0)' }],
          { duration: 400, easing: EASE_STANDARD },
        );
      }
    });
    lastRects.current = next;
  });

  // Traço: um pacote por vez, salto a salto.
  const packetRef = useRef<HTMLSpanElement>(null);
  const current = useRef<Animation | null>(null);
  const token = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const [arrived, setArrived] = useState(trace.length);

  const play = async () => {
    const my = ++token.current;
    const el = packetRef.current;
    if (!el || size.w === 0 || reducedMotion()) {
      setArrived(trace.length);
      return;
    }
    setPlaying(true);
    setPaused(false);
    setArrived(0);
    for (let i = 0; i < trace.length; i++) {
      const hop = trace[i];
      const l = linkById.get(hop.link);
      const pts = l && path(l);
      if (!pts) continue;
      const ordered = hop.reverse ? [...pts].reverse() : pts;
      const px = ordered.map((p) => ({ x: (p.x / 100) * size.w, y: (p.y / 100) * size.h }));
      const dist = px.slice(1).reduce((s, p, k) => s + Math.hypot(p.x - px[k].x, p.y - px[k].y), 0);
      const dur = Math.min(900, Math.max(600, (dist / 500) * 1000)) * (slow ? 2 : 1);
      el.dataset.kind = hop.kind;
      el.hidden = false;
      let acc = 0;
      const frames = px.map((p, k) => {
        if (k > 0) acc += Math.hypot(p.x - px[k - 1].x, p.y - px[k - 1].y);
        return { transform: `translate(${p.x}px, ${p.y}px)`, offset: dist ? acc / dist : k / (px.length - 1) };
      });
      const anim = el.animate(frames, { duration: dur, easing: EASE_STANDARD, fill: 'forwards' });
      current.current = anim;
      try {
        await anim.finished;
      } catch {
        return;
      }
      if (my !== token.current) return;
      setArrived(i + 1);
    }
    el.hidden = true;
    current.current = null;
    setPlaying(false);
  };

  const stop = () => {
    token.current++;
    current.current?.cancel();
    current.current = null;
    if (packetRef.current) packetRef.current.hidden = true;
    setPlaying(false);
    setPaused(false);
    setArrived(trace.length);
  };

  // Toca uma vez ao entrar no passo, depois da transição do diagrama; nunca em laço.
  useEffect(() => {
    stop();
    if (!trace.length || reducedMotion() || size.w === 0) return;
    const stage = stageRef.current;
    const visible = stage && stage.getBoundingClientRect().top < innerHeight;
    if (!visible) return;
    const id = setTimeout(play, 650);
    return () => {
      clearTimeout(id);
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playKey, size.w > 0]);

  // Redimensionar durante o traço: mostra o estado final.
  useEffect(() => {
    if (playing) stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h]);

  const togglePause = () => {
    const a = current.current;
    if (!a) return;
    if (paused) a.play();
    else a.pause();
    setPaused(!paused);
  };

  // Notas que já chegaram (persistem no nó de destino).
  const notes = new Map<string, string[]>();
  trace.slice(0, arrived).forEach((h) => {
    const l = linkById.get(h.link);
    if (!h.note || !l) return;
    const at = h.reverse ? l.from : l.to;
    notes.set(at, [...(notes.get(at) ?? []), h.note]);
  });

  const entities = [...scene.entities, ...ghosts];
  const linkLabel = (l: Link) => `${byId.get(l.from)?.label} → ${byId.get(l.to)?.label}`;

  return (
    <div className="diagram">
      <div className="diagram-controls" role="group" aria-label="Controles do traço">
        {trace.length > 0 && (
          <>
            {playing ? (
              <button type="button" className="btn btn-ghost" onClick={togglePause} aria-pressed={paused}>
                {paused ? t.play : t.pause}
              </button>
            ) : (
              <button type="button" className="btn btn-ghost" onClick={play}>
                {t.replay}
              </button>
            )}
            <button type="button" className="btn btn-ghost" aria-pressed={slow} onClick={() => setSlow(!slow)}>
              {t.slow}
            </button>
          </>
        )}
      </div>
      <div
        className={`stage${narrow ? ' is-narrow' : ''}`}
        ref={stageRef}
        style={{ '--cell': `${cell}px` } as React.CSSProperties} role="img" aria-label="Diagrama da arquitetura neste passo (descrição em texto abaixo)">
        <svg className="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {scene.links.map((l) => {
            const pts = path(l);
            if (!pts) return null;
            return (
              <polyline
                key={l.id}
                points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
                className={`link${l.dashed ? ' is-dashed' : ''}`}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        {scene.links.map((l) => {
          const pts = path(l);
          if (!pts) return null;
          const mid = { x: (pts[1].x + pts[2].x) / 2, y: (pts[1].y + pts[2].y) / 2 };
          const n = routeNumber.get(l.id);
          if (!l.label && n === undefined) return null;
          return (
            <span key={l.id} className="link-label" style={{ left: `${mid.x}%`, top: `${mid.y}%` }} aria-hidden="true">
              {n !== undefined && <span className="route-n">{circled[n]}</span>}
              {l.label}
            </span>
          );
        })}
        {entities.map((e) => {
          const p = pos(e);
          const mark: Mark = ghosts.includes(e) ? 'removido' : marks.get(e.id);
          return (
            <div
              key={e.id}
              ref={(el) => {
                if (el) nodeRefs.current.set(e.id, el);
                else nodeRefs.current.delete(e.id);
              }}
              className={`node kind-${e.kind} state-${e.state ?? 'ok'}${mark ? ` mark-${mark}` : ''}`}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
            >
              {e.kind !== 'nota' && <Block kind={e.kind} />}
              {mark && (
                <span className="node-badge" aria-hidden="true">
                  {mark === 'novo' ? '+' : mark === 'alterado' ? '~' : '−'}
                </span>
              )}
              <span className="node-pill">
              <span className="node-label">{e.label}</span>
              {e.state === 'sobrecarga' && <span className="node-state">sobrecarga</span>}
              {e.state === 'falha' && <span className="node-state">× ameaça</span>}
              {e.state === 'adiado' && <span className="node-state">adiado</span>}
              {e.meta && <span className="node-meta">{e.meta}</span>}
              {e.parts && e.parts.length > 0 && (
                <ul className="node-parts">
                  {e.parts.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
              {notes.get(e.id)?.map((n, i) => (
                <span key={i} className="node-note">
                  {n}
                </span>
              ))}
              </span>
            </div>
          );
        })}
        <span className="packet" ref={packetRef} hidden aria-hidden="true" />
      </div>
      <details className="diagram-text">
        <summary>{t.components}</summary>
        <ul>
          {scene.entities.map((e) => (
            <li key={e.id}>
              {e.label}
              {e.meta ? ` (${e.meta})` : ''}
              {e.state && e.state !== 'ok' ? ` — ${e.state}` : ''}
            </li>
          ))}
          {scene.links.map((l) => (
            <li key={l.id}>
              {linkLabel(l)}
              {l.label ? `: ${l.label}` : ''}
            </li>
          ))}
        </ul>
        {trace.length > 0 && (
          <>
            <p className="label">{t.route}</p>
            <ol>
              {trace.map((h, i) => {
                const l = linkById.get(h.link);
                if (!l) return null;
                const [a, b] = h.reverse ? [l.to, l.from] : [l.from, l.to];
                const kind = { req: 'requisição', res: 'resposta', falha: 'falha', hit: 'acerto de cache', fila: 'mensagem' }[h.kind];
                return (
                  <li key={i}>
                    {kind}: {byId.get(a)?.label} → {byId.get(b)?.label}
                    {h.note ? ` (${h.note})` : ''}
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </details>
    </div>
  );
}
