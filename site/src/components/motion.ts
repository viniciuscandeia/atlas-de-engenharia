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
