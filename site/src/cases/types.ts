// Modelo de dados de um estudo de caso. Um caso é uma sequência de passos;
// cada passo descreve o texto do trilho e um delta sobre a cena e o HUD.

import type { IconName } from '../components/Icon';

export type MetricId = string;
export type Locale = 'pt-br' | 'en';
export type Nivel = 'iniciante' | 'intermediario' | 'avancado';
/** Lição: um conceito, 5–8 passos. Caso: sistema completo que fecha o módulo, 10–16 passos. */
export type Formato = 'licao' | 'caso';

export interface Modulo {
  /** 'NN-slug', ex.: '01-fundamentos'. */
  id: string;
  numero: number;
  titulo: string;
  resumo: string;
  nivel: Nivel;
}

export interface MetricDef {
  id: MetricId;
  label: string;
  /** Nome curto para a faixa de métricas; o label inteiro vai em title e para leitor de tela. */
  curto?: string;
  unit: string;
  /** Direção boa: 'down' = menor é melhor (latência, custo). */
  better: 'up' | 'down' | 'neutral';
  /** calculado = sai de uma conta sobre as premissas; ilustrativo = estimativa plausível, para comparar opções. */
  origem: 'calculado' | 'ilustrativo';
  /** estado: 0 = ok, 1 = em risco, 2 = violado (para o que não é número: autorização, cobrança dupla). */
  format?: 'int' | 'dec1' | 'dec2' | 'pct' | 'brl' | 'estado';
  icon?: IconName;
}

export interface Premise {
  id: string;
  text: string;
}

/** Id de tópico do atlas: 'assunto/NN-slug' (ou 3 níveis em subpastas). */
export type AtlasRef = string;

/** Valores do HUD após o passo. Só o que muda; null = desconhecido ("?"). */
export type Hud = Partial<Record<MetricId, number | null>>;

export type StepKind = 'problema' | 'solucao' | 'tradeoff' | 'decisao' | 'resumo';

export type EntityKind =
  | 'cliente'
  | 'servico'
  | 'banco'
  | 'cache'
  | 'fila'
  | 'balanceador'
  | 'externo'
  /** Uma pessoa (ou duas ou três com nome, cada uma numa peça). */
  | 'ator'
  /** Arquivo ou documento: folha, lista, fatura, log exportado. */
  | 'arquivo'
  /** Um vídeo (original, trecho, aula gravada). */
  | 'video'
  /** Armazenamento grande: armazenamento de objetos, armazém de dados. Base de vetores consultada a cada pedido é `banco`. */
  | 'armazem'
  /** Modelo de linguagem (ou outro modelo de IA). */
  | 'modelo'
  /** Mapa, área, rota ou cerca geográfica. */
  | 'mapa'
  /** Veículo: moto, patinete, bicicleta, caminhão. */
  | 'veiculo'
  /** Empresa cliente (inquilino): clínica, academia, loja. */
  | 'empresa'
  /** Sistema antigo que ainda roda. */
  | 'legado'
  /** Grupo de pessoas (clientes, equipe, alunos): uma multidão sobre a placa. */
  | 'pessoas'
  | 'nota';

export type EntityState = 'ok' | 'sobrecarga' | 'falha' | 'adiado';

export interface Entity {
  id: string;
  kind: EntityKind;
  label: string;
  /** Coluna (camada) e linha na grade do palco, começando em 0. */
  col: number;
  row: number;
  state?: EntityState;
  /** Uso em % (só com `state: 'sobrecarga'`): mostra o medidor acima da peça. Sem ele, só a marca "sobrecarga". */
  carga?: number;
  /** Texto curto extra no nó (ex.: "51/70%"). */
  meta?: string;
  /** Itens listados dentro do nó (ex.: módulos de um monolito). */
  parts?: string[];
  /** Nome da zona (região, data center, cozinha, faixa dedicada): peças com a mesma zona ganham um contorno tracejado em volta, com o nome. */
  zona?: string;
}

export interface Link {
  id: string;
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

export type PacketKind = 'req' | 'res' | 'falha' | 'hit' | 'fila';

/** Um salto do traço animado: pacote percorre a ligação. */
export interface Hop {
  link: string;
  kind: PacketKind;
  /** true = percorre a ligação de 'to' para 'from'. */
  reverse?: boolean;
  /** Rótulo que aparece no nó de chegada (ex.: "hit", "409"). */
  note?: string;
}

export interface SceneDelta {
  add?: Entity[];
  update?: (Partial<Entity> & { id: string })[];
  remove?: string[];
  addLinks?: Link[];
  removeLinks?: string[];
  /** Traço do passo (substitui o anterior; ausente = sem traço). */
  trace?: Hop[];
}

export interface DiffItem {
  op: '+' | '~' | '-';
  text: string;
}

export interface Callout {
  tone: 'ideia' | 'cuidado';
  text: string;
}

export interface Pratica {
  text: string;
  techs: string[];
}

/** Termo novo, ensinado no passo em que aparece pela primeira vez. */
export interface Conceito {
  /** kebab-case, único em toda a trilha; âncora em /conceitos/#id. */
  id: string;
  termo: string;
  /** Uma ou duas frases. Aceita **negrito** e `código`. */
  texto: string;
  /** Outras formas que contam como uso do termo no texto (plural, variação). O termo já conta. */
  formas?: string[];
  /** Id do item planejado que ensina este conceito a fundo. Obrigatório se algum planejado o lista em `ensina`. */
  aprofunda?: string;
}

export interface StepBase {
  id: string;
  kind: StepKind;
  /** Rótulo curto da timeline (1–2 palavras). */
  short: string;
  title: string;
  /** Parágrafos autorais. Aceita **negrito** e `código`. */
  body: string[];
  /** Conceitos novos do passo: aparecem antes da decisão e no Glossário. */
  conceitos?: Conceito[];
  callout?: Callout;
  diff: DiffItem[];
  hud: Hud;
  /** Painel de conta sobre o palco (como "Tempo médio de leitura"): título, linhas e a linha final em destaque. */
  calculo?: { titulo: string; linhas: string[]; destaque: string; tom?: 'ok' | 'alerta'; icone?: IconName };
  /** Metas (linhas-alvo) exibidas no HUD a partir deste passo. */
  hudTargets?: Hud;
  scene: SceneDelta;
  pratica?: Pratica;
  aprofundar?: AtlasRef[];
  /** Índice do objetivo do caso alcançado neste passo. */
  objetivo?: number;
}

export interface Option {
  id: string;
  label: string;
  /** Consequência mostrada logo após confirmar. */
  consequence: string;
  /** Valores do HUD se esta opção fosse seguida. */
  hud: Hud;
  /** Cena alternativa desta opção (sobre o estado anterior ao passo). */
  scene?: SceneDelta;
}

export interface DecisionStep extends StepBase {
  kind: 'decisao';
  /** Exercício: revisão (conceito de item anterior) ou transferência (cenário novo). Sem conceitos novos nem efeito no palco. */
  exercicio?: 'revisao' | 'transferencia';
  prompt: string;
  options: Option[];
  recommended: string;
  /** Explicação exibida depois da escolha. */
  explanation: string[];
}

export type Step = StepBase | DecisionStep;

export interface Case {
  id: string;
  locale: Locale;
  title: string;
  summary: string;
  minutes: number;
  formato: Formato;
  /** Id do Modulo. */
  modulo: string;
  /** Itens que precisam vir antes, além da ordem da trilha. */
  prerequisitos?: string[];
  objetivos: string[];
  premises: Premise[];
  metrics: MetricDef[];
  steps: Step[];
}

/** Item ainda não escrito: aparece na trilha como "em breve". */
export type Planejado = Pick<Case, 'id' | 'title' | 'summary' | 'minutes' | 'formato' | 'modulo'> & {
  planejado: true;
  /** Ids de conceitos que o item vai ensinar a fundo. Item escrito que os ensine de passagem declara `aprofunda`. */
  ensina?: string[];
};
export type ItemTrilha = Case | Planejado;
export const isPlanejado = (i: ItemTrilha): i is Planejado => 'planejado' in i;

export const isDecision = (s: Step): s is DecisionStep => s.kind === 'decisao';
