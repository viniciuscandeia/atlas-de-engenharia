import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Entity, Hop, Link } from '../cases/types';
import type { SceneState } from '../cases';
import { EASE_STANDARD, reducedMotion } from './motion';
import { t } from '../i18n/pt-br';
import Block, { IsoDefs } from './IsoArt';
import type React from 'react';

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
  /** Movimento reduzido; vem do CasePlayer (estado lido depois da hidratação). */
  reduce: boolean;
}

const STATE_TEXT: Record<string, string> = { sobrecarga: 'sobrecarga', falha: 'ameaça', adiado: 'decisões adiadas' };
const HOP_TEXT: Record<Hop['kind'], string> = { req: 'requisição', res: 'resposta', falha: 'falha', hit: 'acerto de cache', fila: 'mensagem' };

const circled = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];

export default function Diagram({ scene, prev, trace, playKey, reduce }: Props) {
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
  const cell = Math.round(Math.min(cw * 0.72, ch * (narrow ? 0.78 : 0.69), 150)); // 0.69: etiqueta de 2 linhas cabe na faixa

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
      else if (b.state !== e.state || b.meta !== e.meta || b.label !== e.label || String(b.parts) !== String(e.parts)) marks.set(e.id, 'alterado');
    }
    // Fantasma só em célula livre (senão fica por cima do nó que tomou o lugar).
    for (const b of prev.entities)
      if (!now.has(b.id) && !scene.entities.some((e) => e.col === b.col && e.row === b.row)) ghosts.push(b);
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
    const at = (col: number, row: number) => pos({ col, row }); // x.5 = corredor entre células
    const hits = (row: number, c0: number, c1: number) =>
      scene.entities.filter(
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

  // FLIP pelo modelo: só anima quando a célula de um nó muda (não por medida do DOM).
  const nodeRefs = useRef(new Map<string, HTMLDivElement>());
  const lastPos = useRef(new Map<string, { x: number; y: number }>());
  const lastNarrow = useRef(narrow);
  useLayoutEffect(() => {
    const ok = !reducedMotion() && size.w > 0 && lastNarrow.current === narrow;
    lastNarrow.current = narrow;
    const next = new Map<string, { x: number; y: number }>();
    for (const e of scene.entities) {
      const p = pos(e);
      const o = lastPos.current.get(e.id);
      next.set(e.id, p);
      if (ok && o && (o.x !== p.x || o.y !== p.y))
        nodeRefs.current.get(e.id)?.animate(
          [
            { transform: `translate(${((o.x - p.x) / 100) * size.w}px, ${((o.y - p.y) / 100) * size.h}px)` },
            { transform: 'none' },
          ],
          { duration: 400, easing: EASE_STANDARD },
        );
    }
    lastPos.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, narrow]);

  // Traço: um pacote por vez, salto a salto.
  const packetRef = useRef<HTMLSpanElement>(null);
  const current = useRef<Animation | null>(null);
  const token = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);
  const slowRef = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [arrived, setArrived] = useState(trace.length);

  const play = async () => {
    clearTimeout(timer.current);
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
      const dur = Math.min(900, Math.max(600, (dist / 500) * 1000));
      el.dataset.kind = hop.kind;
      el.hidden = false;
      let acc = 0;
      const frames = px.map((p, k) => {
        if (k > 0) acc += Math.hypot(p.x - px[k - 1].x, p.y - px[k - 1].y);
        return { transform: `translate(${p.x}px, ${p.y}px)`, offset: dist ? acc / dist : k / (px.length - 1) };
      });
      const anim = el.animate(frames, { duration: dur, easing: EASE_STANDARD, fill: 'forwards' });
      anim.playbackRate = slowRef.current ? 0.5 : 1;
      current.current = anim;
      try {
        await anim.finished;
      } catch {
        return;
      }
      if (my !== token.current) return;
      setArrived(i + 1);
    }
    // Falha: o pacote para e fica onde barrou.
    if (trace[trace.length - 1]?.kind !== 'falha') el.hidden = true;
    current.current = null;
    setPlaying(false);
  };

  const stop = () => {
    clearTimeout(timer.current);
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
    const box = stage?.getBoundingClientRect();
    // Só toca se boa parte do palco estiver à vista; espera a cena assentar (nós e ligações).
    const seen = box ? Math.min(box.bottom, innerHeight) - Math.max(box.top, 0) : 0;
    if (!box || document.hidden || seen < 0.6 * Math.min(box.height, innerHeight)) return;
    timer.current = setTimeout(play, 900);
    return stop;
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

  // Ordem estável: o fantasma no fim não pode fazer o React reinserir (e reanimar) os nós.
  const entities = [...scene.entities, ...ghosts].sort((a, b) => (a.id < b.id ? -1 : 1));
  const linkLabel = (l: Link) => `${byId.get(l.from)?.label} → ${byId.get(l.to)?.label}`;

  return (
    <div className="diagram">
      <div className="diagram-controls" role="group" aria-label="Controles do traço">
        {trace.length > 0 && !reduce && (
          <>
            {playing ? (
              <button type="button" className="btn btn-sm" onClick={togglePause} aria-pressed={paused}>
                {paused ? t.play : t.pause}
              </button>
            ) : (
              <button type="button" className="btn btn-sm" onClick={play}>
                {t.replay}
              </button>
            )}
            <button type="button" className="btn btn-sm" aria-pressed={slow} onClick={() => {
                slowRef.current = !slow;
                if (current.current) current.current.updatePlaybackRate(slowRef.current ? 0.5 : 1);
                setSlow(!slow);
              }}>
              {t.slow}
            </button>
          </>
        )}
      </div>
      <div
        className={`stage${narrow ? ' is-narrow' : ''}`}
        ref={stageRef}
        style={{ '--cell': `${cell}px` } as React.CSSProperties} role="img" aria-label="Diagrama da arquitetura neste passo (descrição em texto abaixo)">
        <IsoDefs />
        <svg className="links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {scene.links.map((l) => {
            const pts = path(l);
            if (!pts) return null;
            const points = pts.map((p) => `${p.x},${p.y}`).join(' ');
            return (
              <polyline
                key={`${l.id}:${points}`}
                points={points}
                className={`link${l.dashed ? ' is-dashed' : ''}`}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        {(() => {
          // Rótulo no maior trecho livre da própria rota (sem desenho nas pontas nem cruzamento);
          // se não couber, quebra em vez de invadir. Depois, afastamento simples entre rótulos.
          const placed: { x0: number; x1: number; y: number }[] = [];
          const CH = 7.4; // px por caractere (mono, rótulo)
          const LINE = 18; // px
          const routes = scene.links.map(path);
          const px = (p: { x: number; y: number }) => ({ x: (p.x / 100) * size.w, y: (p.y / 100) * size.h });
          const segs = (pts: { x: number; y: number }[]) => pts.slice(1).map((q, k) => [px(pts[k]), px(q)] as const);
          return scene.links.map((l, i) => {
            const pts = routes[i];
            if (!pts) return null;
            const n = routeNumber.get(l.id);
            // No eixo girado não há espaço para o texto: fica só o número da rota (texto completo abaixo).
            const text = narrow ? undefined : l.label;
            if (!text && n === undefined) return null;
            const half = (((text?.length ?? 0) + (n !== undefined ? 2 : 0)) * CH) / 2 + 6;
            const w = 2 * half;
            let best: { fit: number; free: number; hz: boolean; x: number; y: number } | null = null;
            const own = segs(pts);
            own.forEach(([p, q], k) => {
              const hz = Math.abs(p.y - q.y) < 0.5;
              const len = Math.hypot(q.x - p.x, q.y - p.y);
              if (len < 1) return;
              const cuts = [k === 0 ? cell * 0.43 : 0, len - (k === own.length - 1 ? cell * 0.43 : 0)];
              routes.forEach((r, j) => {
                if (!r || j === i) return;
                segs(r).forEach(([s, t]) => {
                  if (Math.abs(s.y - t.y) < 0.5 === hz) return;
                  const c = hz ? p.y : p.x;
                  const [m0, m1] = hz ? [s.y, t.y] : [s.x, t.x];
                  const d = Math.abs(hz ? s.x - p.x : s.y - p.y);
                  if (c > Math.min(m0, m1) - 1 && c < Math.max(m0, m1) + 1 && d > cuts[0] && d < cuts[1]) cuts.push(d);
                });
              });
              cuts.sort((x, y) => x - y);
              for (let j = 1; j < cuts.length; j++) {
                const free = cuts[j] - cuts[j - 1] - 8;
                const fit = hz ? Math.min(free, w) : w <= 40 ? Math.min(free, w) : 0; // em trecho vertical só cabe número
                const m = (cuts[j] + cuts[j - 1]) / 2;
                if (free > 0 && (!best || fit > best.fit || (fit === best.fit && free > best.free)))
                  best = { fit, free, hz, x: p.x + ((q.x - p.x) * m) / len, y: p.y + ((q.y - p.y) * m) / len };
              }
            });
            const a0 = pts[Math.floor((pts.length - 1) / 2)];
            const a1 = pts[Math.ceil((pts.length - 1) / 2)];
            const b = best as { fit: number; free: number; hz: boolean; x: number; y: number } | null;
            const mid =
              b && b.fit > 0 && size.w
                ? { x: (b.x / size.w) * 100, y: (b.y / size.h) * 100 }
                : { x: (a0.x + a1.x) / 2, y: (a0.y + a1.y) / 2 };
            const maxWidth = b && b.hz && b.fit > 0 && b.free < w ? Math.max(b.free, 48) : undefined;
            const x = (mid.x / 100) * size.w;
            let y = (mid.y / 100) * size.h;
            while (placed.some((r) => Math.abs(r.y - y) < LINE && x - half < r.x1 && x + half > r.x0)) y += LINE;
            placed.push({ x0: x - half, x1: x + half, y });
            const top = size.h ? (y / size.h) * 100 : mid.y;
            return (
              <span key={l.id} className="link-label" style={{ left: `${mid.x}%`, top: `${top}%`, maxWidth }} aria-hidden="true">
                {n !== undefined && <span className="route-n">{circled[n]}</span>}
                {text}
              </span>
            );
          });
        })()}
        {entities.map((e) => {
          const p = pos(e);
          const mark: Mark = !scene.entities.includes(e) ? 'removido' : marks.get(e.id);
          return (
            <div
              key={e.id}
              ref={(el) => {
                if (el) nodeRefs.current.set(e.id, el);
                else nodeRefs.current.delete(e.id);
              }}
              className={`node kind-${e.kind} state-${e.state ?? 'ok'}${mark ? ` mark-${mark}` : ''}`}
              style={{
                left: e.kind === 'nota' ? `clamp(var(--half), ${p.x}%, calc(100% - var(--half)))` : `${p.x}%`,
                top: `${p.y}%`,
              }}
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
              {e.state === 'adiado' && <span className="node-state">decisões adiadas</span>}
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
      <p className="diagram-legend text-small muted" aria-hidden="true">
        + novo · ~ mudou · − saiu · ①② ordem do caminho · cartão escuro = requisição, claro = resposta
      </p>
      <details className="diagram-text">
        <summary
          className="btn btn-ghost btn-sm"
          onClick={(ev) => {
            // Fechar: o <details> some na hora; seguramos o fechamento até o painel sair animado.
            const d = ev.currentTarget.parentElement as HTMLDetailsElement;
            const panel = d.querySelector<HTMLElement>('.diagram-text-panel');
            if (!d.open || !panel || reduce) return;
            ev.preventDefault();
            panel
              .animate(
                [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(0.96)' }],
                { duration: 160, easing: EASE_STANDARD },
              )
              .finished.then(() => (d.open = false), () => (d.open = false));
          }}
        >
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
                    {e.state && e.state !== 'ok' && <span className="dt-state"> · {STATE_TEXT[e.state] ?? e.state}</span>}
                  </dt>
                  {(e.meta || e.parts?.length) && (
                    <dd>{[e.meta, e.parts?.join('; ')].filter(Boolean).join(' · ')}</dd>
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
