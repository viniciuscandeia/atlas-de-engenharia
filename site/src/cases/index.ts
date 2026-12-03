import { encurtador } from './encurtador-de-url';
import type { Case, Entity, Hud, Link, SceneDelta, Step } from './types';
import { isDecision } from './types';

export const cases: Case[] = [encurtador];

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

for (const c of cases) validateCase(c);
