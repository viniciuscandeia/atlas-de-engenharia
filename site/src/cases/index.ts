import { encurtador } from './encurtador-de-url';
import { encurtadorCrescimento } from './encurtador-crescimento';
import { licoesFundamentos } from './licoes-fundamentos';
import { licoesContas } from './licoes-contas';
import { areaDoAluno } from './area-do-aluno';
import { licoesDados } from './licoes-dados';
import { listaDeTarefas } from './lista-de-tarefas';
import { licoesArquivos } from './licoes-arquivos';
import { albumDeFotos } from './album-de-fotos';
import { licoesVer } from './licoes-ver';
import { deliveryDeMadrugada } from './delivery-de-madrugada';
import { licoesMudar } from './licoes-mudar';
import { noiteDaPromocao } from './noite-da-promocao';
import { licoesDinheiro } from './licoes-dinheiro';
import { checkoutDeLojaPequena } from './checkout-de-loja-pequena';
import { licoesApi } from './licoes-api';
import { apiDeFretes } from './api-de-fretes-para-lojas-parceiras';
import { licoesUsuario } from './licoes-usuario';
import { appDePedidosDaPadaria } from './app-de-pedidos-da-padaria';
import { licoesServicos } from './licoes-servicos';
import { centralDeNotificacoes } from './central-de-notificacoes';
import { licoesFalhas } from './licoes-falhas';
import { vendaDeIngressosDoFestival } from './venda-de-ingressos-do-festival';
import { licoesCopiar } from './licoes-copiar';
import { paginaDeProdutoNaBlackFriday } from './pagina-de-produto-na-black-friday';
import { licoesDividir } from './licoes-dividir';
import { feedDeNoticias } from './feed-de-noticias';
import { licoesBuscar } from './licoes-buscar';
import { livrariaOnLine } from './livraria-on-line';
import { licoesCusto } from './licoes-custo';
import { aContaDaNuvemTriplicou } from './a-conta-da-nuvem-triplicou';
import { mural } from './mural-de-avisos';
import { licoesTempoReal } from './licoes-tempo-real';
import { chatEmGrupo } from './chat-em-grupo';
import { licoesEditarJunto } from './licoes-editar-junto';
import { editorColaborativo } from './editor-colaborativo';
import { licoesMapas } from './licoes-mapas';
import { entregadorMaisPerto } from './entregador-mais-perto';
import { licoesVideo } from './licoes-video';
import { aulasEmVideo } from './aulas-em-video';
import { licoesMuitosClientes } from './licoes-muitos-clientes';
import { agendaParaClinicas } from './agenda-para-clinicas';
import { licoesVenderComoServico } from './licoes-vender-como-servico';
import { agendaCobranca } from './agenda-cobranca';
import { licoesDadosParaDecidir } from './licoes-dados-para-decidir';
import { contadorDeCliques } from './contador-de-cliques';
import { licoesDesign } from './licoes-design';
import { classesDoEstacionamento } from './classes-do-estacionamento';
import { licoesIaComoPeca } from './licoes-ia-como-peca';
import { assistenteDeAtendimento } from './assistente-de-atendimento';
import { licoesEvoluirAArquitetura } from './licoes-evoluir-a-arquitetura';
import { sistemaDaCooperativa } from './sistema-da-cooperativa';
import { licoesAgentes } from './licoes-agentes';
import { agenteQueRemarca } from './agente-que-remarca';
import { licoesTimes } from './licoes-times';
import { aStartupDe5A50Pessoas } from './a-startup-de-5-a-50-pessoas';
import { licoesEscalaGlobal } from './licoes-escala-global';
import { carteiraDigital } from './carteira-digital';
import { modulos, planejados } from './modulos';
import type { Case, Conceito, Entity, Hud, ItemTrilha, Link, SceneDelta, Step } from './types';
import { isDecision, isPlanejado } from './types';

export { modulos };
export { grupoDe, grupos, tintaNivel, tintas } from './modulos';
export const cases: Case[] = [...licoesFundamentos, mural, encurtador, ...licoesContas, areaDoAluno, ...licoesDados, listaDeTarefas, ...licoesArquivos, albumDeFotos, encurtadorCrescimento, ...licoesVer, deliveryDeMadrugada, ...licoesMudar, noiteDaPromocao, ...licoesDinheiro, checkoutDeLojaPequena, ...licoesApi, apiDeFretes, ...licoesUsuario, appDePedidosDaPadaria, ...licoesServicos, centralDeNotificacoes, ...licoesFalhas, vendaDeIngressosDoFestival, ...licoesCopiar, paginaDeProdutoNaBlackFriday, ...licoesDividir, feedDeNoticias, ...licoesBuscar, livrariaOnLine, ...licoesCusto, aContaDaNuvemTriplicou, ...licoesTempoReal, chatEmGrupo, ...licoesEditarJunto, editorColaborativo, ...licoesMapas, entregadorMaisPerto, ...licoesVideo, aulasEmVideo, ...licoesMuitosClientes, agendaParaClinicas, ...licoesVenderComoServico, agendaCobranca, ...licoesDadosParaDecidir, contadorDeCliques, ...licoesDesign, classesDoEstacionamento, ...licoesTimes, aStartupDe5A50Pessoas, ...licoesIaComoPeca, assistenteDeAtendimento, ...licoesEvoluirAArquitetura, sistemaDaCooperativa, ...licoesAgentes, agenteQueRemarca, ...licoesEscalaGlobal, carteiraDigital];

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

/** Lança erro se o caso for inconsistente. Roda no build. */
export function validateCase(c: Case): void {
  const fail = (step: Step, msg: string) => {
    throw new Error(`[caso ${c.id}] passo "${step.id}": ${msg}`);
  };
  const metricIds = new Set(c.metrics.map((m) => m.id));
  const stepIds = new Set<string>();
  const termos = new Set<string>();
  let scene = emptyScene();
  let hud: Hud = {};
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
    if (isDecision(s)) {
      const rec = s.options.find((o) => o.id === s.recommended);
      if (!rec) fail(s, 'recommended não existe');
      // A resposta não pode sair da forma: a recomendada não é a opção mais longa.
      const outras = s.options.filter((o) => o !== rec);
      if (rec!.label.length > Math.max(...outras.map((o) => o.label.length)))
        fail(s, `a recomendada é a opção mais longa (${rec!.label.length} caracteres)`);
      // Toda opção não recomendada mostra a consequência no palco, não só em texto.
      if (s.exercicio && s.conceitos?.length) fail(s, 'exercício não ensina conceito novo');
      for (const o of s.exercicio ? [] : outras) {
        const mudaHud = Object.entries(o.hud).some(([k, v]) => v !== hud[k]);
        if (!mudaHud && !o.scene) fail(s, `opção "${o.id}" não muda o painel nem o diagrama`);
      }
      // Conceitos da decisão aparecem depois da escolha: as opções não podem depender deles.
      const ks = s.conceitos ?? [];
      if (ks.length > 2) fail(s, `decisão com ${ks.length} conceitos novos (máximo 2)`);
      for (const o of s.options)
        for (const k of ks)
          if (o.label.toLowerCase().includes(k.termo.toLowerCase()))
            fail(s, `opção "${o.id}" usa "${k.termo}", que só é explicado depois da escolha`);
    }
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
    hud = { ...hud, ...s.hud };
    if (s.objetivo !== undefined && !c.objetivos[s.objetivo]) fail(s, 'objetivo inexistente');
  }
  // Nem a mais longa nem, quase sempre, a mais curta: o tamanho do rótulo não pode virar pista.
  const ds = c.steps.filter(isDecision).filter((d) => d.options.length > 2);
  const curtas = ds.filter((d) => {
    const rec = d.options.find((o) => o.id === d.recommended)!;
    return d.options.every((o) => o === rec || o.label.length > rec.label.length);
  });
  if (curtas.length > ds.length / 2)
    throw new Error(`[caso ${c.id}] a recomendada é a opção mais curta em ${curtas.length} de ${ds.length} decisões`);
}

/** Formas do termo que contam como uso no texto, em minúsculas. */
export const formasDe = (k: Conceito) => [k.termo, ...(k.formas ?? [])].map((f) => f.toLowerCase());

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** O texto usa a forma como palavra inteira (não dentro de outra palavra). */
const usa = (texto: string, forma: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapar(forma)}(?![\\p{L}\\p{N}])`, 'iu').test(texto);

/** Todo o texto que o aluno lê num passo. */
function textosDoPasso(s: Step): string[] {
  return [
    s.title,
    ...s.body,
    s.callout?.text ?? '',
    ...s.diff.map((d) => d.text),
    ...(s.conceitos ?? []).map((k) => k.texto),
    ...(isDecision(s) ? [s.prompt, ...s.options.flatMap((o) => [o.label, o.consequence]), ...s.explanation] : []),
  ];
}

/** Conceitos ensinados em itens anteriores e usados em cada item: derivados do texto, não declarados à mão. */
export const previosDe = new Map<string, string[]>();

/**
 * Lança erro se a trilha for inconsistente: ids, módulos, pré-requisitos e, varrendo o texto,
 * termo usado antes do passo que o ensina. Preenche previosDe.
 */
export function validateTrilha(items: ItemTrilha[]): void {
  const escritos = items.filter((i): i is Case => !isPlanejado(i));
  // Onde cada conceito é ensinado: posição (item, passo) na ordem da trilha.
  const onde = new Map<string, { k: Conceito; item: number; passo: number }>();
  escritos.forEach((c, ci) =>
    c.steps.forEach((s, si) =>
      (s.conceitos ?? []).forEach((k) => {
        if (onde.has(k.id)) throw new Error(`[trilha ${c.id}] conceito "${k.id}" já foi ensinado`);
        onde.set(k.id, { k, item: ci, passo: si });
      }),
    ),
  );
  // Orçamento de conceitos novos por item, conforme o nível do módulo (docs/planejamento/trilha.md).
  const orcamento = { iniciante: [5, 8], intermediario: [6, 10], avancado: [6, 12] } as const;
  const nivel = new Map(modulos.map((m) => [m.id, m.nivel]));
  for (const c of escritos) {
    const n = c.steps.reduce((t, s) => t + (s.conceitos?.length ?? 0), 0);
    const max = orcamento[nivel.get(c.modulo) ?? 'iniciante'][c.formato === 'caso' ? 1 : 0];
    if (n > max) throw new Error(`[trilha ${c.id}] ${n} conceitos novos (máximo ${max} para ${c.formato} deste nível)`);
  }
  for (const { k, item } of onde.values())
    if (k.aprofunda && !items.some((i) => i.id === k.aprofunda))
      throw new Error(`[trilha ${escritos[item].id}] conceito "${k.id}": aprofunda '${k.aprofunda}' não existe`);
  // Conceito que um item planejado vai ensinar a fundo: quem o ensina antes, de passagem, aponta para ele.
  for (const p of items.filter(isPlanejado))
    for (const id of p.ensina ?? []) {
      const o = onde.get(id);
      if (!o) throw new Error(`[trilha ${p.id}] ensina "${id}", que nenhum item escrito ensina`);
      if (o.k.aprofunda !== p.id) throw new Error(`[trilha ${escritos[o.item].id}] conceito "${id}" precisa de aprofunda: '${p.id}'`);
    }
  const vistos = new Set<string>();
  for (const i of items) {
    const fail = (msg: string) => {
      throw new Error(`[trilha ${i.id}] ${msg}`);
    };
    if (vistos.has(i.id)) fail('id repetido');
    if (!ordemModulo.has(i.modulo)) fail(`módulo "${i.modulo}" não existe`);
    if (!isPlanejado(i)) {
      for (const p of i.prerequisitos ?? []) if (!vistos.has(p)) fail(`pré-requisito "${p}" não vem antes`);
      const ci = escritos.indexOf(i);
      const previos = new Set<string>();
      i.steps.forEach((s, si) => {
        const texto = textosDoPasso(s).join('\n');
        for (const [id, o] of onde) {
          if (!formasDe(o.k).some((f) => usa(texto, f))) continue;
          if (o.item < ci) previos.add(id);
          else if (o.item > ci || o.passo > si)
            fail(`passo "${s.id}" usa "${o.k.termo}" antes de ensinar (ensinado em ${escritos[o.item].id}/${escritos[o.item].steps[o.passo].id})`);
        }
      });
      previosDe.set(i.id, [...previos]);
    }
    vistos.add(i.id);
  }
}

for (const c of cases) validateCase(c);
validateTrilha(trilha);
