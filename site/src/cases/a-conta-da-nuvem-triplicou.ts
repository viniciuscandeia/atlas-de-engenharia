import type { Case, MetricDef } from './types';
import { metricasCusto } from './licoes-custo';

// Caso que fecha o módulo 15. Roteiro em docs/planejamento/modulos/15-custo.md.
// O Álbum de fotos da família (caso do módulo 4), dois anos depois. Premissas do módulo 4: 10 fotos por família por dia,
// 3 MB a original, versões menores de 330 KB (11%), 105 GB de saída por dia com 5.000 famílias, instância que satura em 500.
// Famílias em linha reta de 5.000 para 6.500 em 24 meses: média 5.750 (1,15 × 5.000).
// - Originais: 4,5 TB × 24 × 1,15 ≈ 124 TB (R$ 12.400); versões menores ≈ 14 TB (R$ 1.400); backup das originais ≈ 124 TB
//   (R$ 12.400). Armazenamento: 262 TB × R$ 0,10 = R$ 26.200 (68% da conta).
// - Saída: 1,3 × 105 GB × 30 ≈ 4,1 TB × R$ 0,40 = R$ 1.640. Com a grade pedindo a tela (300 KB) no lugar da miniatura (30 KB):
//   1,3 × (1 milhão × 300 KB + 75 GB) × 30 ≈ 14,6 TB = R$ 5.850; 3 semanas × (5.850 − 1.640) ÷ 4,3 ≈ R$ 2.900 já gastos.
// - Conta de hoje: 26.200 + 5.850 + App 3.000 (6 grandes) + trabalhador 2.000 (4 grandes) + banco 800 e outros 400 = 38.250;
//   ÷ 6.500 = R$ 5,88. Há 15 meses: ≈ R$ 12.000 ÷ 5.600 ≈ R$ 2,14.
// - Sobe por mês hoje: (5,85 originais + 0,64 versões + 5,85 backup) TB × 100 ≈ R$ 1.230. Depois: 5,85 × 20 + 64 + 5,85 × 5 ≈ R$ 210.
// - Originais na fria aos 90 dias: 3 × 5,85 = 17,6 TB quentes (1.760) + 106,6 TB frios (2.130) + ≈ 530 GB lidos × 0,03 (16)
//   ≈ R$ 3.900. Na profunda: 1.760 + 533 + 53 ≈ R$ 2.350. Backup na profunda: 124 × 5 = R$ 620; na fria, R$ 2.480.
// - App: pico 1,3 × 128 ≈ 166 pedidos/s; 2 médias (R$ 150) ≈ 83 cada. Natal: 5 × 166 ≈ 830 ÷ 300 (60% de 500) = 3, + 1 = 4.
// - Miniaturas: 6.500 × 10 × 30 = 1,95 milhão de fotos × 0,4 s × 2 GB × R$ 0,0001 ≈ R$ 160. Pico 1,3 × 5,8 ≈ 7,5 envios/s.
// - Compromisso: banco 800 + 2 instâncias 300 = 1.100 × 0,7 = R$ 770. Com as 4 do Natal: (800 + 600) × 0,7 = 980; sobram
//   ≈ 2 × 105 = R$ 210 por mês.
// - Conta passo a passo: 38.250 → 34.040 (grade) → 25.540 (originais) → 13.760 (backup) → 11.060 (App) → 9.220 (função)
//   → 8.890 (compromisso); ÷ 6.500 ≈ R$ 1,37.
// Tempos de abertura, chamados e atrasos são estimativas para comparar opções.

const L = metricasCusto;

const M = {
  porFamilia: { id: 'custo-familia', curto: 'Por família', label: 'Custo por família por mês', unit: 'R$', origem: 'calculado', better: 'down', format: 'dec2', icon: 'moedas' },
  sobe: { id: 'sobe-mes', curto: 'Sobe', label: 'Quanto a conta sobe a cada mês', unit: 'R$', origem: 'calculado', better: 'down', format: 'brl', icon: 'relogio' },
  privacidade: { id: 'privacidade', curto: 'Privacidade', label: 'Fotos vistas por quem não é da família', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  perda: { id: 'perda', curto: 'Perda', label: 'Risco de perder fotos', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'bandeira' },
  abrir: { id: 'p99-abrir', curto: 'Abrir', label: 'Tempo para abrir o álbum (p99)', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  demora: { id: 'original-demora', curto: 'Original', label: 'Original antiga demora horas para baixar?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'relogio' },
  miniaturas: { id: 'atraso-miniaturas', curto: 'Miniaturas', label: 'Atraso das miniaturas no domingo à noite', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
} satisfies Record<string, MetricDef>;

export const aContaDaNuvemTriplicou = {
  id: 'a-conta-da-nuvem-triplicou',
  locale: 'pt-br',
  title: 'A conta da nuvem triplicou',
  summary: 'O álbum de fotos, dois anos depois.',
  minutes: 35,
  formato: 'caso',
  modulo: '15-custo',
  objetivos: [
    'Explicar ao dono por que a conta triplicou, com números',
    'Cortar a conta sem perder nenhuma foto e sem a avó perceber',
    'Perceber no dia, e não na fatura, quando o gasto sair do normal',
    'Fazer a conta crescer devagar com o que entra todo mês',
  ],
  premises: [
    { id: 'P1', text: 'O Álbum de fotos da família do módulo 4, dois anos depois: as famílias cresceram em linha reta de 5.000 para 6.500, e cada uma segue enviando 10 fotos por dia (3 MB a original; 330 KB as duas versões menores).' },
    { id: 'P2', text: 'A assinatura custa R$ 9,90 por família por mês. O backup das originais fica em outra conta, com ensaio mensal de restauração.' },
    { id: 'P3', text: 'Preços, os mesmos das lições: guardar R$ 0,10 por GB por mês na classe padrão, R$ 0,02 na fria (mais R$ 0,03 por GB lido) e R$ 0,005 na profunda (horas para voltar); saída para a internet R$ 0,40 por GB.' },
    { id: 'P4', text: 'Cada foto é vista 20 vezes: a miniatura (30 KB) sempre, a versão de tela (300 KB) em 1 de cada 4 vezes. Hoje são ≈ 1,3 milhão de visualizações por dia.' },
  ],
  metrics: [L.custoMes, M.porFamilia, M.sobe, M.privacidade, M.perda, M.abrir, L.perceber, M.demora, M.miniaturas, L.pagoSemUso],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'A conta triplicou',
      body: [
        'O dono do Álbum pede: "Em 15 meses, a conta da nuvem foi de R$ 12 mil para R$ 38 mil por mês, e as famílias não triplicaram. Do jeito que vai, a assinatura de R$ 9,90 não paga a conta. Corta, mas sem perder nenhuma foto e sem a avó perceber."',
        'A fatura deste mês: armazenamento **R$ 26.200**, saída para a internet **R$ 5.850**, 6 instâncias grandes do App **R$ 3.000**, 4 máquinas grandes do trabalhador **R$ 2.000**, banco e outros **R$ 1.200**. Total: **R$ 38.250**, para 6.500 famílias.',
        'No primeiro mês do módulo 4, a conta era de R$ 1.830. O dono compara com 15 meses atrás: R$ 12 mil para 5.600 famílias.',
      ],
      callout: { tone: 'ideia', text: 'As duas promessas do módulo 4 continuam valendo: só a família vê, e nenhuma foto se perde. Cortar não pode quebrar nenhuma.' },
      diff: [
        { op: '+', text: 'Conta: R$ 12 mil → R$ 38.250 em 15 meses' },
        { op: '+', text: 'Famílias: 5.600 → 6.500' },
      ],
      hud: { 'custo-mes': 38250, 'custo-familia': null, 'sobe-mes': null, privacidade: 0, perda: 0, 'p99-abrir': 1300, 'dias-perceber': null, 'original-demora': 0, 'atraso-miniaturas': 0, 'pago-sem-uso': null },
      hudTargets: { 'custo-familia': 9.9, privacidade: 0, perda: 0 },
      scene: {
        add: [
          { id: 'familia', kind: 'cliente', label: 'Família', col: 0, row: 2, meta: '6.500 famílias' },
          { id: 'lb', kind: 'balanceador', label: 'Balanceador', col: 1, row: 1 },
          { id: 'app', kind: 'servico', label: 'App', col: 2, row: 1, meta: '6 grandes' },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 2, row: 0 },
          { id: 'trabalhador', kind: 'servico', label: 'Trabalhador', col: 3, row: 0, meta: '4 grandes' },
          { id: 'armaz', kind: 'armazem', label: 'Armazenamento de objetos', col: 4, row: 1, meta: '138 TB' },
          { id: 'backup', kind: 'armazem', label: 'Backup', col: 4, row: 0, meta: 'outra conta' },
        ],
        addLinks: [
          { id: 'familia-lb', from: 'familia', to: 'lb' },
          { id: 'lb-app', from: 'lb', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'app-trabalhador', from: 'app', to: 'trabalhador', label: 'tarefa' },
          { id: 'trabalhador-armaz', from: 'trabalhador', to: 'armaz', label: 'miniaturas' },
          { id: 'familia-armaz', from: 'familia', to: 'armaz', label: 'fotos · link curto' },
          { id: 'armaz-backup', from: 'armaz', to: 'backup', dashed: true },
        ],
        trace: [
          { link: 'familia-lb', kind: 'req', note: 'abrir álbum' },
          { link: 'lb-app', kind: 'req' },
          { link: 'app-banco', kind: 'req' },
          { link: 'familia-armaz', kind: 'res', reverse: true, note: 'miniaturas' },
        ],
      },
      aprofundar: ['custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Conta de guardanapo?',
      prompt: 'Com 5.000 famílias, o Álbum recebe 4,5 TB de originais por mês. Sem apagar nada, quanto estará guardado em originais depois de 24 meses?',
      body: ['Uma pergunta de um módulo anterior, antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'mes',
          label: '≈ 4,5 TB: o que entra por mês',
          consequence: '4,5 TB é o que entra num mês; o guardado é a soma de todos os meses.',
          hud: {},
        },
        {
          id: 'soma',
          label: '≈ 108 TB: 24 × 4,5',
          consequence: 'Isso: o que entra todo mês se soma ao que já estava. Com as famílias crescendo, são ainda mais: ≈ 124 TB.',
          hud: {},
        },
        {
          id: 'media',
          label: '≈ 54 TB: a média dos 24 meses',
          consequence: 'A média dá o meio do caminho, não o fim: no mês 24, as fotos de todos os meses estão lá.',
          hud: {},
        },
      ],
      recommended: 'soma',
      explanation: ['Conta de guardanapo: volume por mês vezes meses. É a conta que explica a maior linha da fatura.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'conta',
      kind: 'decisao',
      short: 'Conta',
      title: 'Por onde começar?',
      prompt: 'A conta foi de R$ 12 mil para R$ 38.250 em 15 meses, com as famílias de 5.600 para 6.500. O que você mostra ao dono primeiro?',
      body: ['O painel mostra a conta da nuvem por mês, o custo por família, quanto a conta sobe a cada mês, se alguém de fora da família vê uma foto, o risco de perder fotos, o tempo para abrir o álbum, os dias para perceber gasto fora do padrão, se uma original antiga demora horas, o atraso das miniaturas e o pago por máquina que sobra.'],
      conceitos: [
        {
          id: 'custo-acumulado',
          termo: 'Custo acumulado',
          texto: 'Custo que cresce com tudo o que já foi guardado, e não com o que entrou no mês. Mesmo com clientes e uso parados, a conta sobe todo mês, até alguém mudar onde ou por quanto tempo se guarda.',
        },
      ],
      options: [
        {
          id: 'corte',
          label: 'Um corte de 30% em cada peça, por igual, já neste mês',
          consequence: 'Cortar 30% do armazenamento é apagar fotos: a promessa de não perder nenhuma quebra. E cortar 30% das instâncias, sem saber o uso, pode ser pouco ou demais.',
          hud: { 'custo-mes': 26775, perda: 2 },
          scene: { update: [{ id: 'armaz', state: 'falha', meta: '30% apagado' }] },
        },
        {
          id: 'por-familia',
          label: 'A conta por família, separada por peça',
          consequence: 'Há 15 meses: R$ 12.000 ÷ 5.600 ≈ R$ 2,14 por família. Hoje: R$ 38.250 ÷ 6.500 ≈ **R$ 5,88**, contra R$ 9,90 de assinatura. Separada por peça, a conta mostra onde: o armazenamento, R$ 26.200, é 68% dela. E sobe ≈ R$ 1.230 todo mês, mesmo sem família nova.',
          hud: { 'custo-familia': 5.88, 'sobe-mes': 1230 },
        },
        {
          id: 'preco',
          label: 'Subir a assinatura para R$ 14,90',
          consequence: 'Cobre hoje, e o problema volta: a conta sobe ≈ R$ 1.230 por mês, e o custo por família sobe junto, ≈ R$ 0,19 por mês. Em 4 anos chega aos R$ 14,90, e as famílias que saíram com o aumento não voltam.',
          hud: { 'custo-familia': 5.88, 'sobe-mes': 1230 },
          scene: { update: [{ id: 'familia', state: 'sobrecarga', meta: 'assinatura +50%' }] },
        },
      ],
      recommended: 'por-familia',
      explanation: [
        'É o custo por unidade da primeira lição, com a família como unidade de negócio. Ele quase triplicou sem as famílias triplicarem porque cada mês se paga por tudo o que já foi guardado: é o **custo acumulado**. As fotos de dois anos atrás continuam na conta, junto com as de hoje e com a cópia delas no backup.',
        'Com a conta separada por peça, a ordem do trabalho fica clara: o armazenamento primeiro. Mas antes, uma linha que subiu sozinha nas últimas 3 semanas: a saída para a internet.',
      ],
      diff: [
        { op: '+', text: 'Custo por família: R$ 2,14 → R$ 5,88 (assinatura: R$ 9,90)' },
        { op: '+', text: 'Cada peça com o seu custo por mês' },
      ],
      hud: { 'custo-familia': 5.88, 'sobe-mes': 1230 },
      scene: {
        update: [
          { id: 'familia', meta: 'saída: R$ 5.850' },
          { id: 'app', meta: 'R$ 3.000' },
          { id: 'banco', meta: 'R$ 1.200' },
          { id: 'trabalhador', meta: 'R$ 2.000' },
          { id: 'armaz', meta: 'R$ 13.800' },
          { id: 'backup', meta: 'R$ 12.400' },
        ],
      },
      aprofundar: ['custo-e-eficiencia/04-economia-unitaria', 'custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados'],
      objetivo: 0,
    },
    {
      id: 'defeito',
      kind: 'decisao',
      short: 'Defeito',
      title: 'A saída que subiu sozinha',
      prompt: 'A grade baixa a versão de tela no lugar da miniatura há 3 semanas, e a saída foi de R$ 1.640 para R$ 5.850 por mês. O que fazer?',
      body: [
        'A saída para a internet deveria estar perto de **R$ 1.640**: 1,3 × 105 GB por dia ≈ 4,1 TB por mês × R$ 0,40. Está em R$ 5.850 há 3 semanas.',
        'A equipe acha a causa: a versão nova do app pede a versão de tela (300 KB) para a grade, no lugar da miniatura (30 KB). Saem 14,6 TB por mês, e ninguém viu: ≈ **R$ 2.900** já gastos.',
      ],
      options: [
        {
          id: 'cdn',
          label: 'Fotos na CDN com link fixo, que cobra menos por GB',
          consequence: 'A borda cobra menos por GB (14,6 TB × R$ 0,25 ≈ R$ 3.650), mas link fixo é foto aberta para quem tiver o link, sem conferir a família: o erro que o módulo 4 já evitou. E o defeito continua.',
          hud: { 'custo-mes': 36050, 'custo-familia': 5.55, privacidade: 2, 'dias-perceber': 21 },
          scene: { update: [{ id: 'armaz', state: 'falha', meta: 'link fixo' }] },
        },
        {
          id: 'vigiar',
          label: 'Miniatura na grade e saída vigiada por dia',
          consequence: 'A grade volta a baixar 30 KB por foto: a saída cai para ≈ R$ 1.640, e a conta para ≈ R$ 34.040. E um monitor compara a saída de cada dia com o mesmo dia da semana anterior: o próximo defeito assim aparece no dia seguinte, e não 3 semanas depois.',
          hud: { 'custo-mes': 34040, 'custo-familia': 5.24, 'dias-perceber': 1 },
        },
        {
          id: 'aviso',
          label: 'Aviso quando a saída passar de R$ 5 mil',
          consequence: 'O aviso só toca quando a saída do mês passa de R$ 5 mil: com o defeito, ≈ 20 dias depois do começo. E a grade segue baixando a versão de tela: a conta não cai.',
          hud: { 'dias-perceber': 20 },
        },
      ],
      recommended: 'vigiar',
      explanation: [
        'Os dois lados do módulo: o preço de mover dados (a grade baixava 10 vezes mais bytes do que precisava) e a anomalia de custo (3 semanas sem ninguém ver). Corrigir o defeito resolve este; o monitor por dia, com a linha de base do mesmo dia da semana anterior, resolve o próximo.',
        'A transferência de saída cobra cada byte que a grade baixa a mais. E o monitor só diz "saída do Álbum" porque cada peça tem etiqueta de custo: sem ela, a alta se perderia no total da conta.',
      ],
      diff: [
        { op: '~', text: 'Grade: versão de tela → miniatura (saída R$ 5.850 → R$ 1.640)' },
        { op: '+', text: 'Monitor de custo e plantão' },
      ],
      hud: { 'custo-mes': 34040, 'custo-familia': 5.24, 'dias-perceber': 1 },
      scene: {
        update: [{ id: 'familia', meta: 'saída: R$ 1.640' }],
        add: [
          { id: 'monitor', kind: 'servico', label: 'Monitor de custo', col: 1, row: 0, meta: 'dia × semana' },
          { id: 'plantao', kind: 'ator', label: 'Plantão', col: 0, row: 0 },
        ],
        addLinks: [{ id: 'monitor-plantao', from: 'monitor', to: 'plantao', label: 'avisa' }],
        trace: [
          { link: 'familia-armaz', kind: 'res', reverse: true, note: '30 KB' },
          { link: 'monitor-plantao', kind: 'falha', note: 'saída ×3,6' },
        ],
      },
      aprofundar: ['custo-e-eficiencia/13-custo-de-rede-e-transferencia-de-dados', 'custo-e-eficiencia/06-visibilidade-orcamentos-e-anomalias-de-custo'],
      objetivo: 2,
    },
    {
      id: 'antigas',
      kind: 'decisao',
      short: 'Antigas',
      title: 'As originais antigas',
      prompt: 'As originais somam 124 TB na classe padrão (R$ 12.400 por mês), e quase só são baixadas nos primeiros 90 dias. O que fazer com elas?',
      body: [
        'A maior parte do armazenamento são as originais: 124 TB × R$ 0,10 = **R$ 12.400**. Quem baixa uma original? Quase só quem a enviou, ou quem vai imprimir, e quase sempre nos primeiros 90 dias.',
        'As visualizações são outra história: 97% delas são de miniaturas e telas, de fotos de qualquer ano.',
      ],
      conceitos: [
        {
          id: 'curva-de-acesso',
          termo: 'Curva de acesso por idade',
          texto: 'Como as leituras de um tipo de arquivo caem com a idade dele: a original do álbum, quase só nos primeiros 90 dias; a miniatura, a vida toda. A curva de cada tipo diz quando ele esfria, e se esfria.',
          formas: ['curva de acesso', 'curvas de acesso'],
        },
      ],
      options: [
        {
          id: 'profunda',
          label: 'Com mais de 90 dias, para a profunda',
          consequence: 'Sai ≈ R$ 1.550 mais barato que a fria, mas a avó que quer imprimir a foto do batizado espera ≈ 12 horas. A avó percebe.',
          hud: { 'custo-mes': 23990, 'custo-familia': 3.69, 'sobe-mes': 680, 'original-demora': 2 },
          scene: { update: [{ id: 'familia', state: 'sobrecarga', meta: 'avó espera 12 h' }] },
        },
        {
          id: 'fria',
          label: 'Com mais de 90 dias, para a fria',
          consequence: 'Uma regra de ciclo de vida move cada original para a fria quando ela faz 90 dias. Ficam quentes 17,6 TB (R$ 1.760); 106,6 TB frios custam R$ 2.130, e ler as poucas que alguém baixa, ≈ R$ 16. Originais: R$ 12.400 → **≈ R$ 3.900**, e a foto antiga baixa na hora.',
          hud: { 'custo-mes': 25540, 'custo-familia': 3.93, 'sobe-mes': 770 },
        },
        {
          id: 'so-tela',
          label: 'Ficar só com a versão de tela e apagar a original',
          consequence: 'A tela tem 300 KB e foi recodificada: é um dado derivado. A original é a foto de verdade; apagá-la é perder a foto em tamanho real, de todas as famílias. Promessa quebrada.',
          hud: { 'custo-mes': 21640, 'custo-familia': 3.33, perda: 2 },
          scene: { update: [{ id: 'armaz', state: 'falha', meta: 'sem originais' }] },
        },
      ],
      recommended: 'fria',
      explanation: [
        'Cada tipo de arquivo tem a sua **curva de acesso por idade**: a original é baixada nos primeiros 90 dias e quase nunca depois; a miniatura e a tela aparecem toda vez que alguém abre o álbum, de qualquer ano. Por isso só a original esfria. Miniaturas e telas, pequenas e lidas o tempo todo, ficam na padrão.',
        'É o gatilho que o módulo 4 deixou no estacionamento: guardar barato as originais antigas quando o armazenamento passasse de metade do custo. Passou de dois terços.',
        'A mudança tem um custo único: cada um dos ≈ 41 milhões de arquivos paga uma pequena taxa para mudar de classe; a economia do primeiro mês paga isso.',
      ],
      diff: [
        { op: '+', text: 'Regra: original com 90 dias vai para a fria' },
        { op: '~', text: 'Originais: R$ 12.400 → ≈ R$ 3.900' },
      ],
      hud: { 'custo-mes': 25540, 'custo-familia': 3.93, 'sobe-mes': 770 },
      scene: {
        update: [{ id: 'armaz', label: 'Objetos quentes', meta: 'R$ 3.160' }],
        add: [{ id: 'frio', kind: 'armazem', label: 'Originais frias', col: 4, row: 2, meta: '106,6 TB · fria' }],
        addLinks: [{ id: 'armaz-frio', from: 'armaz', to: 'frio', label: '90 dias' }],
        trace: [{ link: 'armaz-frio', kind: 'fila', note: 'fez 90 dias' }],
      },
      aprofundar: ['custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados', 'ciclo-de-vida-dos-dados/08-arquivamento-de-dados'],
      objetivo: 1,
    },
    {
      id: 'backup',
      kind: 'decisao',
      short: 'Backup',
      title: 'A cópia em outra conta',
      prompt: 'O backup das originais (124 TB, R$ 12.400 por mês) só é lido no ensaio mensal e num desastre. O que fazer com ele?',
      body: ['O backup custa o mesmo que as originais custavam: 124 TB × R$ 0,10 = **R$ 12.400**. Ele só é lido no ensaio mensal de restauração e no dia de um desastre.'],
      options: [
        {
          id: 'fria',
          label: 'Passar para a classe fria, de leitura imediata',
          consequence: '124 TB × R$ 0,02 = R$ 2.480: R$ 1.860 a mais por mês que a profunda, para ler na hora uma cópia que só se lê num ensaio ou num desastre.',
          hud: { 'custo-mes': 15620, 'custo-familia': 2.4, 'sobe-mes': 300 },
        },
        {
          id: 'apagar',
          label: 'Apagar: o armazenamento já guarda em vários discos',
          consequence: 'Os vários discos guardam fielmente o que mandaram guardar, inclusive a exclusão errada. Sem a cópia isolada, um defeito que apaga fotos apaga de vez: a lição do módulo 4.',
          hud: { 'custo-mes': 13140, 'custo-familia': 2.02, 'sobe-mes': 180, perda: 2 },
          scene: { remove: ['backup'] },
        },
        {
          id: 'profunda',
          label: 'Passar para a classe profunda',
          consequence: '124 TB × R$ 0,005 = **R$ 620**, contra R$ 12.400. Continua sendo cópia isolada, em outra conta. O ensaio mensal passa a voltar uma amostra de mil fotos; voltar tudo levaria dias, e isso fica escrito.',
          hud: { 'custo-mes': 13760, 'custo-familia': 2.12, 'sobe-mes': 210 },
        },
      ],
      recommended: 'profunda',
      explanation: [
        'O backup é o dado mais frio do álbum: quase nunca é lido. A classe profunda cobra pouco para guardar e caro e devagar para ler, que é o perfil dele. Ele continua backup: uma cópia isolada que volta, testada todo mês com uma amostra.',
        'A permanência mínima da profunda é de 180 dias: as fotos apagadas depois da lixeira de 30 dias pagam o resto desse prazo na cópia. Com poucas fotos apagadas por mês, é pouco, mas entra na conta. E, como nas originais, mudar a classe tem um custo único por arquivo, que a economia do primeiro mês paga.',
      ],
      diff: [{ op: '~', text: 'Backup: padrão → profunda (R$ 12.400 → R$ 620); ensaio com amostra' }],
      hud: { 'custo-mes': 13760, 'custo-familia': 2.12, 'sobe-mes': 210 },
      scene: {
        update: [{ id: 'backup', meta: 'profunda · amostra' }],
        trace: [{ link: 'armaz-backup', kind: 'req', note: 'cópia' }],
      },
      aprofundar: ['ciclo-de-vida-dos-dados/10-estrategia-de-backup', 'ciclo-de-vida-dos-dados/11-restore-testado', 'custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados'],
      objetivo: 1,
    },
    {
      id: 'app',
      kind: 'decisao',
      short: 'App',
      title: 'Seis instâncias grandes a ≈ 2%',
      prompt: 'São 6 instâncias grandes a ≈ 2% de CPU (R$ 3.000), para um pico de 166 pedidos por segundo e um Natal 5 vezes maior. O que fazer?',
      body: [
        'O App roda em 6 instâncias grandes, R$ 3.000 por mês. Foram aumentadas para o Natal do ano passado e esquecidas assim. Hoje, a CPU fica em ≈ 2%.',
        'O pico de hoje: 1,3 × 128 ≈ **166 pedidos por segundo**, para instâncias do tamanho do módulo 4, que saturam em 500 (meta de 60%: 300). No Natal, o movimento chega a 5 vezes o pico de um domingo comum.',
      ],
      options: [
        {
          id: 'uma',
          label: 'Uma instância grande só, que sozinha dá conta do pico',
          consequence: 'Dá conta, e é uma só: se cair ou receber um deploy, o álbum cai junto. O N+1 do módulo 4 vale aqui também.',
          hud: { 'custo-mes': 11260, 'custo-familia': 1.73, 'pago-sem-uso': 0 },
          scene: { update: [{ id: 'app', state: 'falha', meta: 'uma só' }] },
        },
        {
          id: 'escala',
          label: '2 médias, escala automática e Natal agendado',
          consequence: '2 instâncias médias, R$ 150 cada: no pico de domingo, ≈ 83 pedidos por segundo em cada. A regra automática, pela CPU, sobe até 6 se precisar. E de 24/12 a 1/1, o mínimo agendado vai a 4: 830 pedidos por segundo ÷ 300 por instância ≈ 3, mais uma de folga. App: R$ 3.000 → **R$ 300**.',
          hud: { 'custo-mes': 11060, 'custo-familia': 1.7, 'pago-sem-uso': 0 },
        },
        {
          id: 'fixas',
          label: '2 médias fixas, sem regra de escala',
          consequence: 'No domingo comum, sobra. No Natal, 830 pedidos por segundo em 2 instâncias passam da meta de 60%: o álbum leva ≈ 4 s para abrir, bem na hora das fotos da ceia.',
          hud: { 'custo-mes': 11060, 'custo-familia': 1.7, 'p99-abrir': 4000, 'pago-sem-uso': 0 },
          scene: { update: [{ id: 'app', state: 'sobrecarga', meta: 'Natal: 83%' }] },
        },
        {
          id: 'manter',
          label: 'Manter as 6 grandes até depois do Natal',
          consequence: 'R$ 2.700 por mês em instâncias que usam ≈ 2%, até um Natal que precisa de 4 médias por uma semana.',
          hud: { 'pago-sem-uso': 2700 },
        },
      ],
      recommended: 'escala',
      explanation: ['As 6 grandes eram R$ 2.700 por mês de capacidade ociosa. Tamanho certo e escala juntos: o dia comum pede 2 instâncias do tamanho de antes, com folga escrita; o pico raro e marcado, o Natal, vai na escala agendada; o resto, a regra automática pega.'],
      diff: [{ op: '~', text: 'App: 6 grandes → 2 a 6 médias, com escala automática e Natal agendado' }],
      hud: { 'custo-mes': 11060, 'custo-familia': 1.7, 'pago-sem-uso': 0 },
      scene: {
        update: [{ id: 'app', meta: '2 a 6 · automático' }],
        trace: [
          { link: 'familia-lb', kind: 'req' },
          { link: 'lb-app', kind: 'req', note: '83/s cada' },
        ],
      },
      aprofundar: ['custo-e-eficiencia/08-dimensionamento-orientado-a-custo', 'escalabilidade-e-performance/23-elasticidade-e-autoscaling'],
      objetivo: 1,
    },
    {
      id: 'versoes',
      kind: 'decisao',
      short: 'Versões',
      title: 'O trabalhador das miniaturas',
      prompt: 'As 4 máquinas do trabalhador (R$ 2.000) ficam ligadas para um pico de 3 processadores no domingo à noite; na média, usam 0,3. O que fazer?',
      body: ['O trabalhador faz as versões menores de cada foto enviada. Roda em 4 máquinas grandes, ligadas o mês todo para o pico de domingo à noite: 7,5 envios por segundo × 0,4 s = 3 processadores. Na média do mês, 0,3.'],
      options: [
        {
          id: 'app-tambem',
          label: 'Funções para as miniaturas e também para o App inteiro',
          consequence: 'As miniaturas ficam iguais, e a conta fica quase igual. Mas o App, de madrugada, passa minutos sem pedido: quem abre o álbum às 3h espera a função ligar, e o p99 vai de 1.300 para ≈ 2.500 ms. A avó percebe.',
          hud: { 'custo-mes': 9220, 'custo-familia': 1.42, 'p99-abrir': 2500 },
          scene: { update: [{ id: 'app', state: 'sobrecarga', meta: 'p99 2.500 ms' }] },
        },
        {
          id: 'funcao',
          label: 'Uma função por foto, com até 20 ao mesmo tempo',
          consequence: 'Cada foto enviada liga uma função que faz as versões menores: 6.500 × 10 × 30 = 1,95 milhão de fotos por mês × 0,4 s × 2 GB ≈ **R$ 160**, contra R$ 2.000. Com 20 ao mesmo tempo, são 50 fotos por segundo, longe das 7,5 do pico. A partida a frio não pesa: a lista já mostra "preparando".',
          hud: { 'custo-mes': 9220, 'custo-familia': 1.42 },
        },
        {
          id: 'pequena',
          label: 'Uma máquina pequena, ligada o mês todo',
          consequence: 'Uma máquina pequena, que faz 5 fotos por segundo, R$ 75 por mês. No domingo à noite, chegam 7,5 fotos por segundo para uma máquina que faz 5: a fila cresce, e a miniatura fica em "preparando" por até ≈ 1 h.',
          hud: { 'custo-mes': 9135, 'custo-familia': 1.41, 'atraso-miniaturas': 60 },
          scene: { update: [{ id: 'trabalhador', state: 'sobrecarga', meta: '1 pequena' }] },
        },
      ],
      recommended: 'funcao',
      explanation: ['Trabalho que vem em picos e fica quase parado o resto do mês é o caso da função sem servidor: paga-se 0,4 s por foto, e nada no resto do tempo. O App é o contrário: tem alguém esperando na tela a qualquer hora, e a partida a frio pesa.'],
      diff: [
        { op: '-', text: 'Trabalhador em 4 máquinas grandes' },
        { op: '+', text: 'Função de miniaturas, até 20 ao mesmo tempo (≈ R$ 160 por mês)' },
      ],
      hud: { 'custo-mes': 9220, 'custo-familia': 1.42 },
      scene: {
        remove: ['trabalhador'],
        add: [{ id: 'funcao', kind: 'servico', label: 'Função de miniaturas', col: 3, row: 0, meta: 'até 20 juntas' }],
        addLinks: [
          { id: 'app-funcao', from: 'app', to: 'funcao', label: 'tarefa' },
          { id: 'funcao-armaz', from: 'funcao', to: 'armaz', label: 'miniaturas' },
        ],
        trace: [
          { link: 'app-funcao', kind: 'fila', note: 'foto nova' },
          { link: 'funcao-armaz', kind: 'req', note: '0,4 s' },
        ],
      },
      aprofundar: ['custo-e-eficiencia/14-economia-de-modelos-de-execucao-e-servicos-gerenciados', 'infraestrutura-e-runtime/03-modelos-de-computacao-e-criterios-de-escolha'],
      objetivo: 1,
    },
    {
      id: 'piso',
      kind: 'decisao',
      short: 'Piso',
      title: 'O piso que sobra',
      prompt: 'O banco (R$ 800) e as 2 instâncias de base (R$ 300) nunca desligam. Com 30% de desconto por 1 ano de compromisso, o que comprometer?',
      body: ['Depois dos cortes, o que fica ligado sempre é pouco: o banco (R$ 800 dos R$ 1.200 de "banco e outros") e as 2 instâncias de base do App (R$ 300).'],
      options: [
        {
          id: 'natal',
          label: 'O banco e as 4 instâncias do Natal, por 1 ano',
          consequence: '(R$ 800 + 4 × R$ 150) × 0,7 = R$ 980 por mês, para 2 instâncias que só ficam a mais na semana do Natal: ≈ R$ 210 por mês pagos e parados. Conta: ≈ R$ 9.100.',
          hud: { 'custo-mes': 9100, 'custo-familia': 1.4, 'pago-sem-uso': 210 },
        },
        {
          id: 'base',
          label: 'O banco e as 2 instâncias de base',
          consequence: 'R$ 1.100 × 0,7 = **R$ 770** por mês. O que a escala liga além das 2 segue a preço de tabela. Utilização do compromisso: 100%.',
          hud: { 'custo-mes': 8890, 'custo-familia': 1.37, 'pago-sem-uso': 0 },
        },
        {
          id: 'maximo',
          label: 'O banco e as 6 médias',
          consequence: '6 instâncias comprometidas para uma média de ≈ 2,1 ligadas: ≈ 4 médias pagas e paradas, ≈ R$ 420 por mês. Sai mais caro que não comprometer nada.',
          hud: { 'custo-mes': 9310, 'custo-familia': 1.43, 'pago-sem-uso': 420 },
        },
      ],
      recommended: 'base',
      explanation: ['Compromete-se o piso de uso, depois do tamanho certo: o banco e as 2 instâncias que nunca desligam. O resto liga e desliga, e o desconto pago por ele ficaria parado.'],
      diff: [{ op: '~', text: 'Banco e 2 instâncias com 1 ano de compromisso: R$ 1.100 → R$ 770' }],
      hud: { 'custo-mes': 8890, 'custo-familia': 1.37, 'pago-sem-uso': 0 },
      scene: { update: [{ id: 'banco', meta: 'contratado 1 ano' }] },
      aprofundar: ['custo-e-eficiencia/02-modelos-de-cobranca-e-compromisso-de-capacidade'],
      objetivo: 1,
    },
    {
      id: 'saldo',
      kind: 'tradeoff',
      short: 'Saldo',
      title: 'O que ganhamos e o que fica para depois',
      body: [
        'A conta: R$ 38.250 → **≈ R$ 8.890** por mês, de R$ 5,88 para **R$ 1,37** por família. O que entra todo mês passa a somar ≈ R$ 210 na conta, contra ≈ R$ 1.230 antes. Nenhuma foto perdida, e o álbum abre no mesmo tempo.',
        'Pagamos: uma regra de ciclo de vida para vigiar, um ensaio de backup que volta só uma amostra, um monitor de custo com plantão e um compromisso de 1 ano.',
        'No estacionamento, cada um com gatilho: **entregar as fotos pela borda conferindo o acesso lá** (quando mais de 30% das visitas forem de longe, gatilho do módulo 4 que ainda não foi medido); **classe que muda sozinha pelo acesso** (quando chegarem vídeos ao álbum, com uma curva que ninguém conhece); e **mudar de provedor** (só com o custo de sair na conta: ≈ 138 TB × R$ 0,40 ≈ R$ 55 mil, fora o backup, salvo isenção do provedor para quem sai de vez).',
      ],
      callout: { tone: 'cuidado', text: 'O custo acumulado volta a crescer devagar, mas não para. Uma vez por trimestre, a conta por família e as curvas de acesso merecem uma olhada.' },
      diff: [{ op: '+', text: 'Estacionamento: fotos pela borda, classe automática, outro provedor' }],
      hud: {},
      scene: {
        add: [
          {
            id: 'estac',
            kind: 'nota',
            label: 'Estacionamento',
            col: 0,
            row: 1,
            state: 'adiado',
            parts: ['fotos pela borda', 'classe automática', 'outro provedor'],
          },
        ],
      },
      aprofundar: ['custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade', 'custo-e-eficiencia/11-retorno-da-otimizacao-e-priorizacao-de-iniciativas-de-custo'],
      objetivo: 3,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, o mesmo raciocínio',
      prompt: 'Uma escola guarda as provas escaneadas dos alunos (PDF de 2 MB), consultadas no mês da prova e quase nunca depois, e precisa mantê-las por 5 anos. A conta do armazenamento sobe todo mês. O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'profunda',
          label: 'Profunda desde o primeiro dia',
          consequence: 'No mês da prova, quem revisa a nota espera horas pelo PDF.',
          hud: {},
        },
        {
          id: 'fria',
          label: 'Fria depois de 60 dias e apagar com 5 anos',
          consequence: 'Isso: a curva de acesso cai depois do mês da prova, a regra de ciclo de vida acompanha, e o prazo de retenção de 5 anos fecha a conta.',
          hud: {},
        },
        {
          id: 'apagar',
          label: 'Apagar as provas com mais de 1 ano para a conta parar de subir',
          consequence: 'Quebra a obrigação de guardar por 5 anos.',
          hud: {},
        },
      ],
      recommended: 'fria',
      explanation: ['Mesmo raciocínio das originais: a curva de acesso diz quando esfriar, e o prazo de retenção diz quando apagar. O custo acumulado passa a crescer devagar.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Pagar pelo que se usa, e saber no dia',
      body: [
        'A conta foi de R$ 38.250 para ≈ R$ 8.890 por mês (R$ 5,88 → R$ 1,37 por família, contra R$ 9,90 de assinatura). O **custo acumulado** era o motor: as originais antigas foram para a fria, pela **curva de acesso por idade**, e o backup para a profunda.',
        'A grade voltou à miniatura, com um monitor que compara cada dia com o da semana anterior. O App ficou em 2 instâncias com escala, as miniaturas viraram uma função, e só o piso foi comprometido.',
        'Aqui termina a base da trilha; os próximos módulos são avançados.',
      ],
      callout: { tone: 'ideia', text: 'Num sistema que guarda, a pergunta de custo é sempre a mesma: quanto disso alguém ainda lê, e onde ficaria mais barato guardar o resto?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
