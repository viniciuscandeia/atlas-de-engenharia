// Utilitário único de movimento reduzido para CSS, WAAPI e rAF.
// Preferência do produto (data-motion na raiz) vence a do sistema.

export function reducedMotion(): boolean {
  if (typeof document === 'undefined') return true;
  const pref = document.documentElement.dataset.motion;
  if (pref === 'reduce') return true;
  if (pref === 'full') return false;
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function setMotionPref(reduce: boolean) {
  const v = reduce ? 'reduce' : 'full';
  document.documentElement.dataset.motion = v;
  try {
    localStorage.setItem('pd:v1:movimento', v);
  } catch {}
}

/** Encerra toda animação em curso no estado final (interrupção). */
export function finishAll(root: Element | null) {
  root?.getAnimations({ subtree: true }).forEach((a) => {
    try {
      a.finish();
    } catch {
      a.cancel();
    }
  });
}

export const EASE_STANDARD = 'cubic-bezier(0.2, 0, 0.38, 0.9)';

/** Token de movimento lido do CSS (fonte única: tokens.css), para WAAPI. */
export const cssVar = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim();
/** Duração de um token em ms (o build reescreve 240ms como .24s). */
export const cssMs = (el: Element, name: string) => {
  const v = cssVar(el, name);
  return parseFloat(v) * (v.endsWith('ms') ? 1 : 1000);
};

/** Fecha um <details> com o painel (último filho) saindo animado; `done` fecha de fato. */
export function closeDetails(d: HTMLDetailsElement | null, done?: () => void) {
  if (!d?.open || d.dataset.closing) return;
  // Foco dentro do painel que vai sumir volta ao botão que o abriu (senão cai no <body>).
  const summary = d.querySelector<HTMLElement>(':scope > summary');
  if (summary && d.contains(document.activeElement) && document.activeElement !== summary) summary.focus();
  const finish = done ?? (() => (d.open = false));
  const panel = d.lastElementChild as HTMLElement | null;
  if (reducedMotion() || !panel) return finish();
  d.dataset.closing = '1';
  panel
    .animate(
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(0.96)' }],
      { duration: 160, easing: EASE_STANDARD },
    )
    .finished.catch(() => {})
    .then(() => {
      delete d.dataset.closing;
      finish();
    });
}

/** onClick do <summary>: abrir segue o nativo; fechar espera a saída do painel. */
export function onSummaryClick(ev: { currentTarget: Element; preventDefault(): void }, done?: () => void) {
  const d = ev.currentTarget.parentElement as HTMLDetailsElement;
  if (!d.open) return;
  ev.preventDefault();
  closeDetails(d, done);
}

/** Troca o tema com revelação circular a partir de `from` (View Transitions); sem suporte ou com movimento reduzido, troca direta. */
export function switchTheme(next: 'light' | 'dark', from: Element, after?: () => void) {
  const apply = () => {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('pd:v1:tema', next);
    } catch {}
    after?.();
  };
  if (reducedMotion() || !document.startViewTransition) return apply();
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(apply).ready.then(() =>
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
      { duration: 550, easing: EASE_STANDARD, pseudoElement: '::view-transition-new(root)' },
    ),
  ).catch(() => {}); // transição abortada (aba oculta etc.): o tema já foi aplicado, só sem animação
}
