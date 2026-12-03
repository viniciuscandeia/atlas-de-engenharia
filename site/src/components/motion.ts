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
