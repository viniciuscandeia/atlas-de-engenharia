import type { Case, MetricDef } from './types';

// Lições do módulo 12. Fio condutor: Receitas da Vó Nena, site de receitas.
// Roteiro em docs/planejamento/modulos/12-copiar-para-ler-mais.md.
// Números que se repetem entre as lições (as contas de cada uma partem deles):
// - 10 milhões de páginas por dia; o jantar (18h às 20h) tem 25%: 2.500.000 ÷ 7.200 s ≈ 350 páginas por segundo.
// - A receita vem do cache; cada página faz ainda 2 consultas personalizadas ao banco: 700 consultas por segundo no jantar.
// - Escritas: 60 mil por dia, 15.000 no jantar: 15.000 ÷ 7.200 ≈ 2 por segundo, 1 para cada 350 leituras.
// - App: 6 instâncias atrás de um balanceador; cada uma serve até ≈1.000 páginas por segundo quando tudo vem do cache.
// - Banco: R$ 900 por mês por máquina; 95% de CPU com 700 consultas por segundo (≈7 consultas por ponto de CPU).
// - L1: 2 réplicas × 350 consultas ≈ 50% cada; primário ≈15% (escritas e envio das mudanças); R$ 2.700 por mês.
// - L2: atraso normal ≈50 ms. A importação das 19h põe ≈25 pontos no primário (15% → 40%) e deixa a B 2 min atrás.
//   Limite de 10 s: a A atende até ≈560 consultas (80%); as 140 restantes vão ao primário: ≈ +20 pontos, ≈60%.
//   A importação passa para as 3h, em lotes (é a das 3h da L5).
// - L3: 8% das 15.000 escritas recarregam antes de a réplica alcançar: 1.200 por noite; 1 em 4 reescreve: 300.
//   Janela de 2 s no primário: na véspera de Natal (triplo de comentários) a A fica ≈5 s atrás, abaixo do limite: ≈300 somem.
// - L4: correção às 19h; TTL de 5 min (300 s); no jantar a réplica às vezes está 2 s atrás.
// - L5: "As 20 mais feitas hoje", consulta de 2 s, cópia de 5 min, ≈300 leituras por segundo.
//   Ao vencer: 300 × 2 = 600 consultas iguais; com o banco cheio, 10 s cada: 300 × 10 = 3.000 esperando.
//   Renovar e buscar valem por instância: até 6 consultas iguais (servir o velho e uma busca só por chave). Avalanche: 5.000 receitas, validade de 6 h ± 20% → 2h24 (8.640 s): ≈0,6 por segundo.
//   Mais duas réplicas: 4 réplicas, 600 ÷ 4 = 150 consultas de 2 s em cada; custo 2.700 + 1.800 = R$ 4.500.
// - L6: 13h, 20.000 pedidos por segundo para o bolo de cenoura; o App foi a 25 instâncias; visitante sem conta lê tudo do cache.
//   Cache: 4 máquinas de R$ 400 (R$ 1.600 por mês), 10.000 pedidos por segundo cada. Cópia de 5 s: 25 × 1 ÷ 5 = 5 por segundo.
//   8 chaves: 2.500 por segundo cada, 2 chaves por máquina: 5.000.
// - L7: réplicas A e B no site; a de relatórios o site não lê; ela anda até 2 min atrás. 2 escritas por segundo × 0,05 s = 0,1; 2 × 120 = 240.

const modulo = '12-copiar-para-ler-mais';

// Uma definição por métrica, para o mesmo número ter o mesmo nome em todas as lições e no caso.
export const metricasCopiar = {
  cpu: { id: 'cpu-escritas', curto: 'CPU', label: 'CPU do banco que recebe as escritas', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'nivel' },
  cpuExtra: { id: 'cpu-extra', curto: 'CPU extra', label: 'CPU de cada máquina a mais do banco', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'nivel' },
  custo: { id: 'custo-banco', curto: 'Custo', label: 'Custo do banco', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  discordam: { id: 'discordam', curto: 'Discordam', label: 'Dados diferentes em cada máquina?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'pecas' },
  idade: { id: 'idade-lida', curto: 'Idade', label: 'Idade máxima do dado que o leitor vê', unit: 's', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  voltou: { id: 'voltou', curto: 'Voltou', label: 'Reclamações de receita corrigida que voltou, por noite', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  somem: { id: 'somem', curto: 'Somem', label: 'Escritas que somem para quem escreveu, por noite', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'alvo' },
  repetidos: { id: 'repetidos', curto: 'Repetidos', label: 'Comentários repetidos por noite', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'pecas' },
  noiteRuim: { id: 'noite-ruim', curto: 'Noite ruim', label: 'A própria escrita ainda some numa noite ruim?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  errada: { id: 'receita-errada', curto: 'Errada', label: 'Tempo com a receita errada no ar', unit: 's', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  presa: { id: 'velha-presa', curto: 'Presa', label: 'Cópia velha presa no cache até vencer?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'relogio' },
  perdida: { id: 'correcao-perdida', curto: 'Perdida', label: 'Correção perdida se o cache reiniciar?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'bandeira' },
  iguais: { id: 'consultas-iguais', curto: 'Iguais', label: 'Consultas iguais que chegam ao banco de uma vez', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'pecas' },
  p99Inicial: { id: 'p99-inicial', curto: 'Inicial', label: 'Latência p99 da página inicial', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  naMaquina: { id: 'na-maquina', curto: 'Máquina', label: 'Pedidos por segundo na máquina de cache mais cheia', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'atividade' },
  p99Receita: { id: 'p99-receita', curto: 'Receita', label: 'Latência p99 da página da receita', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  versoes: { id: 'versoes', curto: 'Versões', label: 'Leitores veem versões diferentes até a próxima correção?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'pecas' },
  custoCache: { id: 'custo-cache', curto: 'Cache', label: 'Custo do cache', unit: 'R$/mês', origem: 'calculado', better: 'down', format: 'brl', icon: 'moedas' },
  semGravar: { id: 'sem-gravar', curto: 'Sem gravar', label: 'Tempo sem aceitar escritas', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  perdidas: { id: 'perdidas', curto: 'Perdidas', label: 'Escritas que o novo banco não tem', unit: '', origem: 'calculado', better: 'down', format: 'dec1', icon: 'alvo' },
  doisLugares: { id: 'dois-lugares', curto: 'Dois', label: 'Dois bancos aceitando escrita ao mesmo tempo?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
} satisfies Record<string, MetricDef>;

const M = metricasCopiar;

const premissaNena = { id: 'P1', text: 'Receitas da Vó Nena é um site de receitas com 10 milhões de páginas por dia. O jantar, das 18h às 20h, concentra 25% delas: 2.500.000 ÷ 7.200 s ≈ 350 páginas por segundo.' };
const premissaApp = { id: 'P2', text: 'A receita em si já vem do cache. Cada página faz ainda 2 consultas ao banco (favoritos, comentários, busca por ingrediente): 700 por segundo no jantar. O App roda em 6 instâncias atrás de um balanceador.' };
const premissaEscritas = { id: 'P3', text: 'Comentários, avaliações e favoritos somam 60 mil escritas por dia, 15.000 no jantar: ≈2 por segundo, 1 para cada 350 leituras.' };

export const replicaDeLeitura = {
  id: 'replica-de-leitura',
  locale: 'pt-br',
  title: 'Réplica de leitura',
  summary: 'Cópias do banco só para ler.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Aliviar um banco que passa o jantar respondendo perguntas',
    'Decidir, no código, para onde vai cada consulta',
    'Saber até onde a solução ajuda, e onde para de ajudar',
  ],
  premises: [premissaNena, premissaApp, { ...premissaEscritas, text: premissaEscritas.text + ' O banco custa R$ 900 por mês.' }],
  metrics: [M.cpu, M.cpuExtra, M.custo, M.discordam],
  steps: [
    {
      id: 'jantar',
      kind: 'problema',
      short: 'Jantar',
      title: 'O banco cheio todo jantar',
      body: [
        'Todo dia, perto das 19h, o banco passa de **95% de CPU**. As páginas demoram, e a busca por ingrediente às vezes nem volta.',
        'As contas: 2.500.000 páginas ÷ 7.200 s ≈ **350 por segundo**, cada uma com 2 consultas: **700 consultas por segundo**. Escritas, só ≈**2 por segundo**. O banco passa a noite respondendo perguntas, não gravando.',
      ],
      diff: [
        { op: '+', text: '700 consultas por segundo no jantar' },
        { op: '+', text: '2 escritas por segundo' },
      ],
      hud: { 'cpu-escritas': 95, 'cpu-extra': null, 'custo-banco': 900, discordam: 0 },
      hudTargets: { 'cpu-escritas': 50 },
      scene: {
        add: [
          { id: 'leitores', kind: 'pessoas', label: 'Leitores', col: 0, row: 1, meta: '350 páginas/s' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1, meta: '6 instâncias' },
          { id: 'cache', kind: 'cache', label: 'Cache', col: 1, row: 0, meta: 'receitas' },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 3, row: 1, state: 'sobrecarga', meta: '95% de CPU' },
        ],
        addLinks: [
          { id: 'leitores-app', from: 'leitores', to: 'app' },
          { id: 'app-cache', from: 'app', to: 'cache' },
          { id: 'app-banco', from: 'app', to: 'banco', label: 'tudo' },
        ],
        trace: [
          { link: 'leitores-app', kind: 'req', note: 'abrir receita' },
          { link: 'app-cache', kind: 'hit', note: 'receita' },
          { link: 'app-banco', kind: 'req', note: '2 consultas' },
          { link: 'app-banco', kind: 'res', reverse: true, note: 'lento' },
        ],
      },
      aprofundar: ['banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Consulta lenta?',
      prompt: 'A busca por ingrediente leva 2 s no jantar. Antes de comprar máquina, o que olhar?',
      body: ['Uma pergunta de um módulo anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'maquina',
          label: 'A CPU do banco, para escolher o tamanho da máquina nova',
          consequence: 'A CPU diz que o banco está cheio, não por quê. Uma consulta sem índice enche qualquer máquina.',
          hud: {},
        },
        {
          id: 'plano',
          label: 'O plano da consulta, para ver se falta um índice',
          consequence: 'Isso: se falta índice, a busca lê a tabela inteira, e nenhuma máquina nova resolve de vez.',
          hud: {},
        },
        {
          id: 'cache',
          label: 'Pôr a busca no cache e seguir',
          consequence: 'A busca segue lendo a tabela inteira a cada falta; o cache esconde o problema.',
          hud: {},
        },
      ],
      recommended: 'plano',
      explanation: ['Cópia nova não deve esconder índice que falta. Aqui o plano está bom: a busca usa um índice composto. O banco está cheio porque recebe muita pergunta, não porque lê mal.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'copias',
      kind: 'decisao',
      short: 'Aliviar',
      title: 'Como aliviar o banco?',
      prompt: 'O banco passa de 95% de CPU todo jantar, e 350 de cada 351 operações são leitura. O que fazer?',
      body: ['O painel mostra a CPU do banco que recebe as escritas, a CPU de cada máquina a mais, o custo do banco e se as máquinas guardam dados diferentes.'],
      conceitos: [
        {
          id: 'banco-primario',
          termo: 'Primário',
          texto: 'A única cópia do banco que aceita escrita. Ele grava cada mudança e a manda às outras cópias.',
          formas: ['banco primário'],
        },
        {
          id: 'replica-de-leitura',
          termo: 'Réplica de leitura',
          texto: 'Uma cópia do banco que recebe as mudanças do primário e só responde leitura. Várias réplicas dividem as consultas entre si.',
          formas: ['réplicas de leitura', 'réplica', 'réplicas'],
        },
      ],
      options: [
        {
          id: 'maior',
          label: 'Trocar por uma máquina 4 vezes maior',
          consequence: 'A CPU cai para ≈25%, mas o custo vai a ≈R$ 4.000 por mês: o preço da máquina cresce mais rápido que o tamanho. E quando o site dobrar de novo, não há máquina 8 vezes maior para comprar.',
          hud: { 'cpu-escritas': 25, 'custo-banco': 4000 },
          scene: { update: [{ id: 'banco', state: 'ok', meta: '4× maior · 25%' }] },
        },
        {
          id: 'replicas',
          label: 'Duas cópias do banco que só respondem leitura',
          consequence: 'Cada cópia fica com metade das consultas: 700 ÷ 2 = 350 por segundo, ≈50% de CPU. O banco original segura as 2 escritas por segundo e cai para ≈15%. O custo vai de R$ 900 para R$ 2.700 por mês.',
          hud: { 'cpu-escritas': 15, 'cpu-extra': 50, 'custo-banco': 2700, discordam: 0 },
        },
        {
          id: 'tres',
          label: 'Três máquinas, e cada uma recebe leitura e escrita',
          consequence: 'A carga se divide (≈35% em cada), mas um comentário gravado numa não existe nas outras duas. Dona Cida comenta, recarrega e cai em outra máquina: os comentários ficam diferentes em cada uma, para sempre.',
          hud: { 'cpu-escritas': 35, 'cpu-extra': 35, 'custo-banco': 2700, discordam: 2 },
          scene: { update: [{ id: 'banco', state: 'falha', meta: '3 versões' }] },
        },
        {
          id: 'cache',
          label: 'Pôr também favoritos e busca no cache, por 1 hora',
          consequence: 'Cada pessoa tem os seus favoritos e busca a sua combinação: o cache acerta ≈5% dessas consultas, e a CPU só cai para ≈92%. E o favorito novo some da tela por até 1 hora.',
          hud: { 'cpu-escritas': 92 },
        },
      ],
      recommended: 'replicas',
      explanation: [
        'O banco que aceita escrita passa a se chamar **primário**, e as cópias que só respondem leitura são **réplicas de leitura**. Como quase tudo é leitura, duas réplicas tiram 700 consultas por segundo do primário, que fica só com as escritas.',
        'A máquina maior também funciona, por um tempo e caro. Três máquinas que aceitam escrita precisam combinar quem grava o quê: sem isso, cada uma conta uma história.',
      ],
      diff: [
        { op: '+', text: 'Réplicas A e B: 350 consultas/s cada' },
        { op: '~', text: 'Banco → primário: só escritas' },
      ],
      hud: { 'cpu-escritas': 15, 'cpu-extra': 50, 'custo-banco': 2700, discordam: 0 },
      scene: {
        removeLinks: ['app-banco'],
        update: [{ id: 'banco', label: 'Primário', state: 'ok', meta: '15% de CPU' }],
        add: [
          { id: 'replica-a', kind: 'banco', label: 'Réplica A', col: 3, row: 0, meta: '50% de CPU' },
          { id: 'replica-b', kind: 'banco', label: 'Réplica B', col: 3, row: 2, meta: '50% de CPU' },
        ],
        addLinks: [
          { id: 'app-primario', from: 'app', to: 'banco', label: 'escritas' },
          { id: 'app-replica-a', from: 'app', to: 'replica-a', label: 'leitura' },
          { id: 'app-replica-b', from: 'app', to: 'replica-b', label: 'leitura' },
        ],
        trace: [
          { link: 'leitores-app', kind: 'req', note: 'abrir receita' },
          { link: 'app-replica-a', kind: 'req', note: '2 consultas' },
          { link: 'app-replica-a', kind: 'res', reverse: true },
        ],
      },
      aprofundar: ['banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 0,
    },
    {
      id: 'mudancas',
      kind: 'solucao',
      short: 'Replicar',
      title: 'Como as cópias ficam em dia',
      body: [
        'O primário grava cada escrita e a manda, em ordem, às réplicas, que a aplicam do mesmo jeito. Manter cópias do mesmo dado em mais de uma máquina assim tem nome: **replicação**.',
        'Repare no que isso quer dizer: **toda escrita chega a toda cópia**. As 2 escritas por segundo viram 2 no primário e 2 em cada réplica. Réplica divide a leitura; a escrita, ela só repete.',
      ],
      conceitos: [
        {
          id: 'replicacao',
          termo: 'Replicação',
          texto: 'Manter cópias do mesmo dado em mais de uma máquina: o primário manda cada mudança às réplicas, que a aplicam na mesma ordem.',
          formas: ['replicar', 'replicado', 'replicada', 'replicadas'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Réplica escala leitura, não escrita. Se as escritas é que lotam o primário, mais réplicas só repetem o trabalho em mais lugares.' },
      diff: [{ op: '+', text: 'Primário manda cada mudança às réplicas' }],
      hud: {},
      scene: {
        addLinks: [
          { id: 'primario-a', from: 'banco', to: 'replica-a', dashed: true },
          { id: 'primario-b', from: 'banco', to: 'replica-b', dashed: true },
        ],
        trace: [
          { link: 'app-primario', kind: 'req', note: 'novo comentário' },
          { link: 'primario-a', kind: 'req', note: 'mudança' },
          { link: 'primario-b', kind: 'req', note: 'mudança' },
        ],
      },
      aprofundar: ['banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 2,
    },
    {
      id: 'conexoes',
      kind: 'solucao',
      short: 'Conexões',
      title: 'Quem escolhe para onde vai a consulta',
      body: [
        'O App abre duas conexões: uma com o primário, para escrever, e uma com as réplicas, para ler. Cada trecho do código diz qual usa.',
        'Não vale adivinhar pelo texto da consulta ("começa com SELECT, vai para a réplica"). Algumas leituras não podem cair em qualquer réplica: a que vem logo depois de uma escrita e precisa achá-la, e a que decide se uma escrita pode acontecer. As próximas lições mostram por quê.',
      ],
      conceitos: [
        {
          id: 'separar-leitura-e-escrita-no-app',
          termo: 'Conexão de leitura e conexão de escrita',
          texto: 'O App mantém uma conexão com o primário e outra com as réplicas, e o código escolhe qual usar em cada consulta. A escolha é de quem escreve o código, não do texto da consulta.',
          formas: ['conexão de leitura', 'conexão de escrita', 'conexões de leitura'],
        },
      ],
      diff: [{ op: '+', text: 'App: uma conexão para ler, uma para escrever' }],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: 'ler · escrever' }],
        trace: [
          { link: 'app-replica-b', kind: 'req', note: 'ler favoritos' },
          { link: 'app-primario', kind: 'req', note: 'favoritar' },
        ],
      },
      pratica: {
        text: 'Onde isso aparece na prática:',
        techs: ['réplicas de leitura do PostgreSQL ou do MySQL', 'duas fontes de dados configuradas no App', 'proxy de banco que reparte as leituras'],
      },
      aprofundar: ['banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 1,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'No dia da divulgação, 50 mil alunos olham as notas no portal de uma universidade, e 200 professores ainda lançam notas. O banco não aguenta. O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'maior',
          label: 'Uma máquina bem maior, só para o dia da divulgação',
          consequence: 'Aguenta, se der tempo de trocar e voltar, e paga caro por um dia.',
          hud: {},
        },
        {
          id: 'replicas',
          label: 'Réplicas para a consulta e o primário para lançar',
          consequence: 'Isso: os alunos só leem, e as réplicas dividem a leitura. Os 200 professores escrevem no primário.',
          hud: {},
        },
        {
          id: 'professor',
          label: 'Cada professor lança numa cópia diferente',
          consequence: 'As notas ficam espalhadas: a cópia que o aluno lê pode não ter a nota que o professor lançou em outra.',
          hud: {},
        },
      ],
      recommended: 'replicas',
      explanation: ['Muita leitura e pouca escrita: réplicas para quem consulta, primário para quem lança. É a mesma divisão do site de receitas.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Cópias para ler, uma para escrever',
      body: [
        'O banco cheio quase só respondia leitura. Duas **réplicas de leitura** dividem as 700 consultas por segundo (≈50% cada), e o **primário** fica com as escritas (≈15%), por R$ 2.700 por mês. A **replicação** manda cada mudança a todas as cópias, por isso réplica escala leitura, e não escrita. No App, a **conexão de leitura e a conexão de escrita** são escolhidas no código.',
        'Na próxima lição, a réplica B fica 2 minutos atrás do primário, e a receita corrigida volta ao erro.',
      ],
      callout: { tone: 'ideia', text: 'Antes de copiar o banco, conte: quantas operações são leitura? Se quase todas, réplica é o primeiro passo.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Cena das lições 2 e 3: o App lê nas réplicas A e B e escreve no primário.
const cenaReplicas = (quem: { id: string; kind: 'pessoas' | 'ator'; label: string; meta?: string }) => ({
  add: [
    { ...quem, col: 0, row: 1 },
    { id: 'app', kind: 'servico' as const, label: 'App', col: 1, row: 1, meta: '6 instâncias' },
    { id: 'primario', kind: 'banco' as const, label: 'Primário', col: 3, row: 1 },
    { id: 'replica-a', kind: 'banco' as const, label: 'Réplica A', col: 3, row: 0 },
    { id: 'replica-b', kind: 'banco' as const, label: 'Réplica B', col: 3, row: 2 },
  ],
  addLinks: [
    { id: 'quem-app', from: quem.id, to: 'app' },
    { id: 'app-primario', from: 'app', to: 'primario', label: 'escritas' },
    { id: 'app-replica-a', from: 'app', to: 'replica-a', label: 'leitura' },
    { id: 'app-replica-b', from: 'app', to: 'replica-b', label: 'leitura' },
    { id: 'primario-a', from: 'primario', to: 'replica-a', dashed: true },
    { id: 'primario-b', from: 'primario', to: 'replica-b', dashed: true },
  ],
});

export const consistenciaEventual = {
  id: 'consistencia-eventual',
  locale: 'pt-br',
  title: 'Consistência eventual',
  summary: 'A cópia chega atrasada.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Medir quanto uma réplica está atrás do primário',
    'Decidir o que fazer com uma réplica atrasada demais',
    'Reconhecer a leitura que não pode vir de uma cópia atrasada',
  ],
  premises: [
    premissaNena,
    { id: 'P2', text: 'O App lê nas réplicas A e B (≈50% de CPU cada) e escreve no primário (≈15%). Uma réplica atende bem até ≈560 consultas por segundo, 80% de CPU. Se uma sair, a outra não segura tudo sozinha: iria a ≈100%.' },
    { id: 'P3', text: 'Numa terça, alguém agendou a importação de 50 mil receitas novas para as 19h, no meio do jantar.' },
  ],
  metrics: [M.idade, M.voltou, M.cpu, M.cpuExtra],
  steps: [
    {
      id: 'corrigida',
      kind: 'problema',
      short: '19h',
      title: 'A receita corrigida voltou ao erro',
      body: [
        'Às 19h02, a equipe corrige a receita do dia: o pão pedia 2 xícaras de fermento, e o certo são 2 colheres. Quem recarrega vê a versão certa; um minuto depois, vê o erro de novo. Às 19h04, a versão certa volta.',
        'O primário tem a correção. A réplica B, não: a importação das 19h despeja milhares de escritas, e a B, que aplica as mudanças em ordem e também roda a busca por ingrediente mais pesada, que disputa com essa aplicação, está **2 minutos atrás**. Quem cai na B lê a receita de 2 minutos antes.',
      ],
      conceitos: [
        {
          id: 'atraso-da-replica',
          termo: 'Atraso da réplica',
          texto: 'Quanto tempo uma mudança feita no primário leva para aparecer na réplica. Normalmente, uns 50 ms; sob uma carga grande de escrita, não tem limite.',
          formas: ['atraso das réplicas'],
        },
      ],
      diff: [
        { op: '+', text: 'Importação de 50 mil receitas às 19h' },
        { op: '~', text: 'Réplica B: 2 min atrás' },
      ],
      hud: { 'idade-lida': 120, voltou: 40, 'cpu-escritas': 40, 'cpu-extra': 50 },
      hudTargets: { 'idade-lida': 10, voltou: 0 },
      scene: {
        ...cenaReplicas({ id: 'leitores', kind: 'pessoas', label: 'Leitores', meta: '19h, jantar' }),
        update: [],
        trace: [
          { link: 'app-primario', kind: 'req', note: 'correção' },
          { link: 'primario-b', kind: 'fila', note: '2 min na fila' },
          { link: 'app-replica-b', kind: 'res', reverse: true, note: 'receita velha' },
        ],
      },
      aprofundar: ['banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'As escritas dobraram, de 2 para 4 por segundo, e o primário chegou a 30%. Alguém propõe mais duas réplicas para dividir as escritas. Ajuda?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'sim',
          label: 'Sim: cada réplica fica com uma parte das escritas',
          consequence: 'Réplica não aceita escrita: só o primário grava, e depois manda a mudança a todas.',
          hud: {},
        },
        {
          id: 'nao',
          label: 'Não: toda escrita chega a todas as cópias',
          consequence: 'Isso: mais réplicas dividem a leitura e repetem cada escrita em mais lugares.',
          hud: {},
        },
        {
          id: 'uma',
          label: 'Só se o primário mandar cada escrita a uma réplica só',
          consequence: 'Então cada réplica teria só parte dos dados, e a leitura acharia buracos.',
          hud: {},
        },
      ],
      recommended: 'nao',
      explanation: ['Réplica escala leitura, não escrita. E toda escrita que chega ao primário ainda precisa viajar até as réplicas, o que leva algum tempo.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'eventual',
      kind: 'solucao',
      short: 'Eventual',
      title: 'Iguais um dia, mas quando?',
      body: [
        'Numa noite comum, as réplicas ficam uns 50 ms atrás, e ninguém percebe. Se as escritas param, as três cópias acabam iguais. É a única promessa que a replicação comum faz.',
        'Ela não diz **quando**. Com a importação despejando escritas, o atraso da réplica B cresce sem teto: 2 minutos hoje, 10 numa importação maior. "Um dia fica igual" e "fica igual logo" são promessas diferentes.',
      ],
      conceitos: [
        {
          id: 'consistencia-eventual',
          termo: 'Consistência eventual',
          texto: 'Se as escritas param, todas as cópias acabam iguais. A promessa não diz em quanto tempo: até lá, cada cópia pode responder uma versão diferente.',
        },
      ],
      callout: { tone: 'cuidado', text: 'O atraso se mede em tempo, não em número de escritas: é ele que diz quão velho é o dado que o leitor vê.' },
      diff: [{ op: '+', text: 'Atraso normal ≈50 ms; sob carga, sem teto' }],
      hud: {},
      scene: {
        update: [
          { id: 'replica-a', meta: '50 ms atrás' },
          { id: 'replica-b', state: 'adiado', meta: '2 min atrás' },
        ],
        trace: [
          { link: 'primario-a', kind: 'req', note: '50 ms' },
          { link: 'primario-b', kind: 'fila', note: '2 min' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica', 'sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia'],
      objetivo: 0,
    },
    {
      id: 'atrasada',
      kind: 'decisao',
      short: 'Atrasada',
      title: 'O que fazer com a réplica B?',
      prompt: 'A importação das 19h deixou a réplica B 2 minutos atrás do primário. O que fazer com ela?',
      body: ['O painel mostra a idade máxima do dado que o leitor vê, as reclamações de receita corrigida que voltou, a CPU do primário e a CPU de cada réplica.'],
      conceitos: [
        {
          id: 'limite-de-atraso',
          termo: 'Limite de atraso',
          texto: 'O atraso máximo aceito de uma réplica. Quem passa dele deixa de receber leitura até alcançar o primário.',
        },
      ],
      options: [
        {
          id: 'deixar',
          label: 'Deixar como está: a cópia alcança sozinha',
          consequence: 'Ela alcança quando a importação acabar, às 20h10. Até lá, metade das leituras vê dado de 2 minutos atrás: ≈40 reclamações de "a receita corrigida voltou" no jantar.',
          hud: { 'idade-lida': 120, voltou: 40, 'cpu-escritas': 40, 'cpu-extra': 50 },
          scene: { update: [{ id: 'replica-b', meta: 'alcança às 20h10' }] },
        },
        {
          id: 'tirar',
          label: 'Tirá-la da leitura até ficar menos de 10 s atrás',
          consequence: 'A leitura vai para a A, até ≈560 consultas por segundo (80%), e as ≈140 que sobram vão ao primário: ≈20 pontos a mais sobre os 40% da importação, ≈60%. Ninguém lê dado com mais de 10 s.',
          hud: { 'idade-lida': 10, voltou: 2, 'cpu-escritas': 60, 'cpu-extra': 80 },
        },
        {
          id: 'reiniciar',
          label: 'Reiniciar a réplica atrasada',
          consequence: 'Reiniciar interrompe a aplicação das mudanças: a B fica 5 minutos fora (a A e o primário seguram as leituras) e volta 7 minutos atrás, ainda recebendo leitura.',
          hud: { 'idade-lida': 420, voltou: 60, 'cpu-escritas': 60, 'cpu-extra': 80 },
          scene: { update: [{ id: 'replica-b', state: 'falha', meta: 'reiniciando' }] },
        },
        {
          id: 'primario',
          label: 'Mandar toda leitura ao primário se houver qualquer atraso',
          consequence: 'Sempre há atraso, nem que de 50 ms: a regra vale a noite toda. O primário recebe as 700 consultas e as escritas da importação e passa de 100%; as réplicas ficam paradas.',
          hud: { 'idade-lida': 0, voltou: 0, 'cpu-escritas': 100, 'cpu-extra': 0 },
          scene: { update: [{ id: 'primario', state: 'falha', meta: '100% de CPU' }] },
        },
      ],
      recommended: 'tirar',
      explanation: [
        'Um **limite de atraso** de 10 s tira a B da leitura enquanto ela está atrás e a devolve quando alcança. A leitura que ela recebia vai para a A e, se faltar, para o primário, que paga a conta durante a importação.',
        'A causa é outra: importação grande no meio do jantar. Ela passa para as 3h da manhã, em lotes pequenos (como o preencher em lotes do módulo 6), e o atraso da réplica volta aos 50 ms.',
      ],
      diff: [
        { op: '+', text: 'Limite de atraso: 10 s' },
        { op: '~', text: 'Importação: 3h, em lotes' },
      ],
      hud: { 'idade-lida': 10, voltou: 2, 'cpu-escritas': 60, 'cpu-extra': 80 },
      scene: {
        removeLinks: ['app-replica-b'],
        update: [
          { id: 'replica-b', meta: 'sem leitura' },
          { id: 'replica-a', meta: '80% de CPU' },
          { id: 'primario', meta: '60% de CPU' },
        ],
        trace: [
          { link: 'app-replica-a', kind: 'req', note: 'até 560/s' },
          { link: 'app-primario', kind: 'req', note: 'as outras 140' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica'],
      objetivo: 1,
    },
    {
      id: 'decide',
      kind: 'solucao',
      short: 'Decide',
      title: 'A leitura que não pode atrasar',
      body: [
        'O assinante pode baixar 5 receitas em PDF por mês. Antes de liberar, o App conta os downloads do mês. Se a contagem vem de uma réplica 2 s atrás, a pessoa baixa o 5º e, 1 s depois, tenta o 6º: a réplica ainda diz "4" e libera.',
        'Essa leitura não é para mostrar: ela decide se uma escrita acontece. Vai sempre ao primário, mesmo com a réplica em dia, porque o atraso pode crescer a qualquer momento. E contar e registrar vão juntos, numa escrita condicional (módulo 3): dois cliques ao mesmo tempo não passam os dois.',
      ],
      conceitos: [
        {
          id: 'leitura-que-decide',
          termo: 'Leitura que decide uma escrita',
          texto: 'Uma leitura cujo resultado libera ou bloqueia uma escrita: limite de downloads, saldo, estoque. Vai ao primário, nunca a uma réplica.',
          formas: ['leitura que decide', 'leituras que decidem'],
        },
      ],
      diff: [{ op: '+', text: 'Contagem de downloads: no primário' }],
      hud: {},
      scene: {
        trace: [
          { link: 'quem-app', kind: 'req', note: 'baixar PDF' },
          { link: 'app-primario', kind: 'req', note: 'quantos no mês?' },
          { link: 'app-primario', kind: 'res', reverse: true, note: '5: bloqueia' },
        ],
      },
      pratica: {
        text: 'Onde o atraso aparece na prática:',
        techs: ['atraso de replicação no painel do banco', 'limite de atraso no proxy de banco', 'consulta de limite feita na conexão de escrita'],
      },
      aprofundar: ['banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Numa rede de lojas, o relatório mensal do financeiro e a tela de "limite disponível" do cartão da loja leem a mesma réplica, que está 30 minutos atrás. Qual delas precisa mudar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'relatorio',
          label: 'O relatório, que soma o mês inteiro',
          consequence: 'Meia hora de atraso num relatório do mês não muda decisão nenhuma.',
          hud: {},
        },
        {
          id: 'limite',
          label: 'A tela de limite disponível do cartão',
          consequence: 'Isso: o limite libera ou bloqueia a próxima compra. Lido 30 minutos atrás, deixa passar o que não devia.',
          hud: {},
        },
        {
          id: 'ambos',
          label: 'As duas, para os números baterem entre as telas',
          consequence: 'O relatório pode, e é justamente a leitura pesada que convém tirar do primário.',
          hud: {},
        },
      ],
      recommended: 'limite',
      explanation: ['O atraso aceitável depende do que a leitura faz. O relatório só mostra; o limite decide uma escrita e vai ao primário.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Atrasada, mas com limite',
      body: [
        'O **atraso da réplica** é normalmente de 50 ms e não tem teto sob carga. A replicação comum dá **consistência eventual**: as cópias acabam iguais, sem dizer quando. Um **limite de atraso** de 10 s tira da leitura a réplica que ficou para trás, e a **leitura que decide uma escrita** vai sempre ao primário.',
        'Na próxima lição, o atraso é de 300 ms, e mesmo assim Dona Cida não vê o próprio comentário.',
      ],
      callout: { tone: 'ideia', text: 'Para cada leitura, pergunte: o que acontece se este dado tiver 10 segundos? E 2 minutos?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const lerOQueAcabouDeEscrever = {
  id: 'ler-o-que-acabou-de-escrever',
  locale: 'pt-br',
  title: 'Ler o que acabou de escrever',
  summary: 'Quem salvou vê o que salvou, mesmo com cópias atrasadas.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Explicar por que quem escreve às vezes não vê o que escreveu',
    'Escolher como garantir isso, e quanto custa',
    'Impedir que um dado já visto desapareça ao recarregar',
  ],
  premises: [
    premissaEscritas,
    { id: 'P2', text: 'O App lê nas réplicas A e B e escreve no primário (≈15% de CPU). Réplica com mais de 10 s de atraso deixa de receber leitura até alcançar.' },
    { id: 'P3', text: 'No jantar, o atraso das réplicas varia de 50 a 300 ms. A página recarrega ≈100 ms depois de enviar um comentário.' },
  ],
  metrics: [M.somem, M.repetidos, M.cpu, M.noiteRuim],
  steps: [
    {
      id: 'sumiu',
      kind: 'problema',
      short: 'Sumiu',
      title: 'O comentário que sumiu',
      body: [
        'Dona Cida comenta no bolo de fubá: "troquei o açúcar por mel e ficou ótimo". A página recarrega e o comentário não está lá. Ela escreve de novo. Agora aparecem dois.',
        'O comentário foi gravado no primário. A página, 100 ms depois, leu uma réplica que ainda não tinha recebido a mudança. As contas: das 15.000 escritas do jantar, 8% recarregam antes de a réplica alcançar, **1.200 por noite**; 1 em 4 pessoas escreve de novo: **300 comentários repetidos**.',
      ],
      diff: [
        { op: '+', text: '1.200 escritas somem para quem escreveu' },
        { op: '+', text: '300 comentários repetidos por noite' },
      ],
      hud: { somem: 1200, repetidos: 300, 'cpu-escritas': 15, 'noite-ruim': 2 },
      hudTargets: { somem: 0, repetidos: 0 },
      scene: {
        ...cenaReplicas({ id: 'cida', kind: 'ator', label: 'Dona Cida', meta: 'comentou' }),
        trace: [
          { link: 'quem-app', kind: 'req', note: 'comentar' },
          { link: 'app-primario', kind: 'req', note: 'gravado' },
          { link: 'quem-app', kind: 'req', note: 'recarrega' },
          { link: 'app-replica-a', kind: 'res', reverse: true, note: 'sem o comentário' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/08-garantias-de-sessao'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'Antes de liberar mais um PDF, o App conta os downloads do mês do assinante. Onde ler essa contagem?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'replica',
          label: 'Na réplica mais perto, que costuma estar em dia',
          consequence: 'Quase sempre basta, e o "quase" é o problema: com a réplica 2 s atrás, o 6º pedido logo depois do 5º ainda lê "4" e passa.',
          hud: {},
        },
        {
          id: 'primario',
          label: 'No primário, porque ela decide o download',
          consequence: 'Isso: é uma leitura que decide uma escrita, e vai ao primário.',
          hud: {},
        },
        {
          id: 'cache',
          label: 'No cache, renovado a cada minuto',
          consequence: 'Um minuto de atraso deixa passar ainda mais downloads.',
          hud: {},
        },
      ],
      recommended: 'primario',
      explanation: ['A contagem decide se o download acontece, então vai ao primário. O comentário de Dona Cida não decide nada, mas tem outro problema: quem acabou de escrever espera ver o que escreveu.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'garantir',
      kind: 'decisao',
      short: 'Garantir',
      title: 'Como Dona Cida vê o que escreveu?',
      prompt: 'Como fazer quem acabou de comentar ver o próprio comentário?',
      body: ['O painel mostra as escritas que somem para quem escreveu, os comentários repetidos, a CPU do primário e se a própria escrita ainda pode sumir numa noite ruim, como a véspera de Natal, com o triplo de comentários.'],
      conceitos: [
        {
          id: 'ler-o-que-escreveu',
          termo: 'Ler o que acabou de escrever',
          texto: 'A promessa de que quem fez uma escrita a vê nas leituras seguintes. Vale para quem escreveu, não para todos: os outros leitores podem vê-la um pouco depois.',
          formas: ['ler o que escreveu'],
        },
        {
          id: 'marca-da-ultima-escrita',
          termo: 'Marca da última escrita',
          texto: 'A posição da escrita no primário, devolvida a quem escreveu. Ela vai junto nas leituras seguintes, e só responde a réplica que já aplicou até ali; se nenhuma chegou, responde o primário.',
          formas: ['marcas da última escrita'],
        },
      ],
      options: [
        {
          id: 'janela',
          label: 'Por 2 s depois de escrever, ler tudo dessa pessoa no primário',
          consequence: 'Numa noite comum funciona, e o primário quase não sente. Na véspera de Natal, com o triplo de comentários, a A fica ≈5 s atrás, dentro do limite de 10 s: quem recarrega entre 2 e 5 s depois de comentar não vê, ≈300 pessoas.',
          hud: { somem: 0, repetidos: 0, 'cpu-escritas': 16, 'noite-ruim': 1 },
        },
        {
          id: 'marca',
          label: 'Ler só de réplica que já tem a última escrita dela',
          consequence: 'O servidor devolve, com o "comentário salvo", a posição dessa escrita. A página manda a posição na próxima leitura, e o App escolhe a réplica que já passou dela; se nenhuma passou, lê no primário. CPU do primário de 15% para ≈17%.',
          hud: { somem: 0, repetidos: 0, 'cpu-escritas': 17, 'noite-ruim': 0 },
        },
        {
          id: 'tudo',
          label: 'Toda leitura no primário',
          consequence: 'Ninguém perde o próprio comentário, e o primário volta aos 95% de CPU do começo do módulo, com as réplicas paradas.',
          hud: { somem: 0, repetidos: 0, 'cpu-escritas': 95, 'noite-ruim': 0 },
          scene: { update: [{ id: 'primario', state: 'sobrecarga', meta: '95% de CPU' }] },
        },
        {
          id: 'tela',
          label: 'Mostrar o comentário só na tela de quem enviou',
          consequence: 'A tela finge que já está lá, sem perguntar ao servidor. Ao recarregar, ou no celular quando ela comentou pelo computador, o comentário some: ≈400 por noite, e ≈100 repetidos.',
          hud: { somem: 400, repetidos: 100, 'cpu-escritas': 15, 'noite-ruim': 2 },
        },
      ],
      recommended: 'marca',
      explanation: [
        'A promessa que falta é **ler o que acabou de escrever**: só para Dona Cida, não para todos. A **marca da última escrita** cumpre a promessa sem mandar tudo ao primário: a réplica que já tem o comentário responde, e o primário fica como último recurso.',
        'A janela de 2 s é mais simples e quase sempre funciona. O problema é o "quase": ela aposta num atraso que ninguém controla.',
      ],
      diff: [
        { op: '+', text: 'Escrita devolve a posição' },
        { op: '+', text: 'Leitura só em réplica que já passou dela' },
      ],
      hud: { somem: 0, repetidos: 0, 'cpu-escritas': 17, 'noite-ruim': 0 },
      scene: {
        update: [{ id: 'cida', meta: 'posição 8.104' }],
        trace: [
          { link: 'app-primario', kind: 'req', note: 'comentar' },
          { link: 'app-primario', kind: 'res', reverse: true, note: 'posição 8.104' },
          { link: 'app-replica-a', kind: 'req', note: 'já tem 8.104?' },
          { link: 'app-replica-a', kind: 'res', reverse: true, note: 'tem: responde' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/08-garantias-de-sessao'],
      objetivo: 1,
    },
    {
      id: 'volta',
      kind: 'solucao',
      short: 'Volta',
      title: 'Apareceu, e sumiu de novo',
      body: [
        'Outro caso, sem escrever nada: Dona Cida abre o bolo e vê o comentário novo de uma vizinha (leu a réplica A, já em dia). Recarrega e o comentário some (leu a B, 300 ms atrás). Recarrega de novo e ele volta.',
        'A mesma marca resolve: a página guarda a maior posição que já viu, de escrita ou de leitura, e manda sempre essa. A B, que ainda não chegou lá, não responde para ela.',
      ],
      conceitos: [
        {
          id: 'leitura-que-nao-volta',
          termo: 'Leitura que não volta no tempo',
          texto: 'Depois de ver uma versão, a pessoa nunca vê uma mais antiga ao recarregar. Sem essa promessa, um dado aparece e some, conforme a réplica que responde.',
          formas: ['leitura que volta no tempo', 'leituras que voltam no tempo'],
        },
      ],
      diff: [{ op: '~', text: 'A página manda a maior posição que já viu' }],
      hud: {},
      scene: {
        update: [{ id: 'replica-b', meta: '300 ms atrás' }],
        trace: [
          { link: 'app-replica-a', kind: 'res', reverse: true, note: 'com o comentário' },
          { link: 'app-replica-b', kind: 'falha', note: 'atrás: não serve' },
          { link: 'app-replica-a', kind: 'res', reverse: true, note: 'com o comentário' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/08-garantias-de-sessao'],
      objetivo: 2,
    },
    {
      id: 'janela',
      kind: 'tradeoff',
      short: 'Janela',
      title: 'Quando a janela simples basta',
      body: [
        'A opção de ler no primário por 2 s depois de escrever tem nome, e muita gente começa por ela: não precisa guardar posição nenhuma. Ela só é segura se o atraso nunca passa da janela.',
        'Aqui, o limite de atraso é de 10 s, e a janela é de 2: sobra um buraco de 8 s, que a véspera de Natal encontra. Uma janela de 10 s fecharia o buraco e mandaria ao primário 10 s de leituras de cada pessoa que escreve: num site pequeno, tudo bem; no jantar da Vó Nena, é a marca que segura.',
      ],
      conceitos: [
        {
          id: 'janela-no-primario',
          termo: 'Janela de leitura no primário',
          texto: 'Por alguns segundos depois de escrever, as leituras dessa pessoa vão ao primário. Simples, e falha quando o atraso da réplica passa da janela.',
          formas: ['janela no primário'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Toda janela fixa aposta num atraso máximo. Se ela for menor que o limite de atraso, a noite ruim acha o buraco.' },
      diff: [{ op: '~', text: 'Janela de 2 s < limite de 10 s' }],
      hud: {},
      scene: {
        trace: [
          { link: 'app-primario', kind: 'req', note: 'até 2 s depois' },
          { link: 'app-replica-a', kind: 'res', reverse: true, note: 'aos 3 s: 5 s atrás' },
        ],
      },
      pratica: {
        text: 'Onde isso aparece na prática:',
        techs: ['posição do log de replicação devolvida na escrita', 'leitura que espera a réplica alcançar uma posição', 'cookie ou cabeçalho com a última posição vista'],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/08-garantias-de-sessao'],
      objetivo: 1,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Num app de corrida, a pessoa troca a foto de perfil. Ela mesma e os amigos abrem o perfil logo depois. Quem precisa ver a foto nova na hora?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'todos',
          label: 'Ela e os amigos, para a foto antiga sumir de vez',
          consequence: 'Exigiria ler no primário para todos: caro, para uma foto que pode chegar aos amigos segundos depois.',
          hud: {},
        },
        {
          id: 'ela',
          label: 'Ela; os amigos podem ver a antiga por segundos',
          consequence: 'Isso: a promessa é de quem escreveu. Para os amigos, uns segundos de foto antiga não fazem mal.',
          hud: {},
        },
        {
          id: 'ninguem',
          label: 'Deixar como está: em segundos a foto chega',
          consequence: 'Para ela, a foto antiga depois de trocar parece erro, e ela troca de novo.',
          hud: {},
        },
      ],
      recommended: 'ela',
      explanation: ['Ler o que acabou de escrever é uma promessa por pessoa: quem trocou a foto vê a nova; os outros recebem quando a réplica alcançar.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Quem escreveu, vê',
      body: [
        'O comentário de Dona Cida sumia porque a leitura caía numa réplica atrasada. A promessa de **ler o que acabou de escrever** vale por pessoa, e a **marca da última escrita** a cumpre: só responde a réplica que já tem a escrita, e o primário fica como último recurso. A mesma marca garante a **leitura que não volta no tempo**. A **janela de leitura no primário** é mais simples e falha quando o atraso passa dela.',
        'Na próxima lição, a cópia velha não está na réplica, e sim no cache.',
      ],
      callout: { tone: 'ideia', text: 'Quem acabou de escrever é o leitor mais exigente: ele sabe o que devia estar lá.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const cacheEscreverJuntoOuDepois = {
  id: 'cache-escrever-junto-ou-depois',
  locale: 'pt-br',
  title: 'Cache: escrever junto ou depois',
  summary: 'Quando atualizar o cache, e quando apagar.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Escolher a ordem entre gravar no banco e mexer no cache',
    'Saber quando escrever no cache junto com o banco, ou só depois',
    'Impedir que a cópia velha volte ao cache logo depois de apagada',
  ],
  premises: [
    { id: 'P1', text: 'A página de cada receita fica no cache por 5 min (o TTL). Na falta, o App monta a página lendo uma réplica e guarda o resultado.' },
    { id: 'P2', text: 'A equipe corrige ≈20 receitas por noite no jantar. Numa noite ruim, a réplica fica 2 s atrás do primário.' },
  ],
  metrics: [M.errada, M.presa, M.perdida],
  steps: [
    {
      id: 'fuba',
      kind: 'problema',
      short: 'Fubá',
      title: 'O forno a 280 °C',
      body: [
        'Às 19h, Lia, da equipe, corrige o bolo de fubá: o forno é a 180 °C, não 280 °C. Grava no banco. A página no cache continua dizendo 280 °C por até **5 minutos**, até o TTL vencer, e há gente assando bolo agora. Invalidar a cópia ao salvar (módulo 1) resolveria; falta decidir em que ordem, e com que cuidado.',
        'O cache funciona assim desde o primeiro módulo: o App procura a página no cache; se falta, lê o banco, monta e guarda. O banco é a fonte de verdade; o cache é uma cópia dele.',
      ],
      conceitos: [
        {
          id: 'cache-sob-demanda',
          termo: 'Cache sob demanda',
          texto: 'O App lê primeiro o cache; na falta, lê o banco e guarda a resposta para os próximos. Só entra no cache o que alguém pediu, e o código do App é quem cuida dele.',
        },
      ],
      diff: [
        { op: '~', text: 'Banco: 180 °C · cache: 280 °C' },
        { op: '+', text: 'Até 5 min de receita errada' },
      ],
      hud: { 'receita-errada': 300, 'velha-presa': 0, 'correcao-perdida': 0 },
      hudTargets: { 'receita-errada': 1 },
      scene: {
        add: [
          { id: 'lia', kind: 'ator', label: 'Lia, da equipe', col: 0, row: 0, meta: 'corrige' },
          { id: 'leitores', kind: 'pessoas', label: 'Leitores', col: 0, row: 2 },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1 },
          { id: 'cache', kind: 'cache', label: 'Cache', col: 2, row: 0, state: 'sobrecarga', meta: '280 °C · 5 min' },
          { id: 'primario', kind: 'banco', label: 'Primário', col: 3, row: 1, meta: '180 °C' },
          { id: 'replicas', kind: 'banco', label: 'Réplicas', col: 3, row: 2 },
        ],
        addLinks: [
          { id: 'lia-app', from: 'lia', to: 'app' },
          { id: 'leitores-app', from: 'leitores', to: 'app' },
          { id: 'app-cache', from: 'app', to: 'cache' },
          { id: 'app-primario', from: 'app', to: 'primario', label: 'escritas' },
          { id: 'app-replicas', from: 'app', to: 'replicas', label: 'na falta' },
          { id: 'primario-replicas', from: 'primario', to: 'replicas', dashed: true },
        ],
        trace: [
          { link: 'lia-app', kind: 'req', note: '180 °C' },
          { link: 'app-primario', kind: 'req', note: 'gravado' },
          { link: 'leitores-app', kind: 'req' },
          { link: 'app-cache', kind: 'hit', note: '280 °C' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'Lia salva a correção e a tela de edição recarrega. De onde essa leitura deve vir?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'qualquer',
          label: 'De uma das réplicas, que em 50 ms costumam ter a correção',
          consequence: 'Numa noite ruim, a réplica chega a 2 s atrás: Lia veria 280 °C e acharia que não salvou.',
          hud: {},
        },
        {
          id: 'marca',
          label: 'Da réplica que já tem a escrita dela, ou do primário',
          consequence: 'Isso: com a marca da última escrita, Lia lê o que acabou de escrever.',
          hud: {},
        },
        {
          id: 'cache',
          label: 'Do cache, que responde mais rápido',
          consequence: 'O cache ainda tem 280 °C: é justamente o problema desta lição.',
          hud: {},
        },
      ],
      recommended: 'marca',
      explanation: ['A tela de Lia lê com a marca da última escrita. Os leitores, porém, leem o cache, e o cache ainda não sabe da correção.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'salvar',
      kind: 'decisao',
      short: 'Salvar',
      title: 'O que fazer com o cache ao salvar?',
      prompt: 'Lia salva a correção. O que o App faz com o banco e com o cache, e em que ordem?',
      body: ['O painel mostra quanto tempo a receita errada fica no ar, se uma cópia velha pode ficar presa no cache até vencer e se uma correção pode se perder.'],
      conceitos: [
        {
          id: 'escrever-junto',
          termo: 'Escrever junto no cache',
          texto: 'Ao gravar no banco, o App também grava a versão nova no cache, na mesma operação. O que foi escrito fica em dia no cache; o resto entra sob demanda, desde que as gravações cheguem na ordem certa.',
          formas: ['escreve junto no cache'],
        },
        {
          id: 'escrever-depois',
          termo: 'Escrever depois',
          texto: 'O cache confirma a escrita na hora e a grava no banco mais tarde, em lote. Rápido para escrever; o que estava só no cache se perde se ele cair antes.',
          formas: ['escrita depois'],
        },
      ],
      options: [
        {
          id: 'apagar-antes',
          label: 'Apagar a cópia e depois gravar no banco',
          consequence: 'Entre apagar e gravar há alguns milissegundos. Um leitor que cai nesse vão não acha a cópia, lê o banco ainda com 280 °C e a guarda de novo: a receita errada fica presa mais 5 min. No jantar, ≈1 a cada 20 edições.',
          hud: { 'receita-errada': 300, 'velha-presa': 1, 'correcao-perdida': 0 },
        },
        {
          id: 'gravar-apagar',
          label: 'Gravar no banco e então apagar a cópia do cache',
          consequence: 'A próxima leitura falta, monta a página com 180 °C e guarda. Custa uma consulta a mais por edição, e a receita errada some em ≈1 s.',
          hud: { 'receita-errada': 1, 'velha-presa': 0, 'correcao-perdida': 0 },
        },
        {
          id: 'junto',
          label: 'Gravar no banco e já escrever a página nova no cache',
          consequence: 'Quase sempre funciona. Mas Lia corrige a temperatura e, logo depois, um colega corrige o tempo de forno: as duas gravações no cache podem ser feitas na ordem trocada, e a primeira versão fica por cima até o TTL vencer. E toda tela que edita precisa saber montar a página inteira.',
          hud: { 'receita-errada': 1, 'velha-presa': 1, 'correcao-perdida': 0 },
        },
        {
          id: 'depois',
          label: 'Gravar só no cache, que grava no banco a cada minuto',
          consequence: 'A correção aparece na hora. Se o cache reiniciar antes de gravar o lote, leva junto até 1 min de correções, que o banco nunca recebeu.',
          hud: { 'receita-errada': 1, 'velha-presa': 0, 'correcao-perdida': 2 },
          scene: { update: [{ id: 'cache', meta: 'grava a cada 1 min' }] },
        },
      ],
      recommended: 'gravar-apagar',
      explanation: [
        'Invalidar depois de gravar deixa a próxima leitura montar a página do banco, que já tem 180 °C. Como o cache é só cópia, apagá-la não perde nada. O TTL de 5 min continua como rede de segurança, se o apagar falhar.',
        '**Escrever junto no cache** vale quando há um escritor só e a ordem é garantida; com várias pessoas editando, a ordem é o risco. **Escrever depois** vale para o que se pode perder: uma correção de receita não é isso, dinheiro e estoque, menos ainda.',
      ],
      diff: [
        { op: '+', text: 'Gravar no primário, depois apagar a cópia' },
        { op: '~', text: 'TTL de 5 min: rede de segurança' },
      ],
      hud: { 'receita-errada': 1, 'velha-presa': 0, 'correcao-perdida': 0 },
      scene: {
        update: [{ id: 'cache', state: 'ok', meta: 'apagada na edição' }],
        trace: [
          { link: 'app-primario', kind: 'req', note: '1. gravar' },
          { link: 'app-cache', kind: 'req', note: '2. apagar' },
          { link: 'app-cache', kind: 'req', note: 'falta' },
          { link: 'app-replicas', kind: 'req', note: 'monta 180 °C' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache', 'escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache'],
      objetivo: 1,
    },
    {
      id: 'volta',
      kind: 'tradeoff',
      short: 'Volta',
      title: 'A cópia velha que volta',
      body: [
        'Gravar e apagar ainda tem um buraco. Lia grava às 19h00min00s; a cópia é apagada no mesmo segundo. O próximo leitor falta e monta a página lendo uma réplica que, numa noite ruim, está 2 s atrás: lê 280 °C e guarda. O erro volta por mais 5 min. Um leitor lento faz o mesmo sem réplica nenhuma: leu o banco antes da edição e só guarda a cópia depois de ela ser apagada.',
        'O remédio: por alguns segundos depois de uma edição, quem falta naquela receita monta a página lendo o primário, ou usa a marca da última escrita da lição anterior. E a cópia só entra no cache se ninguém a apagou desde que a leitura começou: o cache confere isso na hora de guardar.',
      ],
      conceitos: [
        {
          id: 'preenchimento-velho',
          termo: 'Cópia velha que volta ao cache',
          texto: 'Logo depois de apagada, a cópia é refeita a partir de uma fonte ainda atrasada (uma réplica, outro cache) ou por uma leitura que começou antes da mudança, e guarda o dado antigo por mais um TTL inteiro.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Apagar a cópia só resolve se a próxima leitura vier de uma fonte que já tem a mudança.' },
      diff: [
        { op: '+', text: 'Falta logo depois da edição: ler o primário' },
        { op: '+', text: 'Guardar no cache só se a cópia não foi apagada no meio' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'primario', meta: 'falta pós-edição' }],
        trace: [
          { link: 'app-cache', kind: 'req', note: 'falta' },
          { link: 'app-replicas', kind: 'res', reverse: true, note: '280 °C (2 s atrás)' },
          { link: 'app-primario', kind: 'req', note: 'depois de editar' },
        ],
      },
      pratica: {
        text: 'Onde isso aparece na prática:',
        techs: ['apagar a chave no Redis depois do commit', 'marca de "editado há pouco" por chave', 'TTL como rede de segurança'],
      },
      aprofundar: ['escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Num jogo de celular, a pontuação é salva a cada fase, e as moedas compradas com dinheiro também. Para qual das duas dá para o cache confirmar na hora e gravar no banco depois?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'moedas',
          label: 'As moedas, que mudam menos',
          consequence: 'Perder moedas compradas é perder o dinheiro de alguém: essas vão direto ao banco.',
          hud: {},
        },
        {
          id: 'pontos',
          label: 'A pontuação; as moedas vão direto ao banco',
          consequence: 'Isso: perder os últimos 10 s de pontuação incomoda pouco. Moeda comprada não se perde.',
          hud: {},
        },
        {
          id: 'ambos',
          label: 'As duas, que o cache é rápido e raramente cai',
          consequence: '"Quase nunca" não basta para dinheiro: no dia em que cair, moedas pagas somem.',
          hud: {},
        },
      ],
      recommended: 'pontos',
      explanation: ['Escrever depois troca durabilidade por velocidade. Serve para o que se pode perder; dinheiro e estoque confirmado nunca.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Gravar, depois apagar',
      body: [
        'O **cache sob demanda** só tem o que alguém pediu, e o banco é a fonte de verdade. Ao salvar, gravar no banco e depois apagar a cópia tira a receita errada do ar em ≈1 s; apagar antes deixa uma cópia velha presa. **Escrever junto no cache** pede um escritor só e ordem garantida, e **escrever depois** perde o que estava só no cache. A **cópia velha que volta ao cache** vem de uma réplica atrasada ou de um leitor lento: logo depois de editar, a falta lê o primário, e o cache recusa a cópia lida antes da edição.',
        'Na próxima lição, a cópia mais lida do site vence no meio do jantar.',
      ],
      callout: { tone: 'ideia', text: 'Na dúvida, o cache é descartável: apague e deixe a próxima leitura refazer, de uma fonte em dia.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const avalancheNoCache = {
  id: 'avalanche-no-cache',
  locale: 'pt-br',
  title: 'Avalanche no cache',
  summary: 'Muitas cópias vencem juntas e todos vão ao banco ao mesmo tempo.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Explicar por que uma cópia que vence pode derrubar o banco',
    'Renovar uma cópia sem mandar todos ao banco de uma vez',
    'Espalhar o vencimento de muitas cópias',
  ],
  premises: [
    { id: 'P1', text: 'A lista "As 20 mais feitas hoje" aparece na página inicial e ao lado de cada receita: ≈300 leituras por segundo no jantar. Montá-la custa uma consulta de 2 s nas réplicas.' },
    { id: 'P2', text: 'A lista fica no cache por 5 min. O App roda em 6 instâncias; as duas réplicas custam, com o primário, R$ 2.700 por mês.' },
  ],
  metrics: [M.iguais, M.p99Inicial, M.idade, M.custo],
  steps: [
    {
      id: 'vence',
      kind: 'problema',
      short: '19h05',
      title: 'A lista que derrubou o jantar',
      body: [
        'Às 19h05, a cópia da lista vence. Cada pedido que chega acha o cache vazio e manda montar a lista. Até a primeira consulta terminar, 2 s depois, chegam 300 × 2 = **600 consultas iguais** às réplicas.',
        'Com as réplicas cheias, cada consulta passa a levar 10 s, e em 10 s chegam 300 × 10 = **3.000**. Alguém regrava a cópia, mas as consultas já na fila continuam rodando: o banco não volta sozinho, uma falha que se sustenta. A página inicial chega a ≈12 s.',
      ],
      diff: [
        { op: '+', text: '600 consultas iguais em 2 s' },
        { op: '+', text: 'p99 da página inicial ≈12 s' },
      ],
      hud: { 'consultas-iguais': 600, 'p99-inicial': 12000, 'idade-lida': 300, 'custo-banco': 2700 },
      hudTargets: { 'consultas-iguais': 6, 'p99-inicial': 100 },
      scene: {
        add: [
          { id: 'leitores', kind: 'pessoas', label: 'Leitores', col: 0, row: 1, meta: '300 por segundo' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1, meta: '6 instâncias' },
          { id: 'cache', kind: 'cache', label: 'Cache', col: 2, row: 0, state: 'sobrecarga', meta: 'lista: venceu' },
          { id: 'replicas', kind: 'banco', label: 'Réplicas', col: 3, row: 1, state: 'falha', meta: '600 iguais' },
        ],
        addLinks: [
          { id: 'leitores-app', from: 'leitores', to: 'app' },
          { id: 'app-cache', from: 'app', to: 'cache' },
          { id: 'app-replicas', from: 'app', to: 'replicas', label: 'montar a lista' },
        ],
        trace: [
          { link: 'app-cache', kind: 'req', note: 'falta' },
          { link: 'app-replicas', kind: 'req', note: '×600' },
          { link: 'app-replicas', kind: 'falha', reverse: true, note: '10 s cada' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'A equipe muda o nome de uma receita. Em que ordem o App mexe no banco e no cache?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'gravar',
          label: 'Grava no banco, depois apaga a cópia',
          consequence: 'Isso: a próxima leitura monta a página já com o nome novo.',
          hud: {},
        },
        {
          id: 'apagar',
          label: 'Apaga a cópia e só depois grava no banco',
          consequence: 'Uma leitura no vão entre os dois guarda o nome antigo por mais um TTL inteiro.',
          hud: {},
        },
        {
          id: 'ttl',
          label: 'Só grava e espera o TTL',
          consequence: 'Funciona, com até 5 min de nome antigo no ar.',
          hud: {},
        },
      ],
      recommended: 'gravar',
      explanation: ['Gravar e depois apagar faz a próxima leitura refazer a cópia. Agora imagine essa próxima leitura chegando 300 vezes por segundo, para uma consulta de 2 s.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'renovar',
      kind: 'decisao',
      short: 'Renovar',
      title: 'Como renovar a lista?',
      prompt: 'A cópia da lista vence a cada 5 min, e 300 pedidos por segundo vão atrás dela. Como evitar que todos montem a lista ao mesmo tempo?',
      body: ['O painel mostra as consultas iguais que chegam ao banco de uma vez, a latência p99 da página inicial, a idade máxima do dado que o leitor vê e o custo do banco.'],
      conceitos: [
        {
          id: 'efeito-manada',
          termo: 'Efeito manada',
          texto: 'Uma cópia muito lida vence, e todos os pedidos que chegam até ela ser refeita vão refazê-la ao mesmo tempo, com a mesma consulta.',
          formas: ['manada', 'manadas'],
        },
        {
          id: 'servir-velho-enquanto-renova',
          termo: 'Servir o velho enquanto renova',
          texto: 'A cópia tem duas validades: depois da suave, um pedido renova e os outros continuam levando a cópia antiga; depois da dura, a cópia velha deixa de ser servida.',
          formas: ['serve o velho enquanto renova'],
        },
      ],
      options: [
        {
          id: 'dia',
          label: 'Validade de 1 dia em vez de 5 minutos',
          consequence: 'A lista vence uma vez por dia, e nesse dia vêm as mesmas 600 consultas. E "as mais feitas hoje" passam a ser as de ontem: até 86.400 s de idade.',
          hud: { 'consultas-iguais': 600, 'p99-inicial': 12000, 'idade-lida': 86400 },
        },
        {
          id: 'um-renova',
          label: 'Um pedido renova; os outros levam a cópia antiga',
          consequence: 'Aos 5 min, o primeiro pedido de cada instância monta a lista nova em 2 s (até 6 consultas); os outros levam a antiga nesse meio-tempo, e a página inicial segue a ≈40 ms.',
          hud: { 'consultas-iguais': 6, 'p99-inicial': 40, 'idade-lida': 300 },
        },
        {
          id: 'nunca',
          label: 'Deixar a cópia valer para sempre',
          consequence: 'A lista para de mudar: as mais feitas de terça viram as de sempre. E quando o cache reinicia, não há cópia nenhuma: as 600 consultas vêm de uma vez.',
          hud: { 'consultas-iguais': 600, 'p99-inicial': 12000, 'idade-lida': null },
        },
        {
          id: 'replicas',
          label: 'Pôr mais duas réplicas para aguentar o pico do jantar',
          consequence: 'Com 4 réplicas, cada uma recebe 600 ÷ 4 = 150 consultas de 2 s ao mesmo tempo: CPU 100% nas quatro, página a ≈10 s, e o custo vai a R$ 4.500 por mês.',
          hud: { 'consultas-iguais': 600, 'p99-inicial': 10000, 'custo-banco': 4500 },
          scene: { update: [{ id: 'replicas', meta: '4 réplicas: 100%' }] },
        },
      ],
      recommended: 'um-renova',
      explanation: [
        'O problema era o **efeito manada**: 600 pedidos refazendo a mesma cópia. **Servir o velho enquanto renova** separa as duas validades: depois de 5 min (a suave), um pedido de cada instância renova (até 6) e os outros levam a lista antiga; depois de 10 min (a dura), a lista velha deixa de ser servida, para não ficar presa se a renovação falhar.',
        'Ninguém espera os 2 s da consulta, e a lista tem no máximo uns segundos a mais de idade.',
      ],
      diff: [
        { op: '+', text: 'Validade suave 5 min, dura 10 min' },
        { op: '+', text: 'Um pedido por instância renova; os outros levam a antiga' },
      ],
      hud: { 'consultas-iguais': 6, 'p99-inicial': 40, 'idade-lida': 300 },
      scene: {
        update: [
          { id: 'cache', state: 'ok', meta: 'lista: renovando' },
          { id: 'replicas', state: 'ok', meta: 'até 6 consultas' },
        ],
        trace: [
          { link: 'app-cache', kind: 'hit', note: 'lista antiga' },
          { link: 'app-replicas', kind: 'req', note: '1 por instância' },
          { link: 'app-cache', kind: 'req', note: 'lista nova' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache'],
      objetivo: 1,
    },
    {
      id: 'uma-busca',
      kind: 'solucao',
      short: 'Uma busca',
      title: 'Quando não há cópia velha',
      body: [
        'Servir o velho precisa de um velho. Logo depois que o cache liga, ou que a cópia é apagada numa edição, não há lista nenhuma para servir.',
        'Para isso, cada instância deixa sair só uma busca por chave: os pedidos que chegam enquanto ela roda esperam a mesma resposta. Como cada uma das 6 instâncias decide sozinha, chegam até **6** consultas iguais ao banco, e não 600.',
      ],
      conceitos: [
        {
          id: 'uma-busca-por-chave',
          termo: 'Uma busca só por chave',
          texto: 'Enquanto uma busca de uma chave está em andamento, os outros pedidos da mesma chave esperam essa resposta em vez de buscar de novo. Feito em cada instância, sobra uma busca por instância.',
          formas: ['uma busca por chave'],
        },
      ],
      diff: [{ op: '+', text: 'Sem cópia: até 6 buscas, uma por instância' }],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: '1 busca cada' }],
        trace: [
          { link: 'app-cache', kind: 'req', note: 'falta' },
          { link: 'app-replicas', kind: 'req', note: 'até 6' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache'],
      objetivo: 1,
    },
    {
      id: 'avalanche',
      kind: 'solucao',
      short: '9h',
      title: 'Cinco mil cópias vencem no mesmo segundo',
      body: [
        'A importação passou para as 3h e grava 5.000 receitas novas no cache, todas com validade de 6 h. Às 9h, as 5.000 vencem no mesmo segundo, e o banco recebe de uma vez as buscas de todas.',
        'O remédio é sortear a validade de cada cópia: 6 h com até 20% para mais ou para menos. Os vencimentos se espalham por 2h24, 8.640 s: 5.000 ÷ 8.640 ≈ **0,6 por segundo**. O mesmo vale para um cache que reinicia inteiro: ele volta vazio, e todo pedido falta junto.',
      ],
      conceitos: [
        {
          id: 'avalanche-no-cache',
          termo: 'Avalanche no cache',
          texto: 'Muitas cópias vencem juntas, ou o cache inteiro esvazia, e o banco recebe de uma vez as buscas de todas. Diferente da manada, que é uma cópia só.',
          formas: ['avalanche', 'avalanches'],
        },
        {
          id: 'validade-com-sorteio',
          termo: 'Validade com sorteio',
          texto: 'Cada cópia recebe uma validade um pouco diferente, sorteada em torno da desejada. O que foi gravado junto vence espalhado.',
          formas: ['validades com sorteio'],
        },
      ],
      callout: { tone: 'ideia', text: 'Na lição Tempestade de retentativas, o sorteio espalhava as novas tentativas; aqui, espalha os vencimentos.' },
      diff: [{ op: '+', text: 'Validade de 6 h ± 20%: ≈0,6 por segundo' }],
      hud: {},
      scene: {
        update: [{ id: 'cache', meta: '5.000 às 9h' }],
        trace: [
          { link: 'app-cache', kind: 'req', note: '5.000 faltas' },
          { link: 'app-replicas', kind: 'req', note: '0,6 por segundo' },
        ],
      },
      pratica: {
        text: 'Onde isso aparece na prática:',
        techs: ['stale-while-revalidate no Cache-Control', 'singleflight (Go) ou trava por chave no App', 'TTL com variação aleatória'],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache', 'escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um site de câmbio mostra a cotação do dólar, lida 5.000 vezes por segundo, buscada num serviço que demora 1 s. A cópia vale 10 s. Como renovar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'hora',
          label: 'Validade de 1 hora, para buscar menos',
          consequence: 'Uma cotação de uma hora atrás está errada para quem vai trocar dinheiro.',
          hud: {},
        },
        {
          id: 'renova',
          label: 'Um renova; os outros levam a anterior, até 30 s',
          consequence: 'Isso: uma busca a cada 10 s, e a validade dura curta não deixa uma cotação velha demais no ar.',
          hud: {},
        },
        {
          id: 'cada',
          label: 'Sem cópia nenhuma: cada leitor busca a própria cotação',
          consequence: 'Seriam 5.000 buscas por segundo num serviço de 1 s: ele cai no primeiro minuto.',
          hud: {},
        },
      ],
      recommended: 'renova',
      explanation: ['Servir o velho enquanto renova, com a validade dura curta: uma cotação de 30 s ainda serve; uma de uma hora, não.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Uma renova, as outras esperam',
      body: [
        'A lista vencia e 600 pedidos iam ao banco ao mesmo tempo: o **efeito manada**. **Servir o velho enquanto renova** deixa um pedido de cada instância renovar (até 6) e os outros levarem a cópia antiga; sem cópia, **uma busca só por chave** também limita a 6. A **avalanche no cache** é o mesmo com muitas cópias, e a **validade com sorteio** espalha os vencimentos.',
        'Na próxima lição, a cópia não vence: é um item só, pedido 20 mil vezes por segundo.',
      ],
      callout: { tone: 'ideia', text: 'Para cada cópia muito lida, pergunte: quem vai ao banco no segundo em que ela vence?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const chaveQuente = {
  id: 'chave-quente',
  locale: 'pt-br',
  title: 'Chave quente',
  summary: 'Um item que todo mundo quer.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Reconhecer um item que recebe mais pedidos do que a máquina dele aguenta',
    'Tirar a carga desse item da máquina sem errar o dado',
    'Achar, pelo painel, o item que causa o problema',
  ],
  premises: [
    { id: 'P1', text: 'O cache tem 4 máquinas, de R$ 400 por mês cada. Cada receita mora numa delas, escolhida pelo número da receita, e cada máquina atende até 10.000 pedidos por segundo.' },
    { id: 'P2', text: 'Avisada do programa de TV, a equipe subiu o App de 6 para 25 instâncias. Cada instância serve até ≈1.000 páginas por segundo quando tudo vem do cache, e quem chega pela TV não tem conta: a página de visitante sai inteira do cache, sem as consultas personalizadas.' },
  ],
  metrics: [M.naMaquina, M.p99Receita, M.versoes, M.custoCache, M.cpu],
  steps: [
    {
      id: 'tv',
      kind: 'problema',
      short: '13h',
      title: 'O bolo de cenoura na TV',
      body: [
        'Às 13h, um programa de TV mostra o bolo de cenoura da Vó Nena e põe o endereço na tela. Chegam **20.000 pedidos por segundo**, todos para a mesma receita.',
        'O bolo mora na máquina 2 do cache, que atende 10.000. Ela fica no dobro do que aguenta, e a página do bolo leva ≈900 ms. As máquinas 1, 3 e 4 estão quase paradas. O painel do cache mostra uma máquina saturada, e a equipe pensa em comprar mais.',
      ],
      diff: [
        { op: '+', text: '20.000 pedidos/s para uma receita' },
        { op: '~', text: 'Máquina 2 do cache a 200%' },
      ],
      hud: { 'na-maquina': 20000, 'p99-receita': 900, versoes: 0, 'custo-cache': 1600, 'cpu-escritas': 15 },
      hudTargets: { 'na-maquina': 10000, 'p99-receita': 100 },
      scene: {
        add: [
          { id: 'visitantes', kind: 'pessoas', label: 'Visitantes da TV', col: 0, row: 1, meta: '20 mil/s' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1, meta: '25 instâncias' },
          { id: 'cache', kind: 'cache', label: 'Cache', col: 2, row: 0, state: 'sobrecarga', meta: 'máquina 2: 200%', parts: ['máquina 1', 'máquina 2: bolo', 'máquinas 3 e 4'] },
          { id: 'banco', kind: 'banco', label: 'Primário e réplicas', col: 2, row: 2 },
        ],
        addLinks: [
          { id: 'visitantes-app', from: 'visitantes', to: 'app' },
          { id: 'app-cache', from: 'app', to: 'cache' },
          { id: 'app-banco', from: 'app', to: 'banco', label: 'na falta' },
        ],
        trace: [
          { link: 'visitantes-app', kind: 'req', note: 'bolo de cenoura' },
          { link: 'app-cache', kind: 'req', note: '20 mil/s' },
          { link: 'app-cache', kind: 'res', reverse: true, note: '900 ms' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/20-cache-distribuido'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'A cópia do bolo vale 5 min. Com 20 mil pedidos por segundo, o que impede que todos vão ao banco quando ela vencer?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'renova',
          label: 'Um renova e os outros levam a cópia antiga',
          consequence: 'Isso: servir o velho enquanto renova, e uma busca só por chave quando não há cópia.',
          hud: {},
        },
        {
          id: 'longa',
          label: 'Uma validade maior, de um dia',
          consequence: 'Adia a manada para amanhã e deixa a receita sem correção o dia todo.',
          hud: {},
        },
        {
          id: 'replicas',
          label: 'Mais réplicas, para aguentar a volta ao banco',
          consequence: 'Com 20 mil iguais por segundo, nenhuma quantidade razoável de réplicas aguenta.',
          hud: {},
        },
      ],
      recommended: 'renova',
      explanation: ['O vencimento está resolvido. O problema de hoje é outro: mesmo com a cópia sempre válida, a máquina que guarda o bolo recebe o dobro do que aguenta.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'aliviar',
      kind: 'decisao',
      short: 'Aliviar',
      title: 'Como aliviar a máquina do bolo?',
      prompt: 'Chegam 20.000 pedidos por segundo para o bolo de cenoura, e a máquina de cache onde ele mora aguenta 10.000. O que fazer?',
      body: ['O painel mostra os pedidos por segundo na máquina de cache mais cheia, a latência p99 da página da receita, se os leitores veem versões diferentes, o custo do cache e a CPU do primário.'],
      conceitos: [
        {
          id: 'chave-quente',
          termo: 'Chave quente',
          texto: 'Uma chave que recebe mais pedidos do que a máquina dela aguenta. Somar máquinas não ajuda, porque a chave não se divide: continua morando numa só.',
          formas: ['chaves quentes'],
        },
        {
          id: 'copia-local-curta',
          termo: 'Cópia de poucos segundos na instância',
          texto: 'Cada instância do App guarda na própria memória, por poucos segundos, o item mais pedido, e só vai ao cache quando essa cópia vence. O dado fica até esses segundos atrasado.',
          formas: ['cópias de poucos segundos na instância'],
        },
      ],
      options: [
        {
          id: 'maquinas',
          label: 'Mais quatro máquinas de cache',
          consequence: 'O bolo continua morando numa máquina só, agora uma de 8: ela segue a 200%, e o custo vai a R$ 3.200 por mês.',
          hud: { 'na-maquina': 20000, 'p99-receita': 900, 'custo-cache': 3200 },
          scene: { update: [{ id: 'cache', meta: '8 máquinas; 1 a 200%' }] },
        },
        {
          id: 'instancia',
          label: 'Cada instância guarda o bolo por 5 s',
          consequence: 'As 25 instâncias buscam o bolo uma vez a cada 5 s: 25 ÷ 5 = 5 pedidos por segundo na máquina 2. A página sai da memória do App em ≈5 ms, com o bolo até 5 s atrasado.',
          hud: { 'na-maquina': 5, 'p99-receita': 5, versoes: 0, 'custo-cache': 1600 },
        },
        {
          id: 'oito',
          label: 'Gravar o bolo em 8 chaves e cada leitor sorteia uma',
          consequence: 'Funciona: 2.500 pedidos por segundo em cada chave, 5.000 em cada máquina. Mas cada correção grava 8 vezes, e se uma das 8 falha, os leitores veem versões diferentes do bolo.',
          hud: { 'na-maquina': 5000, 'p99-receita': 10, versoes: 1 },
        },
        {
          id: 'banco',
          label: 'Mandar o bolo direto ao banco, que tem réplicas',
          consequence: 'As réplicas recebem 20.000 consultas por segundo, quase 30 vezes o jantar: CPU 100% em todas, o primário recebe o excesso, e o site sai do ar.',
          hud: { 'na-maquina': 0, 'p99-receita': null, 'cpu-escritas': 100 },
          scene: { update: [{ id: 'banco', state: 'falha', meta: '20 mil/s' }] },
        },
      ],
      recommended: 'instancia',
      explanation: [
        'O bolo virou uma **chave quente**: o problema não é a capacidade do cache, é que uma chave só mora numa máquina. Mais máquinas não dividem a chave.',
        'A **cópia de poucos segundos na instância** tira quase toda a carga da máquina 2: cada instância pergunta ao cache uma vez a cada 5 s. Uma receita até 5 s atrasada não faz mal a ninguém.',
      ],
      diff: [
        { op: '+', text: 'Cada instância guarda o bolo por 5 s' },
        { op: '~', text: 'Máquina 2: 20.000 → 5 pedidos/s' },
      ],
      hud: { 'na-maquina': 5, 'p99-receita': 5, versoes: 0, 'custo-cache': 1600 },
      scene: {
        update: [
          { id: 'cache', state: 'ok', meta: 'máquina 2: 5/s' },
          { id: 'app', meta: '25 × bolo por 5 s' },
        ],
        trace: [
          { link: 'visitantes-app', kind: 'req', note: 'bolo de cenoura' },
          { link: 'visitantes-app', kind: 'hit', reverse: true, note: 'da memória' },
          { link: 'app-cache', kind: 'req', note: 'a cada 5 s' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache', 'escalabilidade-e-performance/20-cache-distribuido'],
      objetivo: 1,
    },
    {
      id: 'copias',
      kind: 'tradeoff',
      short: 'Cópias',
      title: 'Quando 5 s de atraso é demais',
      body: [
        'Para uma receita, 5 s não importam. Para um dado que não pode atrasar nem isso, a saída é a opção das 8 chaves: o bolo é gravado como bolo#0 até bolo#7, que se espalham pelas 4 máquinas, e cada leitor sorteia uma.',
        'O preço está em quem grava: cada correção atualiza as 8, e se uma falha no meio, leitores diferentes veem versões diferentes até a próxima gravação. Fica para quando a cópia na instância não serve.',
      ],
      conceitos: [
        {
          id: 'copias-da-chave',
          termo: 'Várias cópias da mesma chave',
          texto: 'A chave quente é gravada com sufixos (bolo#0 a bolo#7) que se espalham pelas máquinas do cache. O leitor sorteia uma; quem grava atualiza todas.',
          formas: ['cópias da mesma chave'],
        },
      ],
      diff: [{ op: '+', text: 'bolo#0 a bolo#7: só se 5 s for demais' }],
      hud: {},
      scene: {
        trace: [
          { link: 'app-cache', kind: 'req', note: 'bolo#3' },
          { link: 'app-cache', kind: 'req', note: 'bolo#6' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/20-cache-distribuido'],
      objetivo: 1,
    },
    {
      id: 'contar',
      kind: 'solucao',
      short: 'Contar',
      title: 'Achar a chave antes de comprar máquina',
      body: [
        'O sintoma, uma máquina saturada e as outras paradas, parece falta de capacidade. Quem olha só a CPU compra máquinas e não resolve.',
        'O cache passa a contar, por amostra, os pedidos de cada chave por minuto. Às 13h01, o painel mostra: "bolo-de-cenoura: 95% dos pedidos da máquina 2". Com isso, a equipe sabe qual chave levar para a memória das instâncias.',
      ],
      conceitos: [
        {
          id: 'contar-acessos-por-chave',
          termo: 'Contar acessos por chave',
          texto: 'Medir quantos pedidos cada chave recebe (por amostra, para sair barato). Mostra a chave quente que a CPU da máquina sozinha esconde.',
          formas: ['acessos por chave'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Uma máquina cheia e as outras paradas quase nunca é falta de máquina: procure a chave.' },
      diff: [{ op: '+', text: 'Pedidos por chave, por minuto' }],
      hud: {},
      scene: {
        update: [{ id: 'cache', meta: 'bolo: 95% da 2' }],
      },
      pratica: {
        text: 'Onde isso aparece na prática:',
        techs: ['redis-cli --hotkeys', 'cache em memória no App (Caffeine, lru-cache)', 'métrica de pedidos por chave, amostrada'],
      },
      aprofundar: ['escalabilidade-e-performance/20-cache-distribuido', 'escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Na final do campeonato, 5 milhões de pessoas abrem o placar ao vivo no app de esportes, e a máquina de cache do placar satura. O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'mais',
          label: 'Dobrar as máquinas de cache para a final',
          consequence: 'O placar continua numa máquina só, que segue saturada.',
          hud: {},
        },
        {
          id: 'instancia',
          label: 'Cada instância guarda o placar por 2 s',
          consequence: 'Isso: 2 s de atraso num placar é aceitável, e a máquina recebe uma busca por instância a cada 2 s.',
          hud: {},
        },
        {
          id: 'banco',
          label: 'Ler o placar no banco, sem cache, para não atrasar',
          consequence: 'Milhões de leituras por segundo no banco: ele cai antes do primeiro gol.',
          hud: {},
        },
      ],
      recommended: 'instancia',
      explanation: ['O placar é uma chave quente. Uma cópia de poucos segundos na instância divide a carga pelo número de instâncias e pelo tempo, com um atraso que ninguém nota.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Um item, muitas cópias perto',
      body: [
        'O bolo na TV virou uma **chave quente**: 20.000 pedidos por segundo numa máquina que aguenta 10.000, enquanto as outras paravam. A **cópia de poucos segundos na instância** leva a máquina a 5 pedidos por segundo; **várias cópias da mesma chave** ficam para quando nem 5 s de atraso servem. **Contar acessos por chave** mostra o problema antes de comprar máquina.',
        'Na próxima lição, quem cai não é o cache: é o primário.',
      ],
      callout: { tone: 'ideia', text: 'Mais máquinas dividem chaves, não pedidos de uma chave só.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const replicaParaNaoCair = {
  id: 'replica-para-nao-cair',
  locale: 'pt-br',
  title: 'Réplica para não cair',
  summary: 'Outro banco pronto para assumir.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Trocar o primário que morreu por uma réplica, com segurança',
    'Evitar dois bancos aceitando escrita ao mesmo tempo',
    'Contar quantas escritas se perdem na troca, e quando pagar para não perder nenhuma',
  ],
  premises: [
    { id: 'P1', text: 'O App escreve no primário (≈2 escritas por segundo no jantar) e lê nas réplicas A e B, que ficam ≈50 ms atrás.' },
    { id: 'P2', text: 'Há uma terceira réplica, a de relatórios, que o site não lê: a equipe tira dela os números do mês, e ela anda até 2 min atrás.' },
    { id: 'P3', text: 'Hoje, se o primário cai, alguém do plantão é acordado e troca o banco à mão: ≈40 min.' },
  ],
  metrics: [M.semGravar, M.perdidas, M.doisLugares],
  steps: [
    {
      id: 'disco',
      kind: 'problema',
      short: '19h30',
      title: 'O disco do primário falhou',
      body: [
        'Terça, 19h30, no meio do jantar, o disco do primário falha. As páginas continuam abrindo, porque a leitura vem das réplicas. Mas nenhum comentário, avaliação ou favorito é gravado: o site só lê.',
        'A saída é transformar uma réplica no novo primário e mandar as escritas do App para ela. A pergunta é quem decide que o primário morreu, e quando. Quem vigia o primário são sondas de fora, como as do módulo 5.',
      ],
      conceitos: [
        {
          id: 'promover-replica',
          termo: 'Promover a réplica',
          texto: 'Transformar uma réplica no novo primário: ela passa a aceitar escrita, as outras passam a copiar dela, e o App passa a escrever nela.',
          formas: ['promover', 'promove', 'promovida', 'promovido'],
        },
      ],
      diff: [
        { op: '+', text: 'Primário fora: nenhuma escrita' },
        { op: '~', text: 'Leitura segue nas réplicas' },
      ],
      hud: { 'sem-gravar': 40, perdidas: null, 'dois-lugares': 0 },
      hudTargets: { 'sem-gravar': 1, perdidas: 1 },
      scene: {
        add: [
          { id: 'leitores', kind: 'pessoas', label: 'Leitores', col: 0, row: 1, meta: '19h30' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1 },
          { id: 'primario', kind: 'banco', label: 'Primário', col: 3, row: 1, state: 'falha', meta: 'disco falhou' },
          { id: 'replica-a', kind: 'banco', label: 'Réplica A', col: 3, row: 0, meta: '50 ms atrás' },
          { id: 'replica-b', kind: 'banco', label: 'Réplica B', col: 3, row: 2, meta: '50 ms atrás' },
          { id: 'relatorios', kind: 'banco', label: 'Relatórios', col: 4, row: 1, meta: '2 min atrás' },
        ],
        addLinks: [
          { id: 'leitores-app', from: 'leitores', to: 'app' },
          { id: 'app-primario', from: 'app', to: 'primario', label: 'escritas' },
          { id: 'app-replica-a', from: 'app', to: 'replica-a', label: 'leitura' },
          { id: 'app-replica-b', from: 'app', to: 'replica-b', label: 'leitura' },
          { id: 'primario-relatorios', from: 'primario', to: 'relatorios', dashed: true },
        ],
        trace: [
          { link: 'app-replica-a', kind: 'req', note: 'abrir receita' },
          { link: 'app-replica-a', kind: 'res', reverse: true },
          { link: 'app-primario', kind: 'falha', note: 'comentar: erro' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'No dia do programa de TV, a máquina 2 do cache levava 900 ms para responder. Ela estava quebrada?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'quebrada',
          label: 'Sim: 900 ms é tempo demais para um cache',
          consequence: 'Ela respondia tudo, só devagar. Trocá-la levaria a chave quente para outra máquina, que ficaria lenta do mesmo jeito.',
          hud: {},
        },
        {
          id: 'cheia',
          label: 'Não: estava cheia por causa de uma chave só',
          consequence: 'Isso: lenta não é morta. O remédio era tirar carga da chave, não trocar a máquina.',
          hud: {},
        },
        {
          id: 'rede',
          label: 'Não dá para saber sem desligar e ligar de novo',
          consequence: 'Contar os acessos por chave mostrava a causa sem desligar nada.',
          hud: {},
        },
      ],
      recommended: 'cheia',
      explanation: ['Lento não é o mesmo que morto. Essa diferença decide o que fazer quando o primário para de responder.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'trocar',
      kind: 'decisao',
      short: 'Trocar',
      title: 'Quem decide que o primário morreu?',
      prompt: 'O primário parou de responder às 19h30. O que o sistema faz?',
      body: ['O painel mostra o tempo sem aceitar escritas, as escritas que o novo banco não tem e se dois bancos aceitam escrita ao mesmo tempo.'],
      conceitos: [
        {
          id: 'dois-primarios',
          termo: 'Dois primários ao mesmo tempo',
          texto: 'O primário antigo só estava lento ou isolado, não morto, e continua aceitando escrita enquanto o novo também aceita. Cada um guarda uma parte das escritas, e juntá-las depois é trabalho à mão.',
          formas: ['dois primários'],
        },
        {
          id: 'impedir-o-antigo-de-gravar',
          termo: 'Impedir o antigo de gravar',
          texto: 'Antes de promover a réplica, cortar o primário antigo: desligar a máquina ou tirar dele o acesso para gravar. Se ele estava vivo, não aceita mais nada.',
        },
      ],
      options: [
        {
          id: 'um-vigia',
          label: 'Uma sonda só, sem resposta por 5 s, já promove a réplica',
          consequence: 'Hoje daria certo, porque o disco morreu mesmo. Mas a regra erra no pico: o primário fica 6 s sem responder, só lento, e a sonda promove a A. Os dois aceitam escrita por ≈2,5 min, até alguém notar: ≈300 escritas em dois bancos, e ≈150 ficaram só no antigo.',
          hud: { 'sem-gravar': 1, perdidas: 150, 'dois-lugares': 2 },
          scene: { update: [{ id: 'primario', state: 'sobrecarga', meta: 'lento, grava' }, { id: 'replica-a', label: 'Novo primário', meta: 'também grava' }] },
        },
        {
          id: 'tres',
          label: 'Confirmar com três sondas, cortar o antigo, promover',
          consequence: 'Sondas em três lugares precisam concordar que o primário sumiu. Aí o sistema corta o antigo e promove a réplica mais em dia, a A. ≈1 min sem gravar.',
          hud: { 'sem-gravar': 1, perdidas: 0.1, 'dois-lugares': 0 },
        },
        {
          id: 'mao',
          label: 'Esperar alguém do plantão trocar à mão',
          consequence: 'É o que se faz hoje: acordar, entrar, conferir e trocar leva ≈40 min sem nenhum comentário gravado. A leitura segue nas réplicas.',
          hud: { 'sem-gravar': 40, perdidas: 0.1, 'dois-lugares': 0 },
          scene: { update: [{ id: 'app', meta: 'espera o plantão' }] },
        },
        {
          id: 'qualquer',
          label: 'Promover qualquer réplica, até a de relatórios, 2 min atrás',
          consequence: 'Se a escolhida é a de relatórios, os 2 min de escritas que ela não tinha somem: 2 por segundo × 120 s = 240 comentários, avaliações e favoritos.',
          hud: { 'sem-gravar': 1, perdidas: 240, 'dois-lugares': 0 },
          scene: { update: [{ id: 'relatorios', label: 'Novo primário', meta: 'faltam 2 min' }] },
        },
      ],
      recommended: 'tres',
      explanation: [
        'Uma sonda só confunde lento com morto, e o resultado são **dois primários ao mesmo tempo**. Três sondas, em lugares diferentes, são os pontos de observação do módulo 5: só se dois de três não alcançam o primário, ele sumiu de fato.',
        'Mesmo assim, o antigo pode estar vivo e isolado. Por isso o sistema primeiro corta o antigo, desligando a máquina ou tirando dele o acesso para gravar (é **impedir o antigo de gravar**), e só depois promove a réplica mais em dia. A troca pode ser automática porque a Vó Nena aceita perder ≈0,1 escrita por queda; se não aceitasse, o primário teria de esperar uma réplica a cada escrita, como mostra o passo seguinte.',
      ],
      diff: [
        { op: '+', text: '3 sondas: 2 de 3 confirmam' },
        { op: '+', text: 'Cortar o antigo, promover a A' },
      ],
      hud: { 'sem-gravar': 1, perdidas: 0.1, 'dois-lugares': 0 },
      scene: {
        removeLinks: ['app-primario', 'app-replica-a', 'primario-relatorios'],
        update: [
          { id: 'primario', label: 'Primário antigo', meta: 'cortado', col: 4, row: 2 },
          { id: 'replica-a', label: 'Novo primário', meta: 'ex-réplica A' },
          { id: 'replica-b', meta: 'copia o novo' },
        ],
        add: [{ id: 'vigias', kind: 'nota', label: 'Sondas em 3 lugares: 2 de 3 confirmam', col: 0, row: 0 }],
        addLinks: [
          { id: 'app-novo', from: 'app', to: 'replica-a', label: 'escritas e leitura' },
          { id: 'novo-b', from: 'replica-a', to: 'replica-b', dashed: true },
          { id: 'novo-relatorios', from: 'replica-a', to: 'relatorios', dashed: true },
        ],
        trace: [
          { link: 'app-novo', kind: 'req', note: 'comentar' },
          { link: 'app-novo', kind: 'res', reverse: true, note: 'gravado' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover'],
      objetivo: 1,
    },
    {
      id: 'perdas',
      kind: 'tradeoff',
      short: 'Perdas',
      title: 'O que se perde na troca',
      body: [
        'A A estava ≈50 ms atrás quando o disco falhou. O que o primário gravou nesses 50 ms e ainda não tinha mandado, a A nunca recebeu: 2 escritas por segundo × 0,05 s ≈ **0,1 escrita** por queda. Com a de relatórios, 2 min atrás, seriam 240.',
        'Para não perder nem isso, o primário pode esperar uma réplica: só diz "gravado" depois que ela também gravou. Nada se perde; cada escrita fica uma ida e volta mais lenta, e se essa réplica cair, a escrita espera. Para comentários de receita, 0,1 por queda é aceitável, e a Vó Nena fica com a réplica comum.',
        'Vale também para onde as cópias moram: na mesma sala e na mesma energia do primário, a falta de luz leva todas juntas. As réplicas ficam em outra sala, com outra energia.',
      ],
      conceitos: [
        {
          id: 'escritas-perdidas-na-troca',
          termo: 'Escritas perdidas na troca',
          texto: 'O que o primário gravou e ainda não tinha mandado à réplica promovida. A conta é escritas por segundo × atraso da réplica.',
          formas: ['escrita perdida na troca'],
        },
        {
          id: 'replica-sincrona',
          termo: 'Réplica síncrona',
          texto: 'O primário só confirma a escrita quando essa réplica também gravou. Nenhuma escrita confirmada se perde na troca; cada escrita fica uma ida e volta mais lenta, e espera se a réplica cair.',
          formas: ['réplicas síncronas'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Pergunte quantas escritas o negócio aceita perder por queda. Zero custa latência em toda escrita.' },
      diff: [
        { op: '+', text: '≈0,1 escrita perdida por queda' },
        { op: '~', text: 'Réplicas em outra sala, outra energia' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'replica-b', meta: 'outra sala' }],
      },
      pratica: {
        text: 'Onde isso aparece na prática:',
        techs: ['Patroni para PostgreSQL', 'banco gerenciado com troca automática', 'synchronous_commit e synchronous_standby_names'],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover', 'banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'O caixa de uma rede de farmácias grava cada venda no banco. Se o primário cair, a última venda não pode sumir. O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'comum',
          label: 'Réplica comum, que fica só 50 ms atrás',
          consequence: 'Ainda perde as vendas desses 50 ms a cada queda: poucas, mas não zero.',
          hud: {},
        },
        {
          id: 'sincrona',
          label: 'Réplica síncrona, aceitando +5 ms por venda',
          consequence: 'Isso: nenhuma venda confirmada se perde, e 5 ms a mais no caixa ninguém sente.',
          hud: {},
        },
        {
          id: 'backup',
          label: 'Backup a cada hora, e refazer as vendas pelo papel',
          consequence: 'Perde até uma hora de vendas e depende de alguém redigitar tudo.',
          hud: {},
        },
      ],
      recommended: 'sincrona',
      explanation: ['Quando zero perda é exigência, a réplica síncrona paga com latência em toda escrita. Para vendas, o preço é pequeno.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Trocar sem dois donos',
      body: [
        'Quando o primário cai, **promover a réplica** devolve a escrita em ≈1 min. Três sondas evitam confundir lento com morto, o que daria **dois primários ao mesmo tempo**, e o sistema corta o antigo antes de promover (**impedir o antigo de gravar**). As **escritas perdidas na troca** são escritas por segundo × atraso: ≈0,1 aqui; a **réplica síncrona** as zera, pagando latência em cada escrita.',
        'No caso do módulo, a página da air fryer na Black Friday junta tudo isto: réplicas, cache, chave quente e a troca do primário no meio da noite.',
      ],
      callout: { tone: 'ideia', text: 'Antes de automatizar a troca, responda: como sei que o antigo morreu, e como garanto que ele não grava mais?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const licoesCopiar = [
  replicaDeLeitura,
  consistenciaEventual,
  lerOQueAcabouDeEscrever,
  cacheEscreverJuntoOuDepois,
  avalancheNoCache,
  chaveQuente,
  replicaParaNaoCair,
];
