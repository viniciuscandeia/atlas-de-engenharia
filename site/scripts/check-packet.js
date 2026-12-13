// Checagem da posição do pacote do traço: o ponto tem de andar em cima do fio desenhado, do surgir ao sumir.
// Uso: com `npm run preview` (ou dev) aberto numa lição ou caso, na vista iso (palco com 720 px ou mais), cole este
// arquivo no console da página e rode
//   await __pacote()           // passo atual, 6 s (quase duas voltas do laço)
//   await __pacote(6000, true) // todos os passos já liberados no progresso, um por vez (#passo-N)
//   __pacoteRes                // [{ passo, amostras, desvio, pior }]
// Esperado: desvio ≤ 1 (px do mundo) em todo passo com traço; amostras 0 = passo sem traço (ou bloqueado por decisão).
//
// Mede a posição RENDERIZADA (getBoundingClientRect do ponto, levada para o mundo pela escala da câmera), não a
// matriz do `transform`/`translate` do pacote: a escala do surgir, do sumir e do pulso entra na composição dos
// transforms e só aparece no que é desenhado. Ler só o deslocamento declarado escondeu esse defeito uma vez.
window.__pacote = async (ms = 6000, todos = false) => {
  const sleep = (t) => new Promise((r) => setTimeout(r, t));
  /** Fios desenhados, em px do mundo: os pontos do `d` de cada .link (M/L/Q; o Q da curva conta como dois pontos). */
  const fios = () =>
    [...document.querySelectorAll('.stage svg path.link')].map((p) => {
      const n = p.getAttribute('d').match(/-?[\d.]+/g).map(Number);
      const pts = [];
      for (let i = 0; i < n.length; i += 2) pts.push([n[i], n[i + 1]]);
      return pts;
    });
  const dSeg = (p, a, b) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
  };
  const medir = async () => {
    const run = document.querySelector('.packet-run');
    const world = document.querySelector('.stage.is-iso .world');
    if (!run || !world) return { amostras: 0, desvio: null, pior: null, aviso: 'sem palco iso (largura < 720 px?)' };
    const dot = run.firstElementChild;
    let [amostras, desvio, pior] = [0, 0, null];
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      const cs = getComputedStyle(dot);
      // Abaixo de 0,05 de opacidade o ponto não se vê: fora da conta (fim do sumir, espera entre voltas).
      if (!run.hidden && +cs.opacity > 0.05) {
        const r = dot.getBoundingClientRect();
        const w = world.getBoundingClientRect();
        const k = new DOMMatrix(getComputedStyle(world).transform).a;
        const p = [(r.x + r.width / 2 - w.x) / k, (r.y + r.height / 2 - w.y) / k];
        const d = Math.min(...fios().flatMap((f) => f.slice(1).map((b, i) => dSeg(p, f[i], b))));
        amostras++;
        if (d > desvio) [desvio, pior] = [d, { tipo: run.dataset.kind, x: Math.round(p[0]), y: Math.round(p[1]), opacidade: +cs.opacity, escala: cs.scale }];
      }
      await sleep(20);
    }
    return { amostras, desvio: Math.round(desvio * 10) / 10, pior };
  };
  const res = [];
  if (!todos) res.push({ passo: location.hash, ...(await medir()) });
  else {
    const n = document.querySelector('.steps-nav')?.querySelectorAll('a').length || 12;
    for (let i = 1; i <= n; i++) {
      location.hash = `#passo-${i}`;
      await sleep(1500); // palco assenta (câmera, entradas) antes de o traço sair
      if (location.hash !== `#passo-${i}`) break;
      res.push({ passo: location.hash, ...(await medir()) });
    }
  }
  window.__pacoteRes = res;
  console.table(res.map(({ pior, ...r }) => r));
  return res;
};
