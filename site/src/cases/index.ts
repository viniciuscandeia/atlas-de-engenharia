import { encurtador } from './encurtador-de-url';
import { modulos, planejados } from './modulos';
import type { Case, Conceito, Entity, Hud, ItemTrilha, Link, SceneDelta, Step } from './types';
import { isDecision, isPlanejado } from './types';

export { modulos };
export const cases: Case[] = [encurtador];

const ordemModulo = new Map(modulos.map((m, i) => [m.id, i]));

/** Trilha inteira: por módulo, lições e depois o caso. Escrito substitui o planejado de mesmo id. */
export const trilha: ItemTrilha[] = [
  ...planejados.map((p) => cases.find((c) => c.id === p.id) ?? p),
  ...cases.filter((c) => !planejados.some((p) => p.id === c.id)),
].sort(
  (a, b) =>
    (ordemModulo.get(a.modulo) ?? 99) - (ordemModulo.get(b.modulo) ?? 99) ||
    Number(a.formato === 'caso') - Number(b.formato === 'caso'),
);

/** Todos os conceitos ensinados, por id, com o item e o passo que ensinam. */
export const conceitos = new Map<string, Conceito & { item: string; passo: string }>(
  cases.flatMap((c) => c.steps.flatMap((s) => (s.conceitos ?? []).map((k) => [k.id, { ...k, item: c.id, passo: s.id }] as const))),
);

export interface SceneState {
  entities: Entity[];
  links: Link[];
}

export const emptyScene = (): SceneState => ({ entities: [], links: [] });

export function applyScene(prev: SceneState, d: SceneDelta): SceneState {
  const removed = new Set(d.remove ?? []);
  const removedLinks = new Set(d.removeLinks ?? []);
  let entities = prev.entities.filter((e) => !removed.has(e.id));
  for (const u of d.update ?? []) {
    entities = entities.map((e) => (e.id === u.id ? { ...e, ...u } : e));
  }
  entities = [...entities, ...(d.add ?? [])];
  const ids = new Set(entities.map((e) => e.id));
  const links = [...prev.links.filter((l) => !removedLinks.has(l.id)), ...(d.addLinks ?? [])].filter(
    (l) => ids.has(l.from) && ids.has(l.to),
  );
  return { entities, links };
}

/** Estado da cena e do HUD ao final de cada passo (caminho recomendado). */
export function timeline(c: Case): { scene: SceneState; hud: Hud; targets: Hud }[] {
  const out: { scene: SceneState; hud: Hud; targets: Hud }[] = [];
  let scene = emptyScene();
  let hud: Hud = {};
  let targets: Hud = {};
  for (const s of c.steps) {
    scene = applyScene(scene, s.scene);
    hud = { ...hud, ...s.hud };
    targets = { ...targets, ...s.hudTargets };
    out.push({ scene, hud, targets });
  }
  return out;
}

/** Ids do atlas citados por todos os casos: são os únicos publicados. */
export const publishedAtlasIds = new Set(cases.flatMap((c) => c.steps.flatMap((s) => s.aprofundar ?? [])));

/** Lança erro se o caso for inconsistente. Roda no build. */
export function validateCase(c: Case): void {
  const fail = (step: Step, msg: string) => {
    throw new Error(`[caso ${c.id}] passo "${step.id}": ${msg}`);
  };
  const metricIds = new Set(c.metrics.map((m) => m.id));
  const stepIds = new Set<string>();
  const termos = new Set<string>();
  let scene = emptyScene();
  for (const s of c.steps) {
    if (stepIds.has(s.id)) fail(s, 'id repetido');
    stepIds.add(s.id);
    for (const k of s.conceitos ?? []) {
      const t = k.termo.toLowerCase();
      if (termos.has(t)) fail(s, `conceito "${k.termo}" já foi ensinado antes`);
      termos.add(t);
    }
    const huds = [s.hud, s.hudTargets ?? {}, ...(isDecision(s) ? s.options.map((o) => o.hud) : [])];
    for (const h of huds) for (const k of Object.keys(h)) if (!metricIds.has(k)) fail(s, `métrica desconhecida "${k}"`);
    if (isDecision(s) && !s.options.some((o) => o.id === s.recommended)) fail(s, 'recommended não existe');
    const deltas = [s.scene, ...(isDecision(s) ? s.options.flatMap((o) => (o.scene ? [o.scene] : [])) : [])];
    for (const d of deltas) {
      const ids = new Set(scene.entities.map((e) => e.id));
      for (const id of [...(d.remove ?? []), ...(d.update ?? []).map((u) => u.id)])
        if (!ids.has(id)) fail(s, `entidade "${id}" não existe`);
      const next = applyScene(scene, d);
      const linkIds = new Set(next.links.map((l) => l.id));
      for (const l of d.addLinks ?? []) if (!linkIds.has(l.id)) fail(s, `ligação "${l.id}" aponta para entidade ausente`);
      for (const h of d.trace ?? []) if (!linkIds.has(h.link)) fail(s, `traço usa ligação ausente "${h.link}"`);
    }
    scene = applyScene(scene, s.scene);
    if (s.objetivo !== undefined && !c.objetivos[s.objetivo]) fail(s, 'objetivo inexistente');
  }
}

/** Lança erro se a trilha for inconsistente: ids, módulos, pré-requisitos e conceitos vindos de antes. */
export function validateTrilha(items: ItemTrilha[]): void {
  const vistos = new Set<string>();
  const ensinados = new Set<string>();
  for (const i of items) {
    const fail = (msg: string) => {
      throw new Error(`[trilha ${i.id}] ${msg}`);
    };
    if (vistos.has(i.id)) fail('id repetido');
    if (!ordemModulo.has(i.modulo)) fail(`módulo "${i.modulo}" não existe`);
    if (!isPlanejado(i)) {
      for (const p of i.prerequisitos ?? []) if (!vistos.has(p)) fail(`pré-requisito "${p}" não vem antes`);
      for (const k of i.conceitosPrevios ?? []) if (!ensinados.has(k)) fail(`conceito prévio "${k}" não foi ensinado antes`);
      for (const s of i.steps)
        for (const k of s.conceitos ?? []) {
          if (ensinados.has(k.id)) fail(`conceito "${k.id}" já foi ensinado`);
          ensinados.add(k.id);
        }
    }
    vistos.add(i.id);
  }
}

for (const c of cases) validateCase(c);
validateTrilha(trilha);
