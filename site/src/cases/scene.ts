// Cena e linha do tempo do caso, sem importar casos: é o que o cliente (CasePlayer, Diagram, Galeria) carrega.
// A validação e a trilha inteira ficam em index.ts, só no build.
import type { Case, Conceito, Entity, Hud, Link, SceneDelta } from './types';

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

/** Formas do termo que contam como uso no texto, em minúsculas. */
export const formasDe = (k: Conceito) => [k.termo, ...(k.formas ?? [])].map((f) => f.toLowerCase());
