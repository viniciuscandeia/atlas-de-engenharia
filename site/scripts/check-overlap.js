// Checagem de sobreposição do diagrama de um caso: cada passo e cada opção de decisão.
// Uso: com `npm run preview` (ou dev) aberto, cole este arquivo no console da página e rode
//   await __colisao(1440, 900, 'mural-de-avisos');  // id do caso ou da lição; padrão: encurtador-de-url
//   await __colisao(1440, 900); await __colisao(1366, 768); await __colisao(1024, 768); await __colisao(375, 812);
//   __res  // { [largura]: { cenarios, problemas: [] } }
// Esperado: problemas vazio em toda largura. Restaura o progresso salvo ao terminar.
window.__colisao = async (W, H, id = 'encurtador-de-url') => {
// Caso ou lição: tenta /casos/ e cai para /licoes/.
const URL_ = (await fetch(`/atlas-de-engenharia/casos/${id}/`, { method: 'HEAD' })).ok
  ? `/atlas-de-engenharia/casos/${id}/`
  : `/atlas-de-engenharia/licoes/${id}/`;
const KEY = `pd:v1:caso:${id}`;
const dec = (v) => {
  if (!Array.isArray(v)) return v;
  const [t, x] = v;
  if (t === 1) return x.map(dec);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, dec(y)]));
  return x;
};
const html = await (await fetch(URL_)).text();
const doc = new DOMParser().parseFromString(html, 'text/html');
const island = [...doc.querySelectorAll('astro-island')].find((e) => e.getAttribute('component-url')?.includes('CasePlayer'));
const c = dec(JSON.parse(island.getAttribute('props')).c);
const steps = c.steps;
const rec = {};
for (const s of steps) if (s.kind === 'decisao') rec[s.id] = s.recommended;

const saved = [KEY, 'pd:v1:movimento'].map((k) => [k, localStorage.getItem(k)]);
localStorage.setItem('pd:v1:movimento', 'reduce');
const fr = document.createElement('iframe');
fr.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;border:0;z-index:99999;background:white`;
document.body.append(fr);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = async (passo, escolhas) => {
  localStorage.setItem(KEY, JSON.stringify({ passo, max: steps.length - 1, escolhas }));
  fr.src = URL_ + '?t=' + Math.random();
  await new Promise((r) => (fr.onload = r));
  await sleep(1400);
};
const check = (label) => {
  const d = fr.contentDocument;
  const st = d.querySelector('.stage');
  if (!st) return [`${label}: sem palco`];
  const S = st.getBoundingClientRect();
  const items = [];
  const add = (sel, kind, shrink = 0) =>
    st.querySelectorAll(sel).forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') return;
      const node = el.closest('.node');
      items.push({ kind, node, name: (node?.querySelector('.node-label')?.textContent || el.textContent).trim().slice(0, 24),
        r: new DOMRect(r.x + r.width * shrink, r.y + r.height * shrink, r.width * (1 - 2 * shrink), r.height * (1 - 2 * shrink)) });
    });
  add('.node .block', 'sólido', 0.12);
  add('.node:not(.kind-nota) > .node-pill', 'pílula');
  add('.node-chips', 'chip');
  add('.link-label', 'rótulo');
  add('.stage-notes', 'nota');
  add('.node.kind-nota > .node-pill', 'nota');
  const out = [];
  const hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
  for (let x = 0; x < items.length; x++) {
    const a = items[x];
    if (a.r.left < S.left - 1 || a.r.right > S.right + 1 || a.r.top < S.top - 1 || a.r.bottom > S.bottom + 1)
      out.push(`${label}: ${a.kind} "${a.name}" fora do palco`);
    for (let y = x + 1; y < items.length; y++) {
      const b = items[y];
      if (a.node && a.node === b.node) continue; // partes do mesmo nó
      if (a.kind === 'nota' && b.node?.closest('.stage-notes')) continue;
      if (b.kind === 'nota' && a.node?.closest('.stage-notes')) continue;
      if (hit(a.r, b.r)) out.push(`${label}: ${a.kind} "${a.name}" × ${b.kind} "${b.name}"`);
    }
  }
  // Rótulo curto da barra de passos cortado com reticências (vale só fora do celular, onde a barra é larga).
  if (W >= 1024)
    d.querySelectorAll('.steps-short').forEach((e) => {
      if (e.scrollWidth > e.clientWidth + 1) out.push(`${label}: rótulo de passo "${e.textContent}" cortado`);
    });
  return out;
};
const problems = [];
let total = 0;
const escolhas = {};
for (let i = 0; i < steps.length; i++) {
  const s = steps[i];
  if (s.kind === 'decisao') {
    await load(i, { ...escolhas });
    total++;
    problems.push(...check(`${i + 1} ${s.id} (pendente)`));
    for (const o of s.options) {
      await load(i, { ...escolhas, [s.id]: o.id });
      total++;
      problems.push(...check(`${i + 1} ${s.id}=${o.id}`));
    }
    escolhas[s.id] = rec[s.id];
  } else {
    await load(i, { ...escolhas });
    total++;
    problems.push(...check(`${i + 1} ${s.id}`));
  }
}
fr.remove();
for (const [k, v] of saved) v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
window.__res = window.__res || {};
window.__res[`${id} ${W}`] = { cenarios: total, problemas: problems };
};
