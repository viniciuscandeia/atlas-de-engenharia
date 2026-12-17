import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { inline, type Termos } from './Rich';
import type { Case, Conceito, DecisionStep, Hud, MetricDef, SceneDelta, Step } from '../cases/types';
import { isDecision } from '../cases/types';
import { applyScene, emptyScene, formasDe, timeline, type SceneState } from '../cases/scene';
import Diagram from './Diagram';
import Icon from './Icon';
import { finishAll, reducedMotion, setMotionPref, closeDetails, onSummaryClick } from './motion';
import { t } from '../i18n/pt-br';

interface Progress {
  passo: number;
  max: number;
  escolhas: Record<string, string>;
  /** Primeira escolha confirmada em cada decisão: mede o acerto de primeira. */
  primeiras?: Record<string, string>;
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

// Semente da ordem das opções: fixa na aba (sessionStorage), nova a cada visita. A posição não vira pista.
function lerSemente(): string {
  try {
    let s = sessionStorage.getItem('pd:v1:semente');
    if (!s) sessionStorage.setItem('pd:v1:semente', (s = Math.random().toString(36).slice(2)));
    return s;
  } catch {
    return Math.random().toString(36).slice(2);
  }
}
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** Opções embaralhadas pela semente; sem semente (no servidor), na ordem do arquivo. */
const embaralhar = (d: DecisionStep, semente: string) =>
  semente ? [...d.options].sort((a, b) => hash(semente + d.id + a.id) - hash(semente + d.id + b.id)) : d.options;

/** **negrito** e `código` nos parágrafos autorais. */
function fmt(m: MetricDef, v: number | null | undefined): string {
  if (v === null || v === undefined) return '?';
  if (m.format === 'estado') return ['ok', 'em risco', 'violado'][v] ?? '?';
  const digits = m.format === 'dec2' ? 2 : m.format === 'dec1' ? 1 : 0;
  const s = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: digits }).format(v);
  if (m.format === 'brl') return `R$ ${s}`;
  return m.unit ? `${s} ${m.unit}` : s;
}

interface Props {
  c: Case;
  base: string;
  atlasTitles: Record<string, string>;
  /** Próximo item publicado da trilha; ausente = volta para a home. */
  proximo?: { title: string; href: string };
  /** Conceitos ensinados em itens anteriores e usados aqui. */
  previos?: Conceito[];
}


// Borda que esconde conteúdo rolável esmaece (l, r ou lr): sem barra visível, é o sinal de que rola.
const fadeDe = (el: HTMLElement) =>
  el.scrollWidth > el.clientWidth + 1
    ? (el.scrollLeft > 1 ? 'l' : '') + (el.scrollLeft + el.clientWidth < el.scrollWidth - 1 ? 'r' : '')
    : '';
const marcarFade = (el: HTMLElement) => {
  const f = fadeDe(el);
  if (f) el.dataset.fade = f;
  else delete el.dataset.fade;
};

export default function CasePlayer({ c, base, atlasTitles, proximo, previos = [] }: Props) {
  const path = useMemo(() => timeline(c), [c]);
  const n = c.steps.length;
  const [progress, setProgress] = useState<Progress>({ passo: 0, max: 0, escolhas: {} });
  const [ready, setReady] = useState(false);
  const [semente, setSemente] = useState('');
  // Depois de uma escolha que não é a recomendada, a resposta só aparece quando o aluno pede.
  const [verTudo, setVerTudo] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  // Falso no servidor (que não sabe a preferência; o CSS esconde Pausar/0,5× no movimento reduzido) e lido no
  // cliente antes da primeira pintura.
  const [reduce, setReduce] = useState(false);
  const goalsRef = useRef<HTMLDetailsElement>(null);
  const glossRef = useRef<HTMLDetailsElement>(null);
  const premRef = useRef<HTMLDetailsElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const consequenceRef = useRef<HTMLHeadingElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  // Faixa de métricas que rola de lado vira região focável e rotulada (o teclado rola, inclusive no Safari).
  const hudRef = useRef<HTMLDivElement>(null);
  // A borda que esconde métricas esmaece (l, r ou lr): sem barra visível, é o sinal de que a faixa rola.
  const [hudRola, setHudRola] = useState(false);
  const [hudFade, setHudFade] = useState('');
  // Faixa que não cabe com as metas à vista aperta em degraus, do mais folgado ao mais apertado, e fica no primeiro que
  // cabe: 1 tira os ícones, aperta os vãos e deixa Pausar/Repetir só com ícone; 2 tira da vista a unidade da meta ao
  // lado de um valor (fica no title e no leitor de tela); 3 tira a meta da pílula (fica o ✗ de fora da meta).
  // O degrau é do caso e da largura, não do passo: mede a faixa e os moldes (abaixo: o último passo sem a reserva dos
  // controles e o último com traço com ela), e só sobe; volta a medir do 0 quando a largura da linha muda. Senão a faixa
  // mudava de forma entre passos e entre opções da mesma decisão (ícones entrando e saindo).
  const [hudApertado, setHudApertado] = useState(0);
  const hudDegrau = useRef({ w: -1, n: 0 });
  const medirHud = () => {
    const el = hudRef.current!;
    const wrap = el.parentElement!;
    const w = wrap.offsetWidth;
    if (w !== hudDegrau.current.w) hudDegrau.current = { w, n: 0 };
    const comControles = wrap.classList.contains('tem-controles');
    const moldes = [...wrap.querySelectorAll<HTMLElement>('.hud-molde')];
    const cabe = (e: HTMLElement) => e.scrollWidth <= e.clientWidth + 1;
    // Cada molde com a reserva dele; a faixa com a do passo.
    const cabeTudo = () => {
      const ok = moldes.every((m) => (wrap.classList.toggle('tem-controles', !!m.dataset.reserva), cabe(m)));
      wrap.classList.toggle('tem-controles', comControles);
      return ok && cabe(el);
    };
    let n = hudDegrau.current.n;
    for (; ; n++) {
      for (const e of [el, ...moldes]) {
        if (n) e.setAttribute('data-apertado', String(n));
        else e.removeAttribute('data-apertado');
      }
      if (n === 3 || cabeTudo()) break;
    }
    hudDegrau.current.n = n;
    setHudApertado(n);
    setHudRola(el.scrollWidth > el.clientWidth + 1);
    setHudFade(fadeDe(el));
  };
  useEffect(() => {
    const el = hudRef.current!;
    const ro = new ResizeObserver(medirHud);
    ro.observe(el);
    ro.observe(el.firstElementChild!);
    // Barra de passos: mesmo esmaecimento, direto no DOM (as duas cópias, palco e painel).
    const ols = rootRef.current!.querySelectorAll<HTMLElement>('.steps-nav ol');
    const ro2 = new ResizeObserver(() => ols.forEach(marcarFade));
    ols.forEach((ol) => ro2.observe(ol));
    return () => {
      ro.disconnect();
      ro2.disconnect();
    };
  }, []);
  const moved = useRef(false);

  // Estado salvo: lido só no cliente para não divergir da hidratação, mas antes da primeira pintura (o script do
  // <head> esconde o passo do servidor enquanto isso; data-passo sai aqui).
  useLayoutEffect(() => {
    const raw = load<Progress>(key(c.id), { passo: 0, max: 0, escolhas: {} });
    // Descarta escolhas que não existem mais no caso (ids renomeados ou removidos).
    const valid = new Map(c.steps.filter(isDecision).map((d) => [d.id, new Set(d.options.map((o) => o.id))]));
    const validas = (r?: Record<string, string>) =>
      Object.fromEntries(Object.entries(r ?? {}).filter(([d, o]) => valid.get(d)?.has(o)));
    const escolhas = validas(raw?.escolhas);
    const primeiras = validas(raw?.primeiras);
    const num = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
    const saved: Progress = { passo: num(raw?.passo), max: num(raw?.max), escolhas, primeiras };
    const fromHash = Number(location.hash.replace('#passo-', '')) - 1;
    const passo = Number.isInteger(fromHash) && fromHash >= 0 && fromHash < n ? fromHash : Math.min(saved.passo, n - 1);
    setProgress({ ...saved, passo, max: Math.max(saved.max, passo) });
    setGoalsOpen(load('pd:v1:objetivos-aberto', false));
    setReduce(reducedMotion());
    setSemente(lerSemente());
    setReady(true);
    delete document.documentElement.dataset.passo;
    const onHash = () => {
      const i = Number(location.hash.replace('#passo-', '')) - 1;
      if (Number.isInteger(i) && i >= 0 && i < n) goRef.current(i, false);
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
  // Escolha que não é a recomendada: palco, HUD e conta mostram o que ela causa. Depois de "Ver a recomendada", o caso
  // segue pelo caminho recomendado (o texto diz isso), e o palco também.
  const offPath = !!decision && !!chosen && chosen !== decision.recommended && !verTudo;

  // Faixa que rola: ao trocar de passo e ao confirmar (ou revelar) uma escolha, a última métrica que mudou, ganhou
  // valor ou entrou fica à vista (as novas entram no fim, justamente a parte escondida); sem mudança, volta ao começo.
  useEffect(() => {
    // Metas que entram ou saem sem mudar a largura da faixa apertada não disparam o ResizeObserver: mede aqui.
    medirHud();
    const h = hudRef.current!;
    const m = [...h.querySelectorAll<HTMLElement>('.metric.is-changed, .metric.is-new')].pop();
    if (h.scrollWidth <= h.clientWidth + 1) return;
    const behavior = reducedMotion() ? 'auto' : 'smooth';
    if (!m) return void h.scrollTo({ left: 0, behavior }); // nada mudou: volta ao começo da faixa
    const folga = 40; // a borda esmaecida
    const alvo =
      m.offsetLeft + m.offsetWidth > h.scrollLeft + h.clientWidth - folga
        ? m.offsetLeft + m.offsetWidth - h.clientWidth + folga
        : m.offsetLeft < h.scrollLeft + folga
          ? m.offsetLeft - folga
          : null;
    if (alvo !== null) h.scrollTo({ left: alvo, behavior });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, chosen, offPath]);

  const before = i > 0 ? path[i - 1] : { scene: emptyScene(), hud: {} as Hud, targets: {} as Hud };
  // O que o aluno via antes de trocar de passo (go). Palco e setas da faixa comparam com isso, não com o passo
  // anterior do roteiro: ao voltar ou pular, são outros. Nulo ao carregar e ao escolher numa decisão (vale before).
  const veio = useRef<{ de: number; scene: SceneState; hud: Hud } | null>(null);

  // Primeira decisão sem resposta: os passos depois dela ficam travados (go para nela).
  const gate = c.steps.findIndex((s) => isDecision(s) && !progress.escolhas[s.id]);
  // Clique num passo travado leva à decisão pendente, foca a 1ª opção e pulsa o bloco (depois do render).
  const [pulso, setPulso] = useState(0);
  useEffect(() => {
    if (!pulso) return;
    const d = rootRef.current?.querySelector<HTMLElement>('.decision');
    d?.querySelector('input')?.focus();
    if (d && !reducedMotion())
      d.animate([{ backgroundColor: 'transparent' }, { backgroundColor: getComputedStyle(d).getPropertyValue('--step-decisao-subtle') }, { backgroundColor: 'transparent' }], {
        duration: 700,
        easing: 'ease-in-out',
      });
  }, [pulso]);

  // Barra de passos: embaixo do palco; em desktop de duas colunas com janela baixa, o CSS mostra a cópia do topo do trilho
  // (só números). A oculta fica em display: none, fora da árvore de acessibilidade.
  const stepsNav = (onde: 'palco' | 'painel') => (
          <nav className={`steps-nav steps-nav-${onde}`} aria-label="Passos do caso">
            <ol onScroll={(e) => marcarFade(e.currentTarget)}>
              {c.steps.map((s, k) => {
                const travado = gate !== -1 && k > gate;
                const estado =
                  k === i ? 'is-current' : k < i ? 'is-past' : travado ? 'is-locked' : k <= progress.max ? 'is-visited' : '';
                return (
                <li key={s.id} className={`${estado}${isDecision(s) && progress.escolhas[s.id] ? ' is-answered' : ''}`}>
                  <a
                    href={`#passo-${k + 1}`}
                    aria-current={k === i ? 'step' : undefined}
                    aria-disabled={travado || undefined}
                    title={s.short}
                    aria-label={`${t.step} ${k + 1} ${t.of} ${n}: ${t.stepKinds[s.kind]} — ${s.title}${travado ? ` (${t.stepLocked.replace('{n}', String(gate + 1))})` : ''}`}
                    onClick={(e) => {
                      e.preventDefault();
                      if (!travado) return go(k);
                      if (gate !== i) go(gate, false);
                      setPulso((p) => p + 1);
                    }}
                  >
                    <span className={`steps-n k-${s.kind}`} aria-hidden="true">
                      <span>{k + 1}</span>
                    </span>
                    <span className="steps-short">{s.short}</span>
                  </a>
                </li>
                );
              })}
            </ol>
          </nav>
  );

  // O que o palco mostra agora.
  let scene: SceneState = path[i].scene;
  let hud: Hud = path[i].hud;
  let trace = step.scene.trace ?? [];
  if (pending) {
    scene = before.scene;
    hud = before.hud;
    trace = [];
  } else if (offPath) {
    const opt = decision!.options.find((o) => o.id === chosen)!;
    const delta: SceneDelta = opt.scene ?? {};
    scene = applyScene(before.scene, delta);
    hud = { ...before.hud, ...opt.hud };
    trace = delta.trace ?? [];
  }
  // Ordem mostrada das opções: a mesma no bloco e no "Confirmar: B" do rodapé.
  const opcoes = decision ? embaralhar(decision, semente) : [];
  // Painel de conta: segue o palco. Na troca de passo, o que estava esmaece; o do passo novo entra quando o palco
  // assenta (onSettle do Diagram), não no meio do movimento.
  const calc = pending || offPath ? undefined : step.calculo;
  const [conta, setConta] = useState(calc);
  // Metas e o que mudou só valem para o caminho recomendado e depois da escolha.
  const targets = pending || offPath ? (i > 0 ? path[i - 1].targets : ({} as Hud)) : path[i].targets;

  function go(next: number, focus = true) {
    if (next < 0 || next >= n) return;
    // Não pula decisões pendentes: para na primeira sem escolha entre o passo atual e o destino. Uma pendente que já
    // ficou para trás (progresso salvo antes de ela existir, salto pelo endereço) não trava o avanço.
    if (next > i) {
      const gate = c.steps.findIndex((s, k) => k >= i && k < next && isDecision(s) && !progress.escolhas[s.id]);
      if (gate !== -1) next = gate;
      if (next === i) {
        // Salto recusado (ex.: #passo-N além da decisão): o endereço volta ao passo em que a tela está.
        history.replaceState(null, '', `#passo-${i + 1}`);
        return;
      }
    }
    finishAll(rootRef.current);
    veio.current = { de: i, scene, hud };
    moved.current = focus;
    setProgress((p) => ({ ...p, passo: next, max: Math.max(p.max, next) }));
    history.replaceState(null, '', `#passo-${next + 1}`);
  }

  // O ouvinte de hashchange é criado uma vez: chama sempre a versão atual de go.
  const goRef = useRef(go);
  goRef.current = go;

  // Layout effect: rola antes do efeito do traço checar se o palco está à vista.
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    // Duas colunas: só o trilho rola, e o foco leva o título ao topo dele. Coluna única: o foco não rola a página
    // (o palco sumia para cima); se o palco não está à vista o bastante para o traço tocar, volta ao topo da tela.
    const unica = !matchMedia('(min-width: 74em) and (min-height: 36em)').matches;
    titleRef.current?.focus({ preventScroll: unica });
    const st = rootRef.current?.querySelector('.diagram > .stage')?.getBoundingClientRect();
    if (!unica || !st) return;
    const seen = Math.min(st.bottom, innerHeight) - Math.max(st.top, 0);
    // Mesmo limite com que o Diagram decide tocar o traço.
    if (seen < 0.6 * Math.min(st.height, innerHeight))
      rootRef.current!.querySelector('.stage-col')!.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [i]);

  // Linha do tempo acompanha o passo atual.
  useEffect(() => {
    // Rola só a lista (scrollIntoView rolaria a página inteira no celular).
    rootRef.current?.querySelectorAll<HTMLElement>('.steps-nav li.is-current').forEach((li) => {
      const ol = li.parentElement!;
      ol.scrollTo({ left: li.offsetLeft - ol.clientWidth / 2 + li.clientWidth / 2 });
      marcarFade(ol);
    });
  }, [i]);

  // Objetivos, Glossário e "Componentes e ligações" fecham com Esc e com clique fora (painel sai animado).
  useEffect(() => {
    const close = (keep?: Node | null) => {
      const g = goalsRef.current;
      if (g && !g.contains(keep ?? null)) closeDetails(g, () => toggleGoals(false));
      for (const d of [glossRef.current, premRef.current, rootRef.current?.querySelector<HTMLDetailsElement>('.diagram-text')]) {
        if (d && !d.contains(keep ?? null)) closeDetails(d);
      }
    };
    const onDown = (e: PointerEvent) => close(e.target as Node);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('pointerdown', onDown);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('pointerdown', onDown);
      removeEventListener('keydown', onKey);
    };
  });

  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    setSelected(null);
    setVerTudo(false);
  }, [i]);

  const confirm = () => {
    if (!decision || !selected) return;
    veio.current = null;
    setProgress((p) => ({
      ...p,
      escolhas: { ...p.escolhas, [decision.id]: selected },
      primeiras: { [decision.id]: selected, ...p.primeiras },
    }));
    requestAnimationFrame(() => consequenceRef.current?.focus());
  };
  const retry = () => {
    if (!decision) return;
    veio.current = null;
    setProgress((p) => {
      const escolhas = { ...p.escolhas };
      delete escolhas[decision.id];
      return { ...p, escolhas };
    });
    setSelected(null);
    setVerTudo(false);
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>('.decision legend')?.focus());
  };

  // Setas ← → fora de campos, grupos de rádio e faixas roláveis (lá a seta rola).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.closest('input, textarea, select, dialog, [role=radiogroup], [role=region]') || el.isContentEditable)) return;
      if (e.key === 'ArrowRight' && !pending) go(i + 1);
      if (e.key === 'ArrowLeft') go(i - 1);
      // R e Espaço só com o foco dentro do caso (exceção do WCAG 2.1.4) e fora de botão e link, onde
      // Espaço já ativa o controle. Espaço só na tela única de desktop: em coluna única ele rola a página.
      const root = rootRef.current;
      if (!root || !el || !root.contains(el) || el.closest('button, a, summary')) return;
      const stage = root.querySelector('.diagram > .stage');
      if (e.key === 'r' || e.key === 'R') stage?.dispatchEvent(new Event('pd:repetir'));
      if (e.key === ' ' && matchMedia('(min-width: 74em) and (min-height: 36em)').matches) {
        e.preventDefault();
        stage?.dispatchEvent(new Event('pd:pausar'));
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  // Objetivo alcançado: passo visitado e, se for decisão, com a recomendada escolhida (de primeira ou depois de
  // "Tentar de novo"; "Ver a recomendada" sozinho não conta).
  const reached = c.objetivos.map((_, k) =>
    c.steps.some((s, si) => s.objetivo === k && si <= progress.max && (!isDecision(s) || progress.escolhas[s.id] === s.recommended)),
  );
  const reachedCount = reached.filter(Boolean).length;

  const goalsList = (cls: string) => (
    <ul className={cls}>
      {c.objetivos.map((g, k) => (
        <li key={g} className={reached[k] ? 'is-done' : ''}>
          <span aria-hidden="true">{reached[k] ? '✓' : '○'}</span>
          <span className="sr-only">{reached[k] ? 'concluído: ' : 'pendente: '}</span>
          {g}
        </li>
      ))}
    </ul>
  );

  const toggleGoals = (open: boolean) => {
    setGoalsOpen(open);
    save('pd:v1:objetivos-aberto', open);
  };

  // Decisão pendente: o HUD é o do passo anterior, sem variações destacadas.
  const prevHud = pending ? hud : (veio.current?.hud ?? before.hud);
  const shownMetrics = c.metrics.filter((m) => hud[m.id] !== undefined || targets[m.id] !== undefined);
  // Fora das decisões (lá a consequência já mostra), o "antes → depois" das métricas vai por escrito em
  // "O que mudou": na faixa ele só existe no title e no leitor de tela.
  const mudancas = decision
    ? []
    : shownMetrics.filter((m) => {
        const o = before.hud[m.id];
        return o !== undefined && o !== null && hud[m.id] !== undefined && o !== hud[m.id];
      });

  // Pílula de uma métrica na faixa (e no molde que mede o aperto).
  const pilula = (m: MetricDef, hud: Hud, prevHud: Hud, targets: Hud) => {
    const v = hud[m.id];
    const old = prevHud[m.id];
    const tgt = targets[m.id];
    // Voltar a "?" (passo de antes da medida) não é variação.
    const changed = old !== undefined && old !== null && old !== v && v !== undefined && v !== null;
    // De "?" para um número: não tem seta (não há de onde subir), mas mudou e precisa ficar à vista.
    const ganhou = old === null && v !== undefined && v !== null;
    const novo = i > 0 && old === undefined && v !== undefined;
    const worse =
      m.better !== 'neutral' &&
      typeof v === 'number' &&
      typeof tgt === 'number' &&
      (m.better === 'down' ? v > tgt : v < tgt);
    const hasTgt = tgt !== undefined && tgt !== null;
    const sinal = m.better === 'down' ? '≤' : '≥';
    const tgtText = hasTgt ? `${sinal}${fmt(m, tgt)}` : '';
    // Unidade da meta à parte: na faixa apertada (degrau 2) sai da vista quando o valor ao lado já a mostra.
    const un = v === null || v === undefined ? undefined : 'metric-un';
    return (
      <div
        key={m.id}
        className={`metric${worse ? ' is-bad' : ''}${changed || ganhou ? ' is-changed' : ''}${novo ? ' is-new' : ''}`}
        title={`${m.label}${hasTgt ? ` · meta ${tgtText}` : ''}${changed ? ` · era ${fmt(m, old)}` : ''}`}
      >
        <dt className="label">
          {m.icon && (
            <span className="metric-icon" aria-hidden="true">
              <Icon name={m.icon} size={14} />
            </span>
          )}
          <span aria-hidden={m.curto ? true : undefined}>{m.curto ?? m.label}</span>
          {m.curto && <span className="sr-only">{m.label}</span>}
        </dt>
        <dd>
          <span className="metric-value" key={String(v)}>
            {v === null || v === undefined ? (
              <>
                <span aria-hidden="true">?</span>
                <span className="sr-only">ainda sem valor</span>
              </>
            ) : m.origem === 'ilustrativo' ? (
              <>
                <span className="metric-aprox" aria-hidden="true">≈</span>
                <span className="sr-only">estimativa: </span>
                {fmt(m, v)}
              </>
            ) : (
              fmt(m, v)
            )}
          </span>
          {changed && <Delta m={m} from={old} to={v} compact />}
          {hasTgt && (
            <span className="metric-target">
              <span className="sr-only">meta </span>
              <span className="metric-target-valor">
                {sinal}
                {m.format === 'brl' && <span className={un}>R$ </span>}
                {fmt({ ...m, format: m.format === 'brl' ? undefined : m.format, unit: '' }, tgt)}
                {m.unit && m.format !== 'brl' && <span className={un}> {m.unit}</span>}
              </span>
              {worse && (
                <>
                  <strong aria-hidden="true"> ✗</strong>
                  <span className="sr-only"> fora da meta</span>
                </>
              )}
            </span>
          )}
        </dd>
      </div>
    );
  };
  // Moldes da faixa: o último passo (sem a reserva dos controles) e o último com traço (com ela), como o caminho
  // recomendado os mostra. ponytail: as métricas só se acumulam, então o último é o mais largo; um passo ou opção mais
  // largo ainda pode subir o degrau (que então fica).
  const comTraco = c.steps.findLastIndex((s) => !!s.scene.trace?.length);
  const moldes = [
    { k: n - 1, reserva: false },
    ...(comTraco >= 0 && !reduce ? [{ k: comTraco, reserva: true }] : []),
  ];

  const kind = step.kind;
  // Acerto de primeira: conta só a primeira escolha confirmada de cada decisão.
  const decisoes = c.steps.map((s, k) => [s, k] as const).filter(([s]) => isDecision(s)) as [DecisionStep, number][];
  const primeiras = progress.primeiras ?? {};
  const placar = {
    total: decisoes.length,
    certas: decisoes.filter(([d]) => primeiras[d.id] === d.recommended),
    rever: decisoes.filter(([d]) => primeiras[d.id] && primeiras[d.id] !== d.recommended).map(([, k]) => k),
  };
  // Glossário: termos dos passos já vistos, em ordem alfabética.
  const glossary = c.steps
    .slice(0, progress.max + 1)
    .flatMap((s) => s.conceitos ?? [])
    .sort((a, b) => a.termo.localeCompare(b.termo, 'pt-BR'));
  // Muda com o caminho mostrado (não com verTudo): "Ver as outras" depois da recomendada não repete o traço.
  const playKey = `${i}:${pending ? '' : offPath ? chosen : 'rec'}`;
  // Fora das decisões, tudo aparece; numa decisão, só depois da escolha certa ou quando o aluno pede a resposta.
  const revelado = !decision || (!!chosen && (chosen === decision.recommended || verTudo));
  // Termo já ensinado, em negrito no texto, vira link para a página de conceitos (definição no title).
  const termos: Termos = new Map();
  for (const k of [...previos, ...c.steps.slice(0, revelado ? i + 1 : i).flatMap((s) => s.conceitos ?? [])])
    for (const f of formasDe(k)) termos.set(f, { href: `${base}/conceitos/#${k.id}`, titulo: k.texto.replace(/\*\*|`/g, '') });
  const rich = (s: string) => inline(s, termos);
  const conceitosCard = step.conceitos && step.conceitos.length > 0 && revelado && (
    <section className="conceitos" aria-labelledby="conceitos-h">
      <p className="label" id="conceitos-h">
        {t.conceitos}
      </p>
      <dl>
        {step.conceitos.map((k) => (
          <div key={k.termo}>
            <dt>{k.termo}</dt>
            <dd>{inline(k.texto)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );

  return (
    <div className="case" ref={rootRef} data-kind={kind}>
      <div className="case-body">
        <section className="stage-col" aria-label={t.stage}>
          <div className="step-peek" aria-hidden="true">
            <p className={`chip k-${kind}`}>
              <span>{t.stepShapes[kind]}</span> {t.stepKinds[kind]}
            </p>
            <p className="step-peek-title">{step.title}</p>
          </div>
          <div className={`hud-wrap${trace.length > 0 && !reduce ? ' tem-controles' : ''}`}>
            <div
              className="hud"
              ref={hudRef}
              onScroll={medirHud}
              data-fade={hudFade || undefined}
              data-apertado={hudApertado || undefined}
              {...(hudRola && { tabIndex: 0, role: 'region', 'aria-label': t.metrics })}
            >
              <dl className="hud-list">{shownMetrics.map((m) => pilula(m, hud, prevHud, targets))}</dl>
            </div>
            {/* Moldes da faixa (invisíveis, altura 0): o degrau de aperto mede também neles, para a faixa ter a mesma
                forma desde o passo 1. */}
            {moldes.map(({ k, reserva }) => {
              const p = path[k];
              return (
                <div key={k + String(reserva)} className="hud hud-molde" aria-hidden="true" data-reserva={reserva || undefined} data-apertado={hudApertado || undefined}>
                  <dl className="hud-list">
                    {c.metrics
                      .filter((m) => p.hud[m.id] !== undefined || p.targets[m.id] !== undefined)
                      .map((m) => pilula(m, p.hud, k > 0 ? path[k - 1].hud : p.hud, p.targets))}
                  </dl>
                </div>
              );
            })}
            {conta && (
              <aside className={`calculo${conta === calc ? '' : ' is-saindo'}`} aria-label={conta.titulo} aria-hidden={conta !== calc || undefined}>
                <p className="calculo-titulo">
                  <Icon name={conta.icone ?? 'cronometro'} size={16} /> {conta.titulo}
                </p>
                {conta.linhas.map((l) => (
                  <p key={l}>{l}</p>
                ))}
                <p className={`calculo-destaque${conta.tom === 'alerta' ? ' is-alerta' : ''}`}>{conta.destaque}</p>
              </aside>
            )}
          </div>

          <Diagram
            scene={scene}
            prev={pending ? null : (veio.current?.scene ?? before.scene)}
            volta={!!veio.current && veio.current.de > i}
            trace={trace}
            playKey={playKey}
            reduce={reduce}
            onSettle={() => setConta(calc)}
            reservaTopo={calc ? 152 : 0}
            legenda={shownMetrics.some((m) => m.origem === 'ilustrativo') ? t.illustrative : undefined}
          />

          {stepsNav('palco')}
        </section>

        <section className="rail" aria-labelledby="step-title">
          <div className="rail-bar">
            <span className="rail-count">
              {t.step} {i + 1} {t.of} {n}
            </span>
            <details className="goals" ref={goalsRef} open={goalsOpen} onToggle={(e) => toggleGoals((e.target as HTMLDetailsElement).open)}>
              <summary className="btn btn-ghost" onClick={(ev) => onSummaryClick(ev, () => toggleGoals(false))}>
                <Icon name="alvo" size={18} /> {t.goals}{' '}
                <span className="count">
                  {reachedCount}/{c.objetivos.length}
                </span>
              </summary>
              {goalsList('goals-panel')}
            </details>
            <details className="goals glossary" ref={glossRef}>
              <summary className="btn btn-ghost" onClick={(ev) => onSummaryClick(ev)}>
                <Icon name="livro" size={18} /> {t.glossario}
              </summary>
              <div className="goals-panel glossary-panel">
                {glossary.length === 0 ? (
                  <p className="muted">{t.glossarioVazio}</p>
                ) : (
                  <dl>
                    {glossary.map((k) => (
                      <div key={k.termo}>
                        <dt>{k.termo}</dt>
                        <dd>{inline(k.texto)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {previos.length > 0 && (
                  <>
                    <p className="label glossary-sec">De lições anteriores</p>
                    <dl>
                      {previos.map((k) => (
                        <div key={k.id}>
                          <dt>
                            <a href={`${base}/conceitos/#${k.id}`}>{k.termo}</a>
                          </dt>
                          <dd>{inline(k.texto)}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </div>
            </details>
            {c.premises.length > 0 && (
              <details className="goals glossary" ref={premRef}>
                <summary className="btn btn-ghost" onClick={(ev) => onSummaryClick(ev)}>
                  <Icon name="ajustes" size={18} /> {t.premissas}
                </summary>
                <div className="goals-panel glossary-panel">
                  <p className="muted">{t.premissasIntro}</p>
                  <dl>
                    {c.premises.map((p) => (
                      <div key={p.id}>
                        <dt>{p.id}</dt>
                        <dd>{p.text}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </details>
            )}
            <button
              type="button"
              className="btn btn-ghost btn-icon-sm"
              aria-pressed={reduce}
              aria-label={t.reduceMotion}
              title={t.reduceMotion}
              onClick={() => {
                setMotionPref(!reduce);
                setReduce(!reduce);
              }}
            >
              <Icon name="movimento" size={18} />
            </button>
          </div>
          {stepsNav('painel')}
          <div className="rail-scroll" tabIndex={-1}>
            <div className="rail-content" key={i}>
              <div className="rail-meta">
                <p className={`chip k-${kind}`}>
                  <span aria-hidden="true">{t.stepShapes[kind]}</span> {t.stepKinds[kind]}
                  {decision?.exercicio && <> · {t.exercicio[decision.exercicio]}</>}
                </p>
              </div>
              <h2 id="step-title" ref={titleRef} tabIndex={-1}>
                {step.title}
              </h2>
              {step.body.map((p, k) => (
                <p key={k}>{rich(p)}</p>
              ))}

              {(i === 0 || kind === 'resumo') && (
                <section className="goals-inline" aria-labelledby="goals-inline-t">
                  <p className="label" id="goals-inline-t">
                    {t.goals}{' '}
                    <span className="count">
                      {reachedCount}/{c.objetivos.length}
                    </span>
                  </p>
                  {goalsList('goals-list')}
                </section>
              )}

              {!decision && conceitosCard}

              {kind === 'resumo' && placar.total > 0 && (
                <aside className="placar" aria-labelledby="placar-t">
                  <p className="label" id="placar-t">
                    {t.placar.replace('{n}', String(placar.certas.length)).replace('{total}', String(placar.total))}
                  </p>
                  {placar.rever.length > 0 && (
                    <>
                      <p>{t.placarRever}</p>
                      <ul>
                        {placar.rever.map((k) => (
                          <li key={k}>
                            <a href={`#passo-${k + 1}`} onClick={(e) => (e.preventDefault(), go(k))}>
                              {c.steps[k].title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </aside>
              )}

              {decision && (
                <DecisionBlock
                  d={decision}
                  opcoes={opcoes}
                  verTudo={verTudo}
                  onVerTudo={() => {
                    // O palco passa ao caminho recomendado: marcas e fantasmas comparam com o que o aluno via.
                    veio.current = { de: i, scene, hud };
                    setVerTudo(true);
                  }}
                  conceitos={conceitosCard}
                  rich={rich}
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

              {revelado && (
                <>
                  {step.callout && (
                    <aside className={`callout tone-${step.callout.tone}`}>
                      <p className="label">
                        <span aria-hidden="true">{step.callout.tone === 'ideia' ? '✦ ' : '! '}</span>
                        {t.callout[step.callout.tone]}
                      </p>
                      <p>{rich(step.callout.text)}</p>
                    </aside>
                  )}
                  {((step.diff.length > 0 && !offPath) || mudancas.length > 0) && (
                    <div className="diff">
                      <p className="label">{t.changed}</p>
                      <ul>
                        {mudancas.map((m) => (
                          <li key={m.id} className="op-chg">
                            <span className="diff-glyph" aria-hidden="true">~</span>
                            <span className="sr-only">{t.diffOps['~']}: </span>
                            {m.curto ?? m.label}: {fmt(m, before.hud[m.id])} → {fmt(m, hud[m.id])}
                          </li>
                        ))}
                        {!offPath && step.diff.map((d, k) => (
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
            {pending ? (
              // Decisão pendente: o primário confirma a opção marcada (submit do form da decisão; Enter no rádio também).
              <button
                type="submit"
                form="decision-form"
                className="btn btn-primary"
                aria-disabled={!selected}
                aria-describedby={selected ? undefined : 'next-hint'}
              >
                {selected
                  ? `${t.confirm}: ${LETTERS[opcoes.findIndex((o) => o.id === selected)]}`
                  : i < n - 1
                    ? `${t.next}: ${c.steps[i + 1].short} →`
                    : t.confirm}
              </button>
            ) : i < n - 1 ? (
              <button type="button" className="btn btn-primary" onClick={() => go(i + 1)}>
                {t.next}: {c.steps[i + 1].short} →
              </button>
            ) : (
              <a className="btn btn-primary" href={proximo?.href ?? `${base}/`}>
                {proximo ? `${t.next}: ${proximo.title} →` : t.finish}
              </a>
            )}
            <span id="next-hint" role="status" className="text-small muted next-hint">
              {pending && !selected ? t.chooseFirst : ''}
            </span>
            {i === 0 && (
              <span className="text-small muted kbd-hint" aria-hidden="true">
                <kbd>←</kbd> <kbd>→</kbd> passos · <kbd>R</kbd> repetir · <kbd>Espaço</kbd> pausar
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

interface DecisionProps {
  d: DecisionStep;
  /** Opções na ordem mostrada (embaralhada). */
  opcoes: DecisionStep['options'];
  verTudo: boolean;
  onVerTudo: () => void;
  /** Cartão de conceitos do passo: aparece só com a resposta. */
  conceitos: React.ReactNode;
  /** Texto com termos já ensinados como links. */
  rich: (s: string) => React.ReactNode;
  chosen?: string;
  selected: string | null;
  onSelect: (id: string) => void;
  onConfirm: () => void;
  onRetry: () => void;
  consequenceRef: React.RefObject<HTMLHeadingElement | null>;
  metrics: MetricDef[];
  before: Hud;
}

const LETTERS = 'ABCDEFGH';

/** Pílula de variação de uma métrica (mesma aparência no HUD e no trilho). */
function Delta({
  m,
  from,
  to,
  label = false,
  compact = false,
}: {
  m: MetricDef;
  from: number | null | undefined;
  to: number | null | undefined;
  /** true: nome inteiro da métrica; 'curto': o nome da faixa (o inteiro vai no title). */
  label?: boolean | 'curto';
  /** Na faixa de métricas: só a seta; o valor anterior vai para leitor de tela e para o title. */
  compact?: boolean;
}) {
  const num = typeof from === 'number' && typeof to === 'number';
  const up = num && (to as number) > (from as number);
  const worse = num && m.better !== 'neutral' && (m.better === 'down' ? up : !up);
  const arrow = num ? (up ? '▲' : '▼') : '';
  return (
    compact ? (
      <span className={`metric-trend${worse ? ' is-worse' : ''}`}>
        <span aria-hidden="true">{arrow}</span>
        <span className="sr-only">
          {up ? 'subiu' : 'caiu'}; era {fmt(m, from)}
        </span>
      </span>
    ) : (
    <span
      className={`metric-delta${worse ? ' is-worse' : num && m.better !== 'neutral' ? ' is-better' : ''}`}
      title={label === 'curto' && m.curto ? m.label : undefined}
    >
      {label && <>{label === 'curto' ? (m.curto ?? m.label) : m.label}: </>}
      {from === undefined || from === null ? fmt(m, to) : `${fmt(m, from)} → ${fmt(m, to)}`}
      {arrow && <span aria-hidden="true"> {arrow}</span>}
    </span>
    )
  );
}

function DecisionBlock({ d, opcoes, verTudo, onVerTudo, conceitos, rich, chosen, selected, onSelect, onConfirm, onRetry, consequenceRef, metrics, before }: DecisionProps) {
  if (!chosen) {
    // Sem botão próprio: o primário do rodapé vira "Confirmar: B" (form="decision-form").
    return (
      <form
        id="decision-form"
        className="decision"
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm();
        }}
      >
        <fieldset>
          <legend tabIndex={-1}>{d.prompt}</legend>
          {opcoes.map((o, k) => (
            <label key={o.id} className={`option${selected === o.id ? ' is-selected' : ''}`}>
              <input type="radio" name={d.id} value={o.id} checked={selected === o.id} onChange={() => onSelect(o.id)} />
              <span className="option-letter" aria-hidden="true">
                {LETTERS[k]}
              </span>
              <span className="option-text">{o.label}</span>
            </label>
          ))}
        </fieldset>
      </form>
    );
  }
  const isRec = chosen === d.recommended;
  const letra = (id: string) => LETTERS[opcoes.findIndex((o) => o.id === id)];
  // Primeiro só a consequência da escolha; as outras opções quando o aluno pede.
  const mostradas = verTudo ? opcoes : opcoes.filter((o) => o.id === chosen);
  const revelado = isRec || verTudo;
  const deltas = (o: (typeof d.options)[number]) =>
    metrics.filter((m) => o.hud[m.id] !== undefined && o.hud[m.id] !== before[m.id]);
  // A dica aponta para onde a escolha aparece: o palco (a opção tem cena), o painel (só mexe nas métricas) ou nenhum.
  const minha = d.options.find((o) => o.id === chosen)!;
  const dica = d.exercicio || (!minha.scene && !deltas(minha).length) ? t.tryOrSeeExercicio : minha.scene ? t.tryOrSee : t.tryOrSeePainel;
  // Sobe só ao confirmar nesta visita; revisitar um passo decidido não reanima.
  return (
    <div className={`decision${selected === chosen ? ' is-revealed' : ''}`}>
      {/* Veredito primeiro: o que você escolheu e qual era a recomendada. */}
      <h3 ref={consequenceRef} tabIndex={-1} className={`consequence-title${isRec ? ' is-rec' : ''}`}>
        {isRec ? (
          <>
            <span aria-hidden="true">✓ </span>
            {t.verdictRec}
          </>
        ) : verTudo ? (
          t.verdictOther.replace('{a}', letra(chosen)).replace('{b}', letra(d.recommended))
        ) : (
          t.verdictNotRec
        )}
      </h3>
      {!isRec && verTudo && (
        <p className="verdict-path">
          <span aria-hidden="true">◆ </span>
          {t.followsRecommended}
        </p>
      )}
      <ol className="options-result">
        {mostradas.map((o) => {
          const k = opcoes.indexOf(o);
          const mine = o.id === chosen;
          const rec = o.id === d.recommended;
          return (
            <li key={o.id} className={`${mine ? 'is-chosen' : ''}${rec ? ' is-rec' : ''}`} style={{ '--n': k } as React.CSSProperties}>
              <span className="option-letter" aria-hidden="true">
                {LETTERS[k]}
              </span>
              <div className="result-main">
                <p className="result-label">{o.label}</p>
                {(mine || rec || deltas(o).length > 0) && (
                  <p className="result-meta">
                    {mine && (
                      <span className="tag tag-mine">
                        <span aria-hidden="true">✓</span>
                        {t.yourChoice}
                      </span>
                    )}
                    {rec && (
                      <span className="tag tag-rec">
                        <span aria-hidden="true">◆</span>
                        {t.recommended}
                      </span>
                    )}
                    {deltas(o).map((m) => (
                      <Delta key={m.id} m={m} from={before[m.id]} to={o.hud[m.id]} label="curto" />
                    ))}
                  </p>
                )}
                {/* Cada opção diz o que acontece: quem acerta também lê por que as outras falham. */}
                <p className="result-consequence">{rich(o.consequence)}</p>
              </div>
            </li>
          );
        })}
      </ol>
      {!revelado && <p className="verdict-hint">{dica}</p>}
      {revelado && conceitos}
      {revelado && (
        <div className="explanation">
          <p className="label">{t.why}</p>
          {d.explanation.map((p, k) => (
            <p key={k}>{rich(p)}</p>
          ))}
        </div>
      )}
      <div className="decision-actions">
        <button type="button" className="btn btn-sm" onClick={onRetry}>
          ↺ {t.tryAnother}
        </button>
        {!verTudo && (
          <button type="button" className="btn btn-sm" onClick={onVerTudo}>
            {isRec ? t.seeOthers : t.seeAnswer}
          </button>
        )}
      </div>
    </div>
  );
}
