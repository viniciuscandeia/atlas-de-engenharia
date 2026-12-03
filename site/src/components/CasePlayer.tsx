import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Case, DecisionStep, Hud, MetricDef, SceneDelta, Step } from '../cases/types';
import { isDecision } from '../cases/types';
import { applyScene, emptyScene, timeline, type SceneState } from '../cases';
import Diagram from './Diagram';
import { finishAll, reducedMotion, setMotionPref } from './motion';
import { t } from '../i18n/pt-br';

interface Progress {
  passo: number;
  max: number;
  escolhas: Record<string, string>;
}

const key = (id: string) => `pd:v1:caso:${id}`;
const load = <T,>(k: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
};
const save = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

/** **negrito** e `código` nos parágrafos autorais. */
function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) =>
    part.startsWith('**') ? (
      <strong key={i}>{part.slice(2, -2)}</strong>
    ) : part.startsWith('`') ? (
      <code key={i}>{part.slice(1, -1)}</code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

function fmt(m: MetricDef, v: number | null | undefined): string {
  if (v === null || v === undefined) return '?';
  const digits = m.format === 'dec2' ? 2 : m.format === 'dec1' ? 1 : 0;
  const s = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits }).format(v);
  if (m.format === 'brl') return `R$ ${s}`;
  return m.unit ? `${s} ${m.unit}` : s;
}

interface Props {
  c: Case;
  base: string;
  atlasTitles: Record<string, string>;
}

export default function CasePlayer({ c, base, atlasTitles }: Props) {
  const path = useMemo(() => timeline(c), [c]);
  const n = c.steps.length;
  const [progress, setProgress] = useState<Progress>({ passo: 0, max: 0, escolhas: {} });
  const [ready, setReady] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [reduce, setReduce] = useState(true);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const consequenceRef = useRef<HTMLHeadingElement>(null);
  const trailRef = useRef<HTMLDialogElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Estado salvo: lido só no cliente para não divergir da hidratação.
  useEffect(() => {
    const raw = load<Progress>(key(c.id), { passo: 0, max: 0, escolhas: {} });
    // Descarta escolhas que não existem mais no caso (ids renomeados ou removidos).
    const valid = new Map(c.steps.filter(isDecision).map((d) => [d.id, new Set(d.options.map((o) => o.id))]));
    const escolhas = Object.fromEntries(
      Object.entries(raw?.escolhas ?? {}).filter(([d, o]) => valid.get(d)?.has(o)),
    );
    const num = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
    const saved: Progress = { passo: num(raw?.passo), max: num(raw?.max), escolhas };
    const fromHash = Number(location.hash.replace('#passo-', '')) - 1;
    const passo = Number.isInteger(fromHash) && fromHash >= 0 && fromHash < n ? fromHash : Math.min(saved.passo, n - 1);
    setProgress({ ...saved, passo, max: Math.max(saved.max, passo) });
    setGoalsOpen(load('pd:v1:objetivos-aberto', false));
    setReduce(reducedMotion());
    setReady(true);
    const onHash = () => {
      const i = Number(location.hash.replace('#passo-', '')) - 1;
      if (Number.isInteger(i) && i >= 0 && i < n) go(i, false);
    };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready) save(key(c.id), progress);
  }, [progress, ready, c.id]);

  const i = progress.passo;
  const step: Step = c.steps[i];
  const decision = isDecision(step) ? (step as DecisionStep) : null;
  const chosen = decision ? progress.escolhas[decision.id] : undefined;
  const pending = !!decision && !chosen;

  const before = i > 0 ? path[i - 1] : { scene: emptyScene(), hud: {} as Hud, targets: {} as Hud };

  // O que o palco mostra agora.
  let scene: SceneState = path[i].scene;
  let hud: Hud = path[i].hud;
  let trace = step.scene.trace ?? [];
  if (pending) {
    scene = before.scene;
    hud = before.hud;
    trace = [];
  } else if (decision && chosen && chosen !== decision.recommended) {
    const opt = decision.options.find((o) => o.id === chosen)!;
    const delta: SceneDelta = opt.scene ?? {};
    scene = applyScene(before.scene, delta);
    hud = { ...before.hud, ...opt.hud };
    trace = delta.trace ?? [];
  }
  const targets = path[i].targets;

  function go(next: number, focus = true) {
    if (next < 0 || next >= n) return;
    finishAll(rootRef.current);
    moved.current = focus;
    setProgress((p) => ({ ...p, passo: next, max: Math.max(p.max, next) }));
    history.replaceState(null, '', `#passo-${next + 1}`);
  }

  useEffect(() => {
    if (moved.current) titleRef.current?.focus({ preventScroll: false });
    moved.current = false;
  }, [i]);

  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => setSelected(null), [i]);

  const confirm = () => {
    if (!decision || !selected) return;
    setProgress((p) => ({ ...p, escolhas: { ...p.escolhas, [decision.id]: selected } }));
    requestAnimationFrame(() => consequenceRef.current?.focus());
  };
  const retry = () => {
    if (!decision) return;
    setProgress((p) => {
      const escolhas = { ...p.escolhas };
      delete escolhas[decision.id];
      return { ...p, escolhas };
    });
    setSelected(null);
  };

  // Setas ← → fora de campos e grupos de rádio.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.closest('input, textarea, select, dialog, [role=radiogroup]') || el.isContentEditable)) return;
      if (e.key === 'ArrowRight' && !pending) go(i + 1);
      if (e.key === 'ArrowLeft') go(i - 1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  const reached = c.objetivos.map((_, k) => c.steps.some((s, si) => s.objetivo === k && si <= progress.max));
  const reachedCount = reached.filter(Boolean).length;

  const toggleGoals = (open: boolean) => {
    setGoalsOpen(open);
    save('pd:v1:objetivos-aberto', open);
  };

  const prevHud = pending ? (i > 1 ? path[i - 2].hud : {}) : before.hud;
  const shownMetrics = c.metrics.filter((m) => hud[m.id] !== undefined || targets[m.id] !== undefined);

  const kind = step.kind;
  const playKey = `${i}:${chosen ?? ''}`;

  return (
    <div className="case" ref={rootRef} data-kind={kind}>
      <header className="case-header">
        <a className="brand" href={`${base}/`}>
          <span className="brand-mark" aria-hidden="true">◆</span>
          <span className="brand-name">{t.siteName}</span>
        </a>
        <button type="button" className="btn btn-ghost" aria-haspopup="dialog" onClick={() => trailRef.current?.showModal()}>
          ☰ {t.trail}
        </button>
        <div className="case-progress">
          <span className="case-title">{c.title}</span>
          <span className="text-small muted">
            {t.step} {i + 1} {t.of} {n}
          </span>
          <span className="bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${(i + 1) / n})` }} />
          </span>
        </div>
        <details className="goals" open={goalsOpen} onToggle={(e) => toggleGoals((e.target as HTMLDetailsElement).open)}>
          <summary>
            {t.goals} · {reachedCount} {t.of} {c.objetivos.length}
          </summary>
          <ul className="goals-panel">
            {c.objetivos.map((g, k) => (
              <li key={g} className={reached[k] ? 'is-done' : ''}>
                <span aria-hidden="true">{reached[k] ? '✓' : '○'}</span>
                <span className="sr-only">{reached[k] ? 'concluído: ' : 'pendente: '}</span>
                {g}
              </li>
            ))}
          </ul>
        </details>
        <span className="spacer" />
        <button
          type="button"
          className="btn btn-ghost"
          aria-pressed={reduce}
          onClick={() => {
            setMotionPref(!reduce);
            setReduce(!reduce);
          }}
        >
          {t.reduceMotion}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
            document.documentElement.dataset.theme = next;
            try {
              localStorage.setItem('pd:v1:tema', next);
            } catch {}
          }}
        >
          {t.theme}
        </button>
      </header>

      <dialog className="trail" ref={trailRef} aria-labelledby="trail-title" onClick={(e) => e.target === trailRef.current && trailRef.current?.close()}>
        <div className="trail-inner">
          <div className="trail-head">
            <h2 id="trail-title">{t.trail}</h2>
            <button type="button" className="btn btn-ghost" onClick={() => trailRef.current?.close()}>
              Fechar
            </button>
          </div>
          <p className="label">Estudos de caso</p>
          <p className="trail-case">{c.title}</p>
          <ol className="trail-steps">
            {c.steps.map((s, k) => (
              <li key={s.id}>
                <a
                  href={`#passo-${k + 1}`}
                  aria-current={k === i ? 'step' : undefined}
                  onClick={() => trailRef.current?.close()}
                >
                  <span className={`shape k-${s.kind}`} aria-hidden="true">
                    {t.stepShapes[s.kind]}
                  </span>
                  {s.title}
                  {k <= progress.max && <span className="sr-only"> (visitado)</span>}
                </a>
              </li>
            ))}
          </ol>
          <p className="text-small muted">Mais casos em breve.</p>
        </div>
      </dialog>

      <div className="case-body">
        <section className="stage-col" aria-label="Palco">
          <dl className="hud">
            <p className="label hud-caption">{t.illustrative}</p>
            {shownMetrics.map((m) => {
              const v = hud[m.id];
              const old = prevHud[m.id];
              const tgt = targets[m.id];
              const changed = old !== undefined && old !== v && v !== undefined;
              const worse =
                m.better !== 'neutral' &&
                typeof v === 'number' &&
                typeof tgt === 'number' &&
                (m.better === 'down' ? v > tgt : v < tgt);
              const up = typeof v === 'number' && typeof old === 'number' && v > old;
              return (
                <div key={m.id} className={`metric${worse ? ' is-bad' : ''}${changed ? ' is-changed' : ''}`}>
                  <dt className="label">{m.label}</dt>
                  <dd>
                    <span className="metric-value" key={`${playKey}-${v}`}>
                      {fmt(m, v)}
                    </span>
                    {changed && (
                      <span className="metric-delta">
                        {fmt(m, old)} → {fmt(m, v)} <span aria-hidden="true">{up ? '▲' : '▼'}</span>
                      </span>
                    )}
                    {tgt !== undefined && tgt !== null && (
                      <span className="metric-target">
                        meta {m.better === 'down' ? '≤' : '≥'} {fmt(m, tgt)}
                        {worse && <strong> · fora da meta</strong>}
                      </span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>

          <Diagram scene={scene} prev={pending ? null : before.scene} trace={trace} playKey={playKey} />

          <nav className="steps-nav" aria-label="Passos do caso">
            <ol>
              {c.steps.map((s, k) => (
                <li key={s.id} className={`${k === i ? 'is-current' : ''}${k < i ? ' is-past' : ''}`}>
                  <a
                    href={`#passo-${k + 1}`}
                    aria-current={k === i ? 'step' : undefined}
                    aria-label={`${t.step} ${k + 1} ${t.of} ${n}: ${t.stepKinds[s.kind]} — ${s.title}`}
                    onClick={(e) => {
                      e.preventDefault();
                      go(k);
                    }}
                  >
                    <span className={`steps-n k-${s.kind}`} aria-hidden="true">
                      {k + 1}
                    </span>
                    <span className="steps-short">{s.short}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </section>

        <section className="rail" aria-labelledby="step-title">
          <div className="rail-scroll" tabIndex={-1}>
            <div className="rail-content" key={i}>
              <p className={`chip k-${kind}`}>
                <span aria-hidden="true">{t.stepShapes[kind]}</span> {t.stepKinds[kind]}
                <span className="muted"> · {t.step} {i + 1}/{n}</span>
              </p>
              <h2 id="step-title" ref={titleRef} tabIndex={-1}>
                {step.title}
              </h2>
              {step.body.map((p, k) => (
                <p key={k}>{inline(p)}</p>
              ))}

              {decision && (
                <DecisionBlock
                  d={decision}
                  chosen={chosen}
                  selected={selected}
                  onSelect={setSelected}
                  onConfirm={confirm}
                  onRetry={retry}
                  consequenceRef={consequenceRef}
                  metrics={c.metrics}
                  before={before.hud}
                />
              )}

              {!pending && (
                <>
                  {step.callout && (
                    <aside className={`callout tone-${step.callout.tone}`}>
                      <p className="label">
                        <span aria-hidden="true">{step.callout.tone === 'ideia' ? '✦ ' : '! '}</span>
                        {t.callout[step.callout.tone]}
                      </p>
                      <p>{inline(step.callout.text)}</p>
                    </aside>
                  )}
                  {step.diff.length > 0 && (
                    <div className="diff">
                      <p className="label">{t.changed}</p>
                      <ul>
                        {step.diff.map((d, k) => (
                          <li key={k} className={`op-${d.op === '-' ? 'rem' : d.op === '+' ? 'add' : 'chg'}`}>
                            <span className="diff-glyph" aria-hidden="true">
                              {d.op === '-' ? '−' : d.op}
                            </span>
                            <span className="sr-only">{t.diffOps[d.op]}: </span>
                            {d.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {step.pratica && (
                    <aside className="pratica" aria-label={t.pratica}>
                      <p className="label pratica-legend">{t.pratica}</p>
                      <p>
                        {step.pratica.text} {step.pratica.techs.join(' · ')}
                      </p>
                    </aside>
                  )}
                  {step.aprofundar && step.aprofundar.length > 0 && (
                    <div className="deeper">
                      <p className="label">{t.aprofundar}</p>
                      <ul>
                        {step.aprofundar.map((id) => (
                          <li key={id}>
                            <a href={`${base}/atlas/${id}/`}>{atlasTitles[id] ?? id}</a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          <div className="rail-nav">
            <button type="button" className="btn" onClick={() => go(i - 1)} disabled={i === 0}>
              ← {t.back}
            </button>
            {i < n - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                aria-disabled={pending}
                onClick={() => !pending && go(i + 1)}
                aria-describedby={pending ? 'next-hint' : undefined}
              >
                {t.next}: {c.steps[i + 1].short} →
              </button>
            ) : (
              <a className="btn btn-primary" href={`${base}/`}>
                {t.finish}
              </a>
            )}
            {pending && (
              <span id="next-hint" className="text-small muted next-hint">
                Escolha e confirme para seguir
              </span>
            )}
            <span className="text-small muted kbd-hint" aria-hidden="true">
              <kbd>←</kbd> <kbd>→</kbd> passos
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}

interface DecisionProps {
  d: DecisionStep;
  chosen?: string;
  selected: string | null;
  onSelect: (id: string) => void;
  onConfirm: () => void;
  onRetry: () => void;
  consequenceRef: React.RefObject<HTMLHeadingElement | null>;
  metrics: MetricDef[];
  before: Hud;
}

function DecisionBlock({ d, chosen, selected, onSelect, onConfirm, onRetry, consequenceRef, metrics, before }: DecisionProps) {
  if (!chosen) {
    return (
      <form
        className="decision"
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm();
        }}
      >
        <fieldset>
          <legend>{d.prompt}</legend>
          {d.options.map((o) => (
            <label key={o.id} className={`option${selected === o.id ? ' is-selected' : ''}`}>
              <input type="radio" name={d.id} value={o.id} checked={selected === o.id} onChange={() => onSelect(o.id)} />
              <span>{o.label}</span>
            </label>
          ))}
        </fieldset>
        <button type="submit" className="btn btn-primary" aria-disabled={!selected}>
          {t.confirm}
        </button>
        {!selected && <span className="text-small muted"> {t.chooseFirst}</span>}
      </form>
    );
  }
  const opt = d.options.find((o) => o.id === chosen)!;
  const rec = d.options.find((o) => o.id === d.recommended)!;
  const isRec = chosen === d.recommended;
  const changes = metrics.filter((m) => opt.hud[m.id] !== undefined && opt.hud[m.id] !== before[m.id]);
  return (
    <div className="decision is-revealed">
      <h3 ref={consequenceRef} tabIndex={-1} className="consequence-title">
        {t.consequence}
      </h3>
      <p className="text-small muted">
        {t.yourChoice}: <strong>{opt.label}</strong>
      </p>
      <p>{inline(opt.consequence)}</p>
      {changes.length > 0 && (
        <ul className="consequence-metrics text-small">
          {changes.map((m) => (
            <li key={m.id}>
              {m.label}: {fmt(m, before[m.id])} → {fmt(m, opt.hud[m.id])}
            </li>
          ))}
        </ul>
      )}
      <div className="explanation">
        <p className="label">
          <span className="rec-badge">◆ {t.recommended}</span> {isRec ? '— você escolheu este' : ''}
        </p>
        {!isRec && (
          <p>
            <strong>{rec.label}.</strong> {inline(rec.consequence)}
          </p>
        )}
        {d.explanation.map((p, k) => (
          <p key={k}>{inline(p)}</p>
        ))}
        {!isRec && <p className="text-small muted">O caso segue pelo caminho recomendado.</p>}
      </div>
      <button type="button" className="btn btn-ghost" onClick={onRetry}>
        ↺ {t.tryAnother}
      </button>
    </div>
  );
}
