import type { Case, MetricDef } from './types';

// Lições do módulo 13. Fio condutor: Aprender Mais, o app de uma rede de escolas.
// Roteiro em docs/planejamento/modulos/13-quando-um-banco-nao-basta.md.
// Números que se repetem entre as lições (as contas de cada uma partem deles):
// - L1: 300 escolas, 400 mil alunos, 600 mil responsáveis; 20 avisos por responsável por dia; 30% entre 7h e 8h.
//   Marcas de leitura: 600.000 × 20 = 12 milhões por dia; 30% em 1 h: 3.600.000 ÷ 3.600 s = 1.000 gravações por segundo.
//   Um ano de marcas: 12 milhões × 365 ≈ 4,4 bilhões de linhas, ≈500 GB com índices.
//   Banco a 85% às 7h, 70% dele com as marcas: sem elas, 85 × 0,3 ≈ 25%. Banco R$ 2.000; o novo banco, 3 máquinas de R$ 300.
// - L2 em diante (dois anos depois): 2.000 escolas, 2,4 milhões de alunos (1.200 por escola), 3,5 milhões de responsáveis.
//   Chamada: 2.400.000 ÷ 900 s ≈ 2.700 por segundo; mensagens: 1 milhão × 10 × 20% ÷ 3.600 s ≈ 560; soma ≈3.200 (≈87% do primário, que aguenta ≈3.700).
//   Volume: 10 milhões de mensagens × 500 B × 365 ≈ 1,8 TB por ano; com chamadas e notas, 4 TB em dois anos; backup de 10 h.
//   256 pedaços em 4 máquinas: 64 por máquina, ≈8 escolas por pedaço (≈9.400 alunos). Escola técnica de 12.000 alunos:
//   ≈6,8 × 1.200 + 12.000 ≈ 20.200 alunos no pedaço dela, ≈2,2 vezes a média. 3.200 ÷ 4 máquinas: 87% ÷ 4 ≈ 22%, ≈25% com leitura. Pela cidade: a capital, com 40%, ≈35%.
//   Somar a 5ª máquina: 256 ÷ 5 ≈ 51 pedaços inteiros mudam (20% das linhas).
// - L3: cache de perfis com 10 máquinas, acerto de 95%. De 10 para 11 pelo resto da divisão, a chave só fica se o resto por 10
//   e por 11 for igual: ≈1 em 11. 91% mudam; acerto 95% × 9% ≈ 9%; faltas 91% contra 5%: ≈18 vezes mais leituras no banco.
//   No círculo, só ≈9% mudam (as que a 11ª assume): acerto 95% × 91% ≈ 86%; faltas 14% contra 5%: ≈2,8 vezes.
// - L4: 3,5 milhões × 8 aberturas = 28 milhões por dia; 30% em 1 h: 8.400.000 ÷ 3.600 ≈ 2.300 por segundo; × 5 fontes ≈ 11.700.
//   Escrita: 3,5 milhões × 20 = 70 milhões de entradas por dia; em 10 h de aula: 70.000.000 ÷ 36.000 ≈ 1.950 por segundo.
//   Aviso da escola: 3.500.000 ÷ 2.000 = 1.750 responsáveis. Teto de 200 números × 32 B = 6,4 KB; × 3,5 milhões ≈ 22 GB.
// - L5: ≈11 milhões de avisos e mensagens por dia ≈ 130 por segundo. 41 bits de milissegundos ≈ 69 anos; 10 bits = 1.024
//   máquinas; 12 bits = 4.096 por milissegundo por máquina (≈4,1 milhões por segundo). 2^53 ≈ 9 × 10^15.

const modulo = '13-quando-um-banco-nao-basta';

// Uma definição por métrica, para o mesmo número ter o mesmo nome em todas as lições e no caso.
export const metricasDividir = {
  cpu7h: { id: 'cpu-7h', curto: 'CPU 7h', label: 'CPU do banco das escolas às 7h', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'nivel' },
  custo: { id: 'custo-bancos', curto: 'Custo', label: 'Custo dos bancos', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  vaga: { id: 'vaga-dupla', curto: 'Vaga', label: 'Última vaga da excursão dada a duas famílias?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  obra: { id: 'meses-obra', curto: 'Obra', label: 'Meses de obra para mudar', unit: 'meses', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  maisCheia: { id: 'cpu-mais-cheia', curto: 'Mais cheia', label: 'CPU da máquina de banco mais cheia às 7h', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'nivel' },
  todos: { id: 'a-todos', curto: 'A todos', label: 'Consultas que perguntam a todos os pedaços', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'pecas' },
  p99Chamada: { id: 'p99-chamada', curto: 'Chamada', label: 'Latência p99 da chamada da turma', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  backup: { id: 'backup-horas', curto: 'Backup', label: 'Tempo do backup', unit: 'h', origem: 'calculado', better: 'down', format: 'dec1', icon: 'relogio' },
  linhasMudam: { id: 'linhas-mudam', curto: 'Mudam', label: 'Linhas que mudam de máquina ao somar a 5ª', unit: '%', origem: 'calculado', better: 'down', format: 'int', icon: 'movimento' },
  chavesMudam: { id: 'chaves-mudam', curto: 'Mudam', label: 'Chaves que mudam de máquina', unit: '%', origem: 'calculado', better: 'down', format: 'int', icon: 'movimento' },
  acerto: { id: 'acerto-cache', curto: 'Acerto', label: 'Acerto do cache nos minutos seguintes', unit: '%', origem: 'calculado', better: 'up', format: 'int', icon: 'alvo' },
  leiturasBanco: { id: 'leituras-banco', curto: 'No banco', label: 'Leituras no banco, em vezes o normal', unit: '×', origem: 'calculado', better: 'down', format: 'dec1', icon: 'atividade' },
  parteMaior: { id: 'parte-maior', curto: 'Mais cheia', label: 'Parte das chaves na máquina de cache mais cheia', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'pecas' },
  p99Avisos: { id: 'p99-avisos', curto: 'Abrir', label: 'Latência p99 de abrir os avisos às 7h', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  consultas: { id: 'consultas-7h', curto: 'Consultas', label: 'Consultas por segundo no banco às 7h', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'atividade' },
  gravacoes: { id: 'gravacoes-listas', curto: 'Gravações', label: 'Gravações por segundo nas listas de avisos', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'atividade' },
  espera: { id: 'espera-publicar', curto: 'Espera', label: 'Espera de quem publica um aviso da escola', unit: 's', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'relogio' },
  avisoErrado: { id: 'aviso-errado', curto: 'Errado', label: 'Responsável vê aviso apagado ou deixa de ver aviso?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'bandeira' },
  custoExtra: { id: 'custo-extra', curto: 'Custo', label: 'Custo a mais por mês', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  repetidos: { id: 'numero-repetido', curto: 'Repetido', label: 'O mesmo número em avisos de escolas diferentes?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'bandeira' },
  gerar: { id: 'espera-numero', curto: 'Gerar', label: 'Espera para gerar o número de um aviso', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  depende: { id: 'peca-unica', curto: 'Peça única', label: 'Publicar depende de uma peça só?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  ordem: { id: 'ordem-numero', curto: 'Ordem', label: 'Lista de avisos em ordem pelo número?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'passos' },
  disco: { id: 'disco-indice', curto: 'Disco', label: 'Escrita a mais no disco por causa do índice', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'nivel' },
} satisfies Record<string, MetricDef>;

const M = metricasDividir;

const premissaRede = { id: 'P1', text: 'Aprender Mais é o app de uma rede de 300 escolas: 400 mil alunos e 600 mil responsáveis. Professores publicam avisos para a turma, e a escola, para todos os seus responsáveis.' };
const premissaAbertura = { id: 'P2', text: 'Cada responsável recebe 20 avisos por dia e abre a tela "Avisos" 8 vezes por dia, 30% delas entre 7h e 8h.' };
const premissaDoisAnos = { id: 'P1', text: 'Dois anos depois, com o contrato do estado, a rede tem 2.000 escolas, 2,4 milhões de alunos (1.200 por escola, em média) e 3,5 milhões de responsáveis.' };

export const bancoNaoRelacional = {
  id: 'banco-nao-relacional',
  locale: 'pt-br',
  title: 'Banco não relacional',
  summary: 'Quando outro modelo de dados serve melhor.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Descrever o que uma parte do sistema pergunta ao banco, e com que frequência',
    'Aliviar um banco que passa as 7h gravando',
    'Saber o que a mudança custa quando surge uma pergunta nova',
  ],
  premises: [
    premissaRede,
    premissaAbertura,
    { id: 'P3', text: 'Tudo mora num banco relacional de R$ 2.000 por mês, com os índices certos. A inscrição na excursão grava a vaga e a assinatura do responsável numa transação.' },
  ],
  metrics: [M.cpu7h, M.custo, M.vaga, M.obra],
  steps: [
    {
      id: 'marcas',
      kind: 'problema',
      short: 'Marcas',
      title: 'Mil marcas por segundo às 7h',
      body: [
        'Cada responsável marca como lido cada aviso que recebe, e o professor vê "38 de 45 leram". Às 7h, o banco passa de **85% de CPU**, e a tela de avisos começa a demorar.',
        'As contas: 600 mil responsáveis × 20 avisos = **12 milhões de marcas por dia**. 30% delas entre 7h e 8h: 3.600.000 ÷ 3.600 s = **1.000 gravações por segundo**. As marcas sozinhas respondem por 70% da CPU.',
        'E o volume: um ano de marcas são 12 milhões × 365 ≈ 4,4 bilhões de linhas, ≈500 GB com índices. O índice certo já existe, e as marcas de mais de um ano já saem mês a mês. Nada disso tira uma gravação. E cada uma pesa: com 4,4 bilhões de linhas, o índice não cabe na memória, e cada marca nova mexe no índice em disco.',
      ],
      diff: [
        { op: '+', text: '1.000 marcas por segundo às 7h' },
        { op: '+', text: '≈500 GB de marcas por ano' },
      ],
      hud: { 'cpu-7h': 85, 'custo-bancos': 2000, 'vaga-dupla': 0, 'meses-obra': 0 },
      hudTargets: { 'cpu-7h': 50 },
      scene: {
        add: [
          { id: 'resp', kind: 'pessoas', label: 'Responsáveis', col: 0, row: 1, meta: '1.000 marcas/s' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1 },
          { id: 'banco', kind: 'banco', label: 'Banco relacional', col: 3, row: 1, state: 'sobrecarga', meta: '85% às 7h' },
        ],
        addLinks: [
          { id: 'resp-app', from: 'resp', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco', label: 'tudo' },
        ],
        trace: [
          { link: 'resp-app', kind: 'req', note: 'li o aviso' },
          { link: 'app-banco', kind: 'req', note: 'grava marca' },
          { link: 'app-banco', kind: 'res', reverse: true, note: 'lento' },
        ],
      },
      aprofundar: ['banco-de-dados/19-escolha-do-modelo-de-dados'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Consistência eventual?',
      prompt: 'Se o "38 de 45 leram" do professor viesse de uma cópia do banco até 2 s atrasada, seria um problema?',
      body: ['Uma pergunta de um módulo anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'primario',
          label: 'Sim: essa contagem tem de vir do banco primário, ao vivo',
          consequence: 'A contagem não decide nenhuma escrita. Levá-la ao primário só aumenta a carga dele.',
          hud: {},
        },
        {
          id: 'aceita',
          label: 'Não: um número 2 s atrasado não decide nada',
          consequence: 'Isso: o professor vê 37 em vez de 38 por 2 segundos, e ninguém age com base nisso.',
          hud: {},
        },
        {
          id: 'cache',
          label: 'Depende: melhor guardar a contagem no cache por 1 hora',
          consequence: 'Uma contagem de 1 hora atrás é bem pior que uma de 2 segundos.',
          hud: {},
        },
      ],
      recommended: 'aceita',
      explanation: ['É leitura que não decide escrita: pode vir de uma cópia com segundos de atraso. Guarde isso: as marcas de leitura aceitam alguns segundos de atraso.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'familias',
      kind: 'solucao',
      short: 'Famílias',
      title: 'Bancos que não guardam em tabelas ligadas',
      body: [
        'O banco relacional guarda tabelas ligadas por chave estrangeira e responde quase qualquer pergunta, com transação. É o padrão, e continua sendo.',
        'Existem outras famílias, feitas para um jeito de acessar. O **banco chave-valor** acha um valor pela chave e nada mais, muito rápido. O **banco de documentos** guarda o registro inteiro, com partes que variam de um para outro, e lê tudo junto: a ficha de um aluno com os campos que cada escola pede.',
        'Juntos, são os **bancos não relacionais**. Nenhum deles é "o banco que escala": cada um é ótimo para umas perguntas e ruim para outras.',
      ],
      conceitos: [
        {
          id: 'banco-nao-relacional',
          termo: 'Banco não relacional',
          texto: 'Qualquer banco que não guarda os dados em tabelas ligadas por chave estrangeira. Cada família troca a liberdade de perguntar qualquer coisa por velocidade num jeito de acessar.',
          formas: ['bancos não relacionais', 'não relacional', 'não relacionais'],
        },
        {
          id: 'banco-chave-valor',
          termo: 'Banco chave-valor',
          texto: 'Guarda cada valor sob uma chave e o acha só por ela, muito rápido. Não junta tabelas nem busca por outro campo.',
          formas: ['bancos chave-valor', 'chave-valor'],
        },
        {
          id: 'banco-de-documentos',
          termo: 'Banco de documentos',
          texto: 'Guarda o registro inteiro como um documento, com partes que podem variar de um para outro, e lê tudo junto. Juntar documentos diferentes numa transação é mais limitado que no relacional.',
          formas: ['bancos de documentos'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Trocar de banco por moda custa meses. O que justifica a troca é um número medido que o relacional não atende.' },
      diff: [{ op: '+', text: 'Famílias de banco: chave-valor, documentos e outras' }],
      hud: {},
      scene: {},
      aprofundar: ['banco-de-dados/19-escolha-do-modelo-de-dados', 'banco-de-dados/20-modelagem-nao-relacional'],
      objetivo: 0,
    },
    {
      id: 'onde-marcas',
      kind: 'decisao',
      short: 'Decidir',
      title: 'O que fazer com as marcas?',
      prompt: 'As marcas são 1.000 gravações por segundo às 7h e 70% da CPU de um banco a 85%. O que fazer?',
      body: ['O painel mostra a CPU do banco das escolas às 7h, o custo dos bancos, se a última vaga da excursão pode ir para duas famílias e os meses de obra para mudar.'],
      conceitos: [
        {
          id: 'padrao-de-acesso',
          termo: 'Padrão de acesso',
          texto: 'Quais perguntas uma parte do sistema faz ao banco, com que frequência e por qual chave. É ele que escolhe o tipo de banco, não o tamanho dos dados.',
          formas: ['padrões de acesso'],
        },
        {
          id: 'colunar-largo',
          termo: 'Banco colunar largo',
          texto: 'Espalha muitas gravações por várias máquinas e lê por uma chave e uma faixa dentro dela ("as marcas do aviso 1043"). Não junta tabelas, e a leitura pode ver uma gravação com alguns segundos de atraso.',
          formas: ['colunar largo', 'bancos colunares largos', 'colunares largos'],
        },
      ],
      options: [
        {
          id: 'documentos',
          label: 'Levar o sistema inteiro para um banco de documentos',
          consequence: 'A inscrição na excursão grava a vaga num documento e a assinatura em outro, e o código que contava com a transação precisa ser refeito. Na primeira versão, duas famílias ficam com a última vaga. A CPU fica em ≈40%, o custo vai a ≈R$ 3.500 por mês, e a mudança leva ≈3 meses.',
          hud: { 'cpu-7h': 40, 'custo-bancos': 3500, 'vaga-dupla': 2, 'meses-obra': 3 },
          scene: { update: [{ id: 'banco', label: 'Banco de documentos', state: 'falha', meta: 'vaga dupla' }] },
        },
        {
          id: 'maior',
          label: 'Trocar por uma máquina 3 vezes maior',
          consequence: 'A CPU cai para ≈30%, e o custo vai a ≈R$ 6.500 por mês: o preço cresce mais rápido que a máquina. As marcas seguem chegando a 1.000 por segundo e crescem com cada escola nova, e a próxima máquina 3 vezes maior custa outra vez o triplo.',
          hud: { 'cpu-7h': 30, 'custo-bancos': 6500 },
          scene: { update: [{ id: 'banco', state: 'ok', meta: '3× maior · 30%' }] },
        },
        {
          id: 'outro',
          label: 'Mover só as marcas para outro tipo de banco',
          consequence: 'As marcas vão para um banco que espalha as gravações por 3 máquinas e acha tudo pelo número do aviso. O banco das escolas perde 70% do trabalho: 85% × 0,3 ≈ 25%. Custo: R$ 2.000 + 3 × R$ 300 = R$ 2.900 por mês, e ≈1 mês de obra.',
          hud: { 'cpu-7h': 25, 'custo-bancos': 2900, 'vaga-dupla': 0, 'meses-obra': 1 },
        },
        {
          id: 'replicas',
          label: 'Pôr duas réplicas de leitura',
          consequence: 'Cada marca é uma gravação, e toda gravação chega a todas as cópias: o primário segue a 85%. O custo sobe para R$ 6.000 por mês.',
          hud: { 'cpu-7h': 85, 'custo-bancos': 6000 },
          scene: {
            add: [{ id: 'replicas', kind: 'banco', label: 'Réplicas', col: 3, row: 0, state: 'sobrecarga', meta: 'gravam tudo' }],
            addLinks: [{ id: 'banco-replicas', from: 'banco', to: 'replicas', dashed: true }],
          },
        },
      ],
      recommended: 'outro',
      explanation: [
        'Antes do tipo de banco, o **padrão de acesso** das marcas: gravação em massa às 7h, leitura só pelo número do aviso ("quem leu o 1043"), sem juntar com outra tabela e com alguns segundos de atraso aceitos. Isso descreve um **banco colunar largo**.',
        'Avisos, turmas e inscrições ficam no relacional, com transação e chave estrangeira. Cada dado continua com uma fonte de verdade só: as marcas moram no colunar largo, e nenhuma cópia delas fica no relacional.',
      ],
      diff: [
        { op: '+', text: 'Marcas num banco colunar largo, 3 máquinas' },
        { op: '~', text: 'Banco relacional: ≈25% às 7h' },
      ],
      hud: { 'cpu-7h': 25, 'custo-bancos': 2900, 'vaga-dupla': 0, 'meses-obra': 1 },
      scene: {
        update: [{ id: 'banco', state: 'ok', meta: '25% às 7h' }],
        add: [{ id: 'marcas', kind: 'banco', label: 'Marcas de leitura', col: 3, row: 2, meta: '3 máquinas' }],
        addLinks: [{ id: 'app-marcas', from: 'app', to: 'marcas', label: 'marcas' }],
        trace: [
          { link: 'resp-app', kind: 'req', note: 'li o aviso' },
          { link: 'app-marcas', kind: 'req', note: 'aviso 1043' },
          { link: 'app-banco', kind: 'req', note: 'avisos, turmas' },
        ],
      },
      pratica: { text: 'Bancos colunares largos comuns:', techs: ['Cassandra', 'ScyllaDB', 'Bigtable'] },
      aprofundar: ['banco-de-dados/19-escolha-do-modelo-de-dados', 'banco-de-dados/20-modelagem-nao-relacional'],
      objetivo: 1,
    },
    {
      id: 'pergunta-nova',
      kind: 'tradeoff',
      short: 'Pergunta',
      title: 'A pergunta que ninguém previu',
      body: [
        'Um mês depois, a diretora pede: "quais responsáveis não leram nenhum aviso este mês?". No relacional, seria uma consulta nova. No colunar largo, as marcas estão guardadas pelo número do aviso, e achar um responsável exige ler todas.',
        'A saída é guardar as marcas de novo, agora pelo responsável, e gravar as duas cópias a cada marca. Nesses bancos, a tabela nasce da pergunta: pergunta nova costuma pedir tabela nova e uma cópia dos dados.',
        'Há ainda outras famílias, como o banco de grafo, para caminhos de muitos saltos ("amigo do amigo do amigo"). A conta é sempre a mesma: o que ganho nesse padrão de acesso, e o que perco no resto.',
      ],
      conceitos: [
        {
          id: 'modelar-pela-consulta',
          termo: 'Modelar pela consulta',
          texto: 'Num banco não relacional, cada tabela é desenhada para uma pergunta conhecida. A pergunta nova, que ninguém previu, costuma pedir outra tabela e copiar os dados para ela.',
        },
      ],
      callout: { tone: 'ideia', text: 'Antes de mover uma parte, liste as perguntas que ela responde hoje e as que podem vir. Muitas perguntas imprevisíveis seguram a parte no relacional.' },
      diff: [{ op: '+', text: 'Marcas guardadas por aviso e por responsável' }],
      hud: {},
      scene: {
        update: [{ id: 'marcas', parts: ['por aviso', 'por responsável'] }],
        trace: [
          { link: 'app-marcas', kind: 'req', note: 'grava 2 cópias' },
        ],
      },
      aprofundar: ['banco-de-dados/20-modelagem-nao-relacional'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma loja de roupas do bairro recebe 2 pedidos por minuto. O sócio quer trocar o banco relacional por um banco de documentos "porque escala". O que você responde?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'trocar',
          label: 'Trocar já, para não sofrer quando a loja crescer',
          consequence: 'São meses de obra para um volume que uma máquina pequena atende com folga, e a loja perde transação e consultas livres.',
          hud: {},
        },
        {
          id: 'fica',
          label: 'Ficar no relacional até um número pedir outra coisa',
          consequence: 'Isso: 2 pedidos por minuto não pedem nada. Se as peças têm atributos que variam (tamanho, tecido), uma coluna em que cada peça guarda os próprios atributos (JSON), no próprio relacional, resolve.',
          hud: {},
        },
        {
          id: 'dois',
          label: 'Pedidos no relacional e uma cópia deles no outro banco',
          consequence: 'Duas fontes para o mesmo dado: cedo ou tarde, discordam, e ninguém pediu a segunda.',
          hud: {},
        },
      ],
      recommended: 'fica',
      explanation: ['Sem padrão de acesso que o relacional não atenda, ele fica. A Aprender Mais só moveu as marcas porque havia um número: 1.000 gravações por segundo e 70% da CPU.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Outro banco só para a parte que pede',
      body: [
        'As marcas de leitura ocupavam 70% da CPU com 1.000 gravações por segundo. Olhando o **padrão de acesso** delas (gravação em massa, leitura só pelo aviso, sem juntar com outra tabela, segundos de atraso aceitos), elas foram para um **banco colunar largo**, e o relacional caiu para ≈25%, por R$ 900 a mais por mês.',
        'Os **bancos não relacionais** (**chave-valor**, **documentos**, colunar largo e outros) servem bem a um jeito de acessar e cobram no resto: nesses bancos se **modela pela consulta**, e a pergunta nova pede tabela nova.',
        'Na próxima lição, dois anos depois, o que ficou no relacional também não cabe numa máquina.',
      ],
      callout: { tone: 'ideia', text: 'O relacional é o padrão. Sai dele só a parte com um número medido que ele não atende.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Cena da lição 2 depois da decisão: 4 máquinas, cada uma com 64 dos 256 pedaços.
const maquinas = (meta: string) => [
  { id: 'm1', kind: 'banco' as const, label: 'Máquina 1', col: 3, row: 0, meta },
  { id: 'm2', kind: 'banco' as const, label: 'Máquina 2', col: 4, row: 0, meta },
  { id: 'm3', kind: 'banco' as const, label: 'Máquina 3', col: 3, row: 2, meta },
  { id: 'm4', kind: 'banco' as const, label: 'Máquina 4', col: 4, row: 2, meta },
];
const ligaMaquinas = ['m1', 'm2', 'm3', 'm4'].map((m) => ({ id: `app-${m}`, from: 'app', to: m }));

export const dividirOsDados = {
  id: 'dividir-os-dados',
  locale: 'pt-br',
  title: 'Dividir os dados',
  summary: 'Quando um banco não cabe numa máquina.',
  minutes: 12,
  formato: 'licao',
  modulo,
  objetivos: [
    'Reconhecer quando o gargalo é gravação e volume, e não leitura',
    'Escolher a coluna que decide onde cada linha mora',
    'Somar uma máquina sem mudar todas as linhas de lugar',
  ],
  premises: [
    premissaDoisAnos,
    { id: 'P2', text: 'O banco relacional guarda mensagens entre pais e escola, chamadas e notas. Réplicas, cache e índices já foram feitos, e as marcas de leitura já saíram (lição anterior).' },
    { id: 'P3', text: 'O banco que recebe as escritas aguenta ≈3.700 gravações por segundo. Ele custa R$ 2.000 por mês, e cada máquina nova, o mesmo.' },
  ],
  metrics: [M.maisCheia, M.todos, M.p99Chamada, M.backup, M.linhasMudam],
  steps: [
    {
      id: 'chamada',
      kind: 'problema',
      short: 'Chamada',
      title: 'A chamada das 7h não cabe',
      body: [
        'A primeira aula começa às 7h, e os professores fazem a chamada no app: 2,4 milhões de alunos entre 7h e 7h15, 2.400.000 ÷ 900 s ≈ **2.700 gravações por segundo**. Ao mesmo tempo, 1 milhão de responsáveis mandam 10 mensagens por dia, 20% delas entre 7h e 8h: 2.000.000 ÷ 3.600 s ≈ **560 por segundo**.',
        'Somadas, ≈**3.200 gravações por segundo**, ≈87% do que o primário aguenta. E o volume: 10 milhões de mensagens por dia × 500 B × 365 ≈ 1,8 TB por ano; com chamadas e notas, **4 TB** em dois anos. O backup já leva 10 horas.',
      ],
      diff: [
        { op: '+', text: '≈3.200 gravações por segundo às 7h' },
        { op: '+', text: '4 TB num banco só' },
      ],
      hud: { 'cpu-mais-cheia': 87, 'a-todos': 0, 'p99-chamada': 60, 'backup-horas': 10, 'linhas-mudam': null },
      hudTargets: { 'cpu-mais-cheia': 50 },
      scene: {
        add: [
          { id: 'prof', kind: 'pessoas', label: 'Professores', col: 0, row: 1, meta: 'chamada às 7h' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1 },
          { id: 'banco', kind: 'banco', label: 'Primário', col: 3, row: 1, state: 'sobrecarga', meta: '4 TB · 87%' },
        ],
        addLinks: [
          { id: 'prof-app', from: 'prof', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco', label: 'escritas' },
        ],
        trace: [
          { link: 'prof-app', kind: 'req', note: 'chamada da 5B' },
          { link: 'app-banco', kind: 'req', note: '3.200/s' },
          { link: 'app-banco', kind: 'res', reverse: true, note: 'lento' },
        ],
      },
      aprofundar: ['banco-de-dados/18-sharding'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'As marcas já estão no banco colunar largo. O que ficou no relacional cresce 2 TB por ano e grava 3.200 vezes por segundo. Levar tudo para lá também?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'levar',
          label: 'Sim: ele espalha as gravações por várias máquinas',
          consequence: 'Mensagens, notas e chamadas são lidas de muitos jeitos (por turma, por aluno, por mês) e usam transação. Cada pergunta nova pediria tabela nova.',
          hud: {},
        },
        {
          id: 'medir',
          label: 'Antes, ver se o gargalo é leitura ou gravação',
          consequence: 'Isso: leitura demais se resolve com réplica. Aqui o gargalo é gravação e volume, e o padrão de acesso ainda é o do relacional.',
          hud: {},
        },
        {
          id: 'replicas',
          label: 'Não: mais réplicas resolvem',
          consequence: 'Réplica repete cada gravação. Com 3.200 por segundo, mais cópias não aliviam o primário.',
          hud: {},
        },
      ],
      recommended: 'medir',
      explanation: ['Muda de banco quem tem outro padrão de acesso. Mensagens, notas e chamadas continuam com perguntas de relacional; o problema delas é caber numa máquina só.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'pedacos',
      kind: 'solucao',
      short: 'Pedaços',
      title: 'Cada máquina com uma parte das linhas',
      body: [
        'Quando o banco não cabe numa máquina, divide-se: cada máquina guarda uma parte das linhas, com as suas réplicas, e recebe só as gravações dessa parte. Cada parte se chama **shard**.',
        'O encurtador do módulo 1 deixou "dividir o banco" no estacionamento, com o gatilho do disco a 70%. Aqui o gatilho disparou: o disco passou de 70%, com 4 TB, e a gravação chegou a 87%. A pergunta difícil não é dividir: é por qual coluna.',
      ],
      conceitos: [
        {
          id: 'shard',
          termo: 'Shard',
          texto: 'Cada pedaço de um banco dividido em vários: guarda uma parte das linhas, com as suas réplicas, e recebe só as gravações dessa parte. Dividir é fácil de desenhar e difícil de operar.',
          formas: ['shards'],
        },
      ],
      diff: [{ op: '+', text: 'Dividir as linhas entre 4 máquinas' }],
      hud: {},
      scene: {
        trace: [
          { link: 'app-banco', kind: 'req', note: 'onde mora?' },
        ],
      },
      aprofundar: ['banco-de-dados/18-sharding', 'banco-de-dados/16-particionamento'],
      objetivo: 0,
    },
    {
      id: 'coluna',
      kind: 'decisao',
      short: 'Coluna',
      title: 'Por qual coluna dividir?',
      prompt: 'Mensagens, chamadas e notas somam 4 TB e ≈3.200 gravações por segundo às 7h. Por qual coluna dividir entre 4 máquinas?',
      body: [
        'Quase toda consulta é "a chamada da turma 5B hoje", "as notas do aluno Davi no bimestre" ou "as mensagens da escola Rio Verde neste mês". A secretaria também tira relatórios por cidade.',
        'O painel mostra a CPU da máquina de banco mais cheia, as consultas que perguntam a todos os pedaços, a latência p99 da chamada e o tempo do backup.',
      ],
      conceitos: [
        {
          id: 'chave-de-shard',
          termo: 'Chave do shard',
          texto: 'A coluna que decide em qual shard cada linha mora. Boa chave aparece em quase toda consulta, tem muitos valores e não muda com o tempo.',
          formas: ['chaves do shard', 'chave de shard'],
        },
        {
          id: 'shard-quente',
          termo: 'Shard quente',
          texto: 'Um shard com muito mais carga que os outros: ele satura enquanto os vizinhos ficam ociosos, e somar máquina não ajuda.',
          formas: ['shards quentes'],
        },
      ],
      options: [
        {
          id: 'mes',
          label: 'Pelo mês de criação do registro',
          consequence: 'Toda gravação de hoje cai no pedaço deste mês, numa máquina só: ela vai a 95%, e as outras três guardam meses antigos, paradas.',
          hud: { 'cpu-mais-cheia': 95, 'a-todos': 1, 'backup-horas': 2.5 },
          scene: {
            remove: ['banco'],
            add: maquinas('meses antigos').map((m) => (m.id === 'm1' ? { ...m, state: 'sobrecarga' as const, meta: 'este mês · 95%' } : m)),
            addLinks: ligaMaquinas,
          },
        },
        {
          id: 'escola',
          label: 'Pela escola de cada registro',
          consequence: 'As 2.000 escolas ficam em 256 pedaços, ≈8 por pedaço, 64 pedaços por máquina. Cada máquina recebe ≈1/4 das gravações: 87% ÷ 4 ≈ 22%, ≈25% com a leitura. A chamada da 5B vai a um pedaço só; só os relatórios por cidade perguntam a todos os pedaços (≈1% das consultas).',
          hud: { 'cpu-mais-cheia': 25, 'a-todos': 1, 'p99-chamada': 60, 'backup-horas': 2.5 },
        },
        {
          id: 'cidade',
          label: 'Pela cidade da escola',
          consequence: 'A capital tem 40% das escolas e fica inteira numa máquina: 87% × 0,4 ≈ 35% de CPU, o dobro das outras. E, quando ela crescer, não se divide mais, porque a cidade é uma só.',
          hud: { 'cpu-mais-cheia': 35, 'a-todos': 0, 'backup-horas': 4 },
          scene: {
            remove: ['banco'],
            add: maquinas('interior').map((m) => (m.id === 'm1' ? { ...m, state: 'sobrecarga' as const, meta: 'capital · 35%' } : m)),
            addLinks: ligaMaquinas,
          },
        },
        {
          id: 'numero',
          label: 'Pelo número do registro, embaralhado',
          consequence: 'As gravações se espalham bem (≈25% em cada máquina). Mas "a chamada da 5B" não sabe onde estão os registros da turma e pergunta aos 256 pedaços: p99 de 60 para ≈900 ms.',
          hud: { 'cpu-mais-cheia': 25, 'a-todos': 90, 'p99-chamada': 900, 'backup-horas': 2.5 },
          scene: {
            remove: ['banco'],
            add: maquinas('pergunta a todos'),
            addLinks: ligaMaquinas,
          },
        },
      ],
      recommended: 'escola',
      explanation: [
        'A escola é a **chave do shard**: está em quase toda consulta, tem 2.000 valores e não muda. É a mesma ideia da chave de partição da fila, no módulo 10: a chave decide a parte, e o que tem a mesma chave fica junto.',
        'O mês e a cidade criam um **shard quente**: um pedaço recebe quase tudo, e os outros ficam parados. O número embaralhado espalha bem, mas separa o que é consultado junto.',
      ],
      diff: [
        { op: '+', text: '256 pedaços pela escola, 64 por máquina' },
        { op: '~', text: 'Máquina mais cheia: ≈25%' },
      ],
      hud: { 'cpu-mais-cheia': 25, 'a-todos': 1, 'p99-chamada': 60, 'backup-horas': 2.5 },
      scene: {
        remove: ['banco'],
        add: maquinas('64 pedaços'),
        addLinks: ligaMaquinas,
        trace: [
          { link: 'prof-app', kind: 'req', note: 'chamada da 5B' },
          { link: 'app-m3', kind: 'req', note: 'escola Rio Verde' },
          { link: 'app-m3', kind: 'res', reverse: true },
        ],
      },
      aprofundar: ['banco-de-dados/18-sharding'],
      objetivo: 1,
    },
    {
      id: 'o-que-perde',
      kind: 'tradeoff',
      short: 'Perde',
      title: 'O que deixa de funcionar',
      body: [
        'A secretaria da rede pede "alunos com mais de 10 faltas no mês, em todas as escolas". A pergunta não traz uma escola: o App pergunta aos 256 pedaços e junta as respostas. É raro (≈1% das consultas) e vai para um relatório da madrugada.',
        'Transação e chave estrangeira não atravessam pedaços. Por isso tudo de uma escola mora junto: a turma, os alunos, as chamadas e as mensagens. Uma operação que mexe em duas escolas, como transferir um aluno, vira dois passos, e o sistema tem de aguentar o meio do caminho.',
      ],
      conceitos: [
        {
          id: 'consulta-em-todos-os-shards',
          termo: 'Consulta em todos os shards',
          texto: 'Quando o filtro não traz a chave do shard, a pergunta vai a todos os pedaços e as respostas são juntadas. Fica lenta e cara à medida que os pedaços crescem.',
          formas: ['consultas em todos os shards'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Escolha a chave do shard pelas consultas mais frequentes. A consulta rara pode ir a todos os pedaços; a de toda manhã, não.' },
      diff: [{ op: '+', text: 'Relatório da rede: pergunta aos 256 pedaços' }],
      hud: { 'a-todos': 1 },
      scene: {
        trace: [
          { link: 'app-m1', kind: 'req', note: 'faltas?' },
          { link: 'app-m2', kind: 'req', note: 'faltas?' },
          { link: 'app-m3', kind: 'req', note: 'faltas?' },
          { link: 'app-m4', kind: 'req', note: 'faltas?' },
        ],
      },
      aprofundar: ['banco-de-dados/18-sharding'],
      objetivo: 1,
    },
    {
      id: 'mapa',
      kind: 'solucao',
      short: 'Mapa',
      title: 'Pedaços fixos e um mapa',
      body: [
        'Por que 256 pedaços em 4 máquinas, e não 4 pedaços? Se a máquina saísse direto de uma conta com o número de máquinas, somar a 5ª mudaria de lugar a maioria das linhas.',
        'Com 256 pedaços fixos, cada escola mora sempre no mesmo pedaço, e uma tabela pequena diz em que máquina está cada pedaço. Para somar a 5ª, movem-se ≈51 pedaços inteiros (256 ÷ 5) e muda-se o mapa: 20% das linhas, sem reclassificar nenhuma.',
        'O mapa também resolve o pedaço pesado: a escola técnica de 12.000 alunos (10 vezes a média) deixa o pedaço dela ≈2,2 vezes mais cheio que os outros, e uma linha do mapa pode levá-lo para uma máquina só dele.',
      ],
      conceitos: [
        {
          id: 'shard-logico',
          termo: 'Shard lógico e mapa de shards',
          texto: 'Muitos shards fixos (aqui, 256) espalhados por poucas máquinas, e um mapa que diz em que máquina está cada um. Para crescer, move-se um shard inteiro e atualiza-se o mapa.',
          formas: ['shard lógico', 'shards lógicos', 'mapa de shards', 'mapa dos shards'],
        },
      ],
      diff: [
        { op: '+', text: 'Mapa: pedaço → máquina' },
        { op: '+', text: 'Somar a 5ª: ≈51 pedaços mudam (20%)' },
      ],
      hud: { 'linhas-mudam': 20 },
      scene: {
        add: [{ id: 'mapa', kind: 'banco', label: 'Mapa de pedaços', col: 1, row: 0, meta: '256 → 4 máquinas' }],
        addLinks: [{ id: 'app-mapa', from: 'app', to: 'mapa' }],
        trace: [
          { link: 'app-mapa', kind: 'req', note: 'pedaço 17?' },
          { link: 'app-mapa', kind: 'res', reverse: true, note: 'máquina 2' },
          { link: 'app-m2', kind: 'req' },
        ],
      },
      pratica: { text: 'Onde isso aparece na prática:', techs: ['Vitess (MySQL dividido)', 'Citus (PostgreSQL dividido)', 'bancos SQL distribuídos, que dividem sozinhos'] },
      aprofundar: ['banco-de-dados/18-sharding'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Num sistema de agenda para 5.000 clínicas, quase toda consulta é "da clínica X". Uma clínica grande tem 20 vezes o movimento da média. Por onde dividir?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'data',
          label: 'Pela data marcada da consulta, mês a mês',
          consequence: 'Toda marcação nova cai no pedaço do mês, e as máquinas dos meses passados ficam paradas.',
          hud: {},
        },
        {
          id: 'clinica',
          label: 'Pela clínica; a muito grande à parte',
          consequence: 'Isso: "da clínica X" vai a um pedaço só, e o mapa põe a clínica grande num pedaço e numa máquina só dela.',
          hud: {},
        },
        {
          id: 'paciente',
          label: 'Pelo número de cada paciente, embaralhado',
          consequence: 'Espalha bem, mas a agenda da clínica pergunta a todos os pedaços a cada abertura.',
          hud: {},
        },
      ],
      recommended: 'clinica',
      explanation: ['A chave do shard é a que está em quase toda consulta. O cliente muito maior que a média vira um shard quente; o mapa o leva para uma máquina própria.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Dividir pela coluna que as consultas trazem',
      body: [
        'Réplica não alivia gravação. Com 3.200 gravações por segundo e 4 TB, o banco foi dividido em **shards**, pela escola: a **chave do shard** que está em quase toda consulta. O mês e a cidade fariam um **shard quente**.',
        'O que não traz a escola vira uma **consulta em todos os shards**, aceitável só quando é rara. E 256 pedaços fixos com um mapa (o **shard lógico e o mapa de shards**) deixam somar máquina movendo pedaços inteiros: 20% das linhas, não quase todas.',
        'Na próxima lição, a mesma pergunta no cache: somar uma máquina sem mudar tudo de lugar.',
      ],
      callout: { tone: 'ideia', text: 'Antes de dividir, escreva as cinco consultas mais frequentes. A coluna que aparece em todas é a candidata a chave.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const hashConsistente = {
  id: 'hash-consistente',
  locale: 'pt-br',
  title: 'Hash consistente',
  summary: 'Adicionar uma máquina sem mudar tudo de lugar.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Explicar por que somar uma máquina ao cache pode esvaziá-lo',
    'Escolher a máquina de cada chave num cache cujas máquinas entram e saem',
    'Comparar com o jeito de crescer do banco dividido',
  ],
  premises: [
    premissaDoisAnos,
    { id: 'P2', text: 'Um cache de 10 máquinas guarda o perfil e as turmas de cada responsável e acerta 95% das leituras; as faltas vão ao banco das escolas.' },
    { id: 'P3', text: 'Às 7h, a CPU das máquinas de cache passa de 80%, e a equipe decide somar a 11ª.' },
  ],
  metrics: [M.chavesMudam, M.acerto, M.leiturasBanco, M.parteMaior],
  steps: [
    {
      id: 'onze',
      kind: 'problema',
      short: '11ª',
      title: 'A 11ª máquina esvaziou o cache',
      body: [
        'Para saber onde mora a chave "responsável 48213", o App a transforma num número embaralhado, sempre o mesmo para a mesma chave: um **hash para distribuir**. Depois divide esse número por 10 e usa o resto, de 0 a 9, como a máquina: é **distribuir pelo resto da divisão**.',
        'Às 7h10, a 11ª máquina entra, e a conta passa a dividir por 11. A chave só fica onde estava se o resto por 10 e por 11 for igual: ≈1 em 11. **91% das chaves mudam de máquina**, e na máquina nova elas ainda não estão.',
        'O acerto cai de 95% para 95% × 9% ≈ **9%**. As faltas vão de 5% para 91% das leituras: o banco recebe 91 ÷ 5 ≈ **18 vezes** o normal. É uma avalanche no cache, como no módulo 12: quase todas as chaves faltam de uma vez.',
      ],
      conceitos: [
        {
          id: 'hash-para-distribuir',
          termo: 'Hash para distribuir',
          texto: 'Uma conta que transforma a chave num número embaralhado, sempre o mesmo para a mesma chave e espalhado por igual. É a ideia do hash que o encurtador cogitou para gerar códigos, usada aqui para escolher a máquina.',
        },
        {
          id: 'resto-da-divisao',
          termo: 'Distribuir pelo resto da divisão',
          texto: 'Dividir o número embaralhado pelo total de máquinas e usar o resto como a máquina. Espalha bem; mas, quando o total muda, o resto muda para quase toda chave.',
          formas: ['resto da divisão'],
        },
      ],
      diff: [
        { op: '+', text: '11ª máquina de cache às 7h10' },
        { op: '~', text: '91% das chaves mudam de lugar' },
      ],
      hud: { 'chaves-mudam': 91, 'acerto-cache': 9, 'leituras-banco': 18, 'parte-maior': 9 },
      hudTargets: { 'chaves-mudam': 10, 'acerto-cache': 80 },
      scene: {
        add: [
          { id: 'resp', kind: 'pessoas', label: 'Responsáveis', col: 0, row: 1, meta: '7h10' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1 },
          { id: 'cache', kind: 'cache', label: 'Cache', col: 3, row: 0, state: 'falha', meta: 'acerto 9%' },
          { id: 'banco', kind: 'banco', label: 'Banco das escolas', col: 3, row: 2, state: 'sobrecarga', meta: '18× leituras' },
        ],
        addLinks: [
          { id: 'resp-app', from: 'resp', to: 'app' },
          { id: 'app-cache', from: 'app', to: 'cache', label: 'resto por 11' },
          { id: 'app-banco', from: 'app', to: 'banco', label: 'faltas' },
        ],
        trace: [
          { link: 'resp-app', kind: 'req', note: 'abrir avisos' },
          { link: 'app-cache', kind: 'falha', note: 'não está aqui' },
          { link: 'app-banco', kind: 'req', note: 'busca no banco' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'A escola técnica, com 12.000 alunos, deixa o pedaço dela ≈2,2 vezes mais cheio que os outros. O que fazer?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'mover',
          label: 'Levar esse pedaço para uma máquina só dele',
          consequence: 'Isso: move-se um pedaço inteiro e muda-se uma linha do mapa.',
          hud: {},
        },
        {
          id: 'chave',
          label: 'Trocar a chave do shard pelo número do aluno',
          consequence: 'A chamada da turma passaria a perguntar a todos os pedaços, e os 4 TB mudariam de lugar.',
          hud: {},
        },
        {
          id: 'dobrar',
          label: 'Dobrar o tamanho das 4 máquinas',
          consequence: 'Paga-se o dobro em todas para aliviar um pedaço só, que continua 2,2 vezes mais cheio.',
          hud: {},
        },
      ],
      recommended: 'mover',
      explanation: ['O pedaço pesado é um shard quente pequeno: o mapa resolve movendo-o, sem mexer na chave nem nas outras 255 partes.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'escolher',
      kind: 'decisao',
      short: 'Escolher',
      title: 'Como escolher a máquina de cada chave?',
      prompt: 'Somar ou perder uma máquina de cache vai acontecer de novo, às vezes às 7h. Como escolher a máquina de cada chave?',
      body: ['O painel mostra as chaves que mudam de máquina, o acerto do cache nos minutos seguintes, as leituras no banco em vezes o normal e a parte das chaves na máquina de cache mais cheia.'],
      conceitos: [
        {
          id: 'hash-consistente',
          termo: 'Hash consistente',
          texto: 'Máquinas e chaves viram pontos no mesmo círculo, pelo mesmo hash, e cada chave mora no próximo ponto de máquina no sentido do relógio. Somar ou tirar uma máquina só mexe nas chaves vizinhas dela.',
          formas: ['hashing consistente'],
        },
        {
          id: 'pontos-virtuais',
          termo: 'Pontos virtuais',
          texto: 'Cada máquina aparece muitas vezes no círculo (aqui, 100). A divisão fica equilibrada: a máquina mais cheia fica perto de 1,3 vez a média, contra mais de 2 vezes com um ponto só. E as chaves de quem cai se espalham por todas as outras.',
          formas: ['ponto virtual'],
        },
      ],
      options: [
        {
          id: 'madrugada',
          label: 'Manter o resto da divisão e só somar de madrugada',
          consequence: 'De madrugada, a troca passa quase sem ninguém ver. Mas uma máquina que cai às 7h muda a conta de 11 para 10, e 91% das chaves mudam de novo: acerto ≈9%, banco 18 vezes o normal.',
          hud: { 'chaves-mudam': 91, 'acerto-cache': 9, 'leituras-banco': 18, 'parte-maior': 9 },
          scene: { update: [{ id: 'cache', meta: 'cai uma: 91% mudam' }] },
        },
        {
          id: 'um-ponto',
          label: 'Um círculo com um ponto por máquina',
          consequence: 'Só ≈9% das chaves mudam. Mas 11 pontos soltos dividem o círculo em arcos desiguais: uma máquina fica com ≈25% das chaves e satura. E, se ela cai, toda a parte dela vai para a vizinha.',
          hud: { 'chaves-mudam': 9, 'acerto-cache': 86, 'leituras-banco': 2.8, 'parte-maior': 25 },
          scene: { update: [{ id: 'cache', state: 'sobrecarga', meta: 'uma com 25%' }] },
        },
        {
          id: 'cem-pontos',
          label: 'Um círculo com 100 pontos por máquina',
          consequence: 'Cada máquina vira 100 pontos num círculo, e a chave vai ao próximo ponto. A 11ª assume só as chaves logo antes dos pontos dela: ≈9% mudam. O acerto cai para 95% × 91% ≈ 86% por alguns minutos, e o banco recebe 14 ÷ 5 ≈ 2,8 vezes o normal.',
          hud: { 'chaves-mudam': 9, 'acerto-cache': 86, 'leituras-banco': 2.8, 'parte-maior': 12 },
        },
        {
          id: 'uma-grande',
          label: 'Uma máquina de cache só, bem maior',
          consequence: 'Nada muda de lugar, e ela guarda 100% das chaves. No dia em que ela cai ou reinicia, o acerto vai a 0%, e o banco recebe 100 ÷ 5 = 20 vezes o normal.',
          hud: { 'chaves-mudam': 0, 'acerto-cache': 95, 'leituras-banco': 1, 'parte-maior': 100 },
          scene: { update: [{ id: 'cache', state: 'ok', label: 'Cache (1 máquina)', meta: 'se cai: 0%' }] },
        },
      ],
      recommended: 'cem-pontos',
      explanation: [
        'Com **hash consistente**, máquinas e chaves estão no mesmo círculo, e somar uma máquina só tira chaves das vizinhas dela: ≈1 em 11, as que ela assume. A conta não depende do total de máquinas.',
        'Com **pontos virtuais**, cada máquina aparece 100 vezes. A parte de cada uma fica perto de 1/11, e a máquina que cai espalha as chaves dela pelas outras 10, em vez de dobrar a carga de uma só.',
      ],
      diff: [
        { op: '~', text: 'Cache: círculo com 100 pontos por máquina' },
        { op: '~', text: 'Somar a 11ª: ≈9% das chaves mudam' },
      ],
      hud: { 'chaves-mudam': 9, 'acerto-cache': 86, 'leituras-banco': 2.8, 'parte-maior': 12 },
      scene: {
        update: [
          { id: 'cache', state: 'ok', meta: '11 × 100 pontos' },
          { id: 'banco', state: 'ok', meta: '2,8× leituras' },
        ],
        trace: [
          { link: 'resp-app', kind: 'req', note: 'abrir avisos' },
          { link: 'app-cache', kind: 'hit', note: 'próximo ponto' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves'],
      objetivo: 1,
    },
    {
      id: 'circulo-ou-mapa',
      kind: 'tradeoff',
      short: 'Ou mapa',
      title: 'Círculo para o cache, mapa para o banco',
      body: [
        'Os 256 pedaços com mapa, da lição anterior, são a mesma ideia: mudar pouco quando o número de máquinas muda. Num banco dividido, o mapa costuma vencer: mover dado guardado é lento e precisa ser exato, e o mapa diz o que está onde, pedaço por pedaço. Alguns bancos, como os colunares largos, usam o próprio círculo.',
        'No cache, as máquinas entram e saem, e o que se perde pode ser buscado de novo no banco. O círculo basta, e ninguém precisa manter um mapa.',
        'Um limite das duas: o hash espalha chaves, não acessos. Uma chave que todo mundo lê, a chave quente do módulo 12, continua numa máquina só, com ou sem círculo.',
      ],
      callout: { tone: 'cuidado', text: 'Somar máquina com o resto da divisão é seguro só se perder o cache inteiro for aceitável. Raramente é, às 7h.' },
      diff: [{ op: '+', text: 'Banco: pedaços fixos e mapa · cache: círculo' }],
      hud: {},
      scene: {},
      pratica: { text: 'Onde isso aparece na prática:', techs: ['clientes de Memcached com hash consistente', 'Cassandra (círculo com pontos virtuais)', 'Redis Cluster (16.384 pedaços fixos)'] },
      aprofundar: ['escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves', 'banco-de-dados/18-sharding'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um site de fotos guarda as miniaturas num cache de 8 máquinas e vai somar 2 para o Natal, sem parar o site. Como escolher a máquina de cada miniatura?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'resto',
          label: 'Manter o resto da divisão pelo total de máquinas',
          consequence: 'De 8 para 10, só fica no lugar a miniatura cujo resto por 8 e por 10 coincide: ≈1 em 5. O banco de fotos recebe quase tudo de uma vez.',
          hud: {},
        },
        {
          id: 'circulo',
          label: 'Num círculo, com muitos pontos por máquina',
          consequence: 'Isso: as duas novas assumem ≈2 em 10 miniaturas, e o resto fica onde está.',
          hud: {},
        },
        {
          id: 'esvaziar',
          label: 'Somar as 2 máquinas e esvaziar o cache inteiro',
          consequence: 'É a mesma falta em massa, só que de propósito.',
          hud: {},
        },
      ],
      recommended: 'circulo',
      explanation: ['Cache que cresce ou perde máquina pede hash consistente com pontos virtuais: só muda de lugar o que a máquina nova assume.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Somar uma máquina e mudar pouco',
      body: [
        'O **hash para distribuir** espalha as chaves, mas **distribuir pelo resto da divisão** muda quase todas de lugar quando o total de máquinas muda: 91% às 7h10, e o banco com 18 vezes as leituras.',
        'O **hash consistente** põe máquinas e chaves num círculo, e somar uma máquina só move ≈9%. Os **pontos virtuais** deixam a divisão equilibrada e espalham a parte de quem cai. Para o banco dividido, o mapa de pedaços faz o mesmo papel.',
        'Na próxima lição, de volta à tela "Avisos": 2.300 aberturas por segundo, cada uma juntando 5 fontes.',
      ],
      callout: { tone: 'ideia', text: 'Pergunte sempre: se o número de máquinas mudar, quantas chaves mudam de lugar?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const montarOFeedNaEscrita = {
  id: 'montar-o-feed-na-escrita',
  locale: 'pt-br',
  title: 'Montar o feed na escrita',
  summary: 'Pagar o custo ao publicar, não ao ler.',
  minutes: 12,
  formato: 'licao',
  modulo,
  objetivos: [
    'Abrir a tela de avisos depressa às 7h',
    'Contar o que cada jeito de montar a tela custa, e para quem',
    'Decidir o que guardar na lista de cada pessoa, e quanto',
  ],
  premises: [
    { ...premissaDoisAnos, text: premissaDoisAnos.text + ' Cada responsável abre a tela "Avisos" 8 vezes por dia, 30% delas entre 7h e 8h.' },
    { id: 'P2', text: 'A tela junta os avisos das turmas dos filhos, da escola e das atividades extras: 5 fontes em média, cada uma uma consulta ao banco das escolas.' },
    { id: 'P3', text: 'Cada responsável recebe 20 avisos por dia, publicados entre 7h e 17h. Um aviso da escola vai, em média, a 3.500.000 ÷ 2.000 = 1.750 responsáveis.' },
  ],
  metrics: [M.p99Avisos, M.consultas, M.gravacoes, M.espera, M.avisoErrado, M.custoExtra],
  steps: [
    {
      id: 'abrir',
      kind: 'problema',
      short: 'Abrir',
      title: 'Cinco consultas a cada abertura',
      body: [
        'A tela "Avisos" é o **feed** de cada responsável: a lista de novidades, da mais nova para a mais velha. Hoje, cada abertura busca as 5 fontes e junta os avisos na hora: o feed é **montado na leitura**.',
        'As contas: 3,5 milhões × 8 aberturas = 28 milhões por dia; 30% em 1 h: 8.400.000 ÷ 3.600 s ≈ **2.300 aberturas por segundo** (2.333), × 5 fontes ≈ **11.700 consultas por segundo**. E cada abertura espera a fonte mais lenta: p99 de **350 ms** às 7h.',
      ],
      conceitos: [
        {
          id: 'montar-na-leitura',
          termo: 'Montar na leitura',
          texto: 'Montar o feed a cada abertura: buscar as fontes de quem lê e juntar os itens na hora. Publicar é barato; ler custa uma consulta por fonte e espera a mais lenta.',
          formas: ['montado na leitura', 'montada na leitura'],
        },
      ],
      diff: [
        { op: '+', text: '≈2.300 aberturas por segundo às 7h' },
        { op: '+', text: '≈11.700 consultas por segundo' },
      ],
      hud: { 'p99-avisos': 350, 'consultas-7h': 11700, 'gravacoes-listas': 0, 'espera-publicar': 0.1, 'aviso-errado': 0, 'custo-extra': 0 },
      hudTargets: { 'p99-avisos': 100 },
      scene: {
        add: [
          { id: 'resp', kind: 'pessoas', label: 'Responsáveis', col: 0, row: 1, meta: '2.300 aberturas/s' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1 },
          { id: 'banco', kind: 'banco', label: 'Banco das escolas', col: 3, row: 1, meta: '11.700 consultas/s' },
        ],
        addLinks: [
          { id: 'resp-app', from: 'resp', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco', label: '5 fontes' },
        ],
        trace: [
          { link: 'resp-app', kind: 'req', note: 'abrir avisos' },
          { link: 'app-banco', kind: 'req', note: '5 consultas' },
          { link: 'app-banco', kind: 'res', reverse: true, note: 'a mais lenta' },
          { link: 'resp-app', kind: 'res', reverse: true, note: '350 ms' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/30-feed-e-timeline'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'O cache de perfis vai de 11 para 12 máquinas, no círculo com 100 pontos por máquina. Quantas chaves mudam de máquina?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'quase',
          label: '≈11 em 12: a conta muda para a grande maioria das chaves',
          consequence: 'Isso aconteceria com o resto da divisão, não com o círculo.',
          hud: {},
        },
        {
          id: 'poucas',
          label: '≈1 em 12: só as que a máquina nova assume',
          consequence: 'Isso: a 12ª pega um pedacinho antes de cada um dos seus 100 pontos, de todas as outras um pouco.',
          hud: {},
        },
        {
          id: 'vizinha',
          label: 'As de uma máquina vizinha, que passam inteiras',
          consequence: 'Com 100 pontos por máquina, a nova tem vizinhas por todo o círculo, e cada uma cede um pouco.',
          hud: {},
        },
      ],
      recommended: 'poucas',
      explanation: ['No círculo, a máquina nova só assume as chaves que ficam logo antes dos pontos dela: ≈1 em 12, tiradas um pouco de cada outra máquina.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'montar',
      kind: 'decisao',
      short: 'Montar',
      title: 'Montar a lista quando?',
      prompt: '2.300 responsáveis por segundo abrem "Avisos" às 7h, e cada abertura busca 5 fontes e junta tudo. Como montar a tela?',
      body: ['O painel mostra a latência p99 de abrir os avisos, as consultas no banco, as gravações nas listas, a espera de quem publica um aviso da escola, se alguém vê aviso apagado ou deixa de ver aviso e o custo a mais.'],
      conceitos: [
        {
          id: 'montar-na-escrita',
          termo: 'Montar na escrita',
          texto: 'Ao publicar, pôr uma entrada na lista de cada leitor, para a abertura só ler a lista. O trabalho passa da leitura para a escrita: uma gravação por leitor, feita em segundo plano.',
          formas: ['montado na escrita', 'montada na escrita'],
        },
        {
          id: 'feed-pronto',
          termo: 'Feed pronto',
          texto: 'A lista guardada de cada leitor, só com os números dos itens, do mais novo para o mais velho. É uma cópia derivada: pode ser apagada e refeita a partir dos itens, que continuam no banco.',
          formas: ['feeds prontos'],
        },
      ],
      options: [
        {
          id: 'replicas',
          label: 'Continuar juntando a cada abertura, com mais réplicas',
          consequence: 'As 11.700 consultas se dividem por mais cópias, mas cada abertura ainda espera a fonte mais lenta: p99 ≈350 ms. E o custo sobe ≈R$ 4.000 por mês.',
          hud: { 'p99-avisos': 350, 'consultas-7h': 11700, 'custo-extra': 4000 },
          scene: {
            add: [{ id: 'replicas', kind: 'banco', label: 'Mais réplicas', col: 3, row: 0, meta: '+R$ 4.000/mês' }],
            addLinks: [{ id: 'app-replicas', from: 'app', to: 'replicas' }],
          },
        },
        {
          id: 'inteiro',
          label: 'Ao publicar, copiar o aviso inteiro em cada lista',
          consequence: 'Abrir fica rápido (≈15 ms), mas são 70 milhões de cópias de ≈2 KB por dia: 140 GB a mais por dia, ≈R$ 5.000 por mês só em disco. E o aviso apagado ou corrigido continua errado nas 1.750 listas que o receberam.',
          hud: { 'p99-avisos': 15, 'consultas-7h': 0, 'gravacoes-listas': 1950, 'aviso-errado': 2, 'custo-extra': 5000 },
          scene: {
            add: [{ id: 'listas', kind: 'cache', label: 'Listas de avisos', col: 4, row: 0, state: 'sobrecarga', meta: '+140 GB/dia' }],
            addLinks: [{ id: 'app-listas', from: 'app', to: 'listas', label: 'abrir' }],
          },
        },
        {
          id: 'numero',
          label: 'Ao publicar, pôr o número do aviso na lista de cada leitor',
          consequence: 'Publicar grava o aviso uma vez e põe uma tarefa na fila; um trabalhador põe o número do aviso na lista de cada responsável que deve recebê-lo. Abrir vira ler uma lista e buscar os avisos de uma vez: p99 ≈20 ms, 2.300 consultas por segundo. O preço: 70 milhões ÷ 36.000 s ≈ 1.950 gravações por segundo nas listas, num cache de 2 máquinas (R$ 800 por mês).',
          hud: { 'p99-avisos': 20, 'consultas-7h': 2300, 'gravacoes-listas': 1950, 'espera-publicar': 0.1, 'aviso-errado': 0, 'custo-extra': 800 },
        },
        {
          id: 'espera',
          label: 'Ao publicar, quem publica espera as listas serem atualizadas',
          consequence: 'Abrir fica rápido, mas o aviso da escola leva 1.750 × 2 ms = 3,5 s para confirmar. E, se o App cai no meio, metade dos pais recebe o aviso e a outra metade, não.',
          hud: { 'p99-avisos': 20, 'consultas-7h': 2300, 'gravacoes-listas': 1950, 'espera-publicar': 3.5, 'aviso-errado': 1, 'custo-extra': 800 },
          scene: {
            add: [{ id: 'listas', kind: 'cache', label: 'Listas de avisos', col: 4, row: 0, meta: '1 por responsável' }],
            addLinks: [{ id: 'app-listas', from: 'app', to: 'listas', label: 'espera 1.750' }],
          },
        },
      ],
      recommended: 'numero',
      explanation: [
        '**Montar na escrita** paga o trabalho uma vez por leitor, ao publicar, em vez de a cada abertura. A lista de cada responsável é o **feed pronto**: só números de avisos, refeita a partir do banco se um dia se perder.',
        'Quem publica não espera: a fila de tarefas monta as listas em segundo plano. Se o aviso publicado já vira um evento num tópico, como no módulo 10, montar as listas é mais uma assinatura desse evento, ao lado da notificação no celular.',
      ],
      diff: [
        { op: '+', text: 'Fila e trabalhador montam as listas' },
        { op: '+', text: 'Listas de avisos: só números, no cache' },
      ],
      hud: { 'p99-avisos': 20, 'consultas-7h': 2300, 'gravacoes-listas': 1950, 'espera-publicar': 0.1, 'aviso-errado': 0, 'custo-extra': 800 },
      scene: {
        update: [{ id: 'banco', meta: '2.300 consultas/s' }],
        add: [
          { id: 'fila', kind: 'fila', label: 'Fila de tarefas', col: 3, row: 2 },
          { id: 'trab', kind: 'servico', label: 'Trabalhador', col: 4, row: 2 },
          { id: 'listas', kind: 'cache', label: 'Listas de avisos', col: 4, row: 0, meta: '1 por responsável' },
        ],
        addLinks: [
          { id: 'app-fila', from: 'app', to: 'fila', label: 'aviso novo' },
          { id: 'fila-trab', from: 'fila', to: 'trab' },
          { id: 'trab-listas', from: 'trab', to: 'listas', label: '1.750 números' },
          { id: 'app-listas', from: 'app', to: 'listas', label: 'abrir' },
        ],
        trace: [
          { link: 'app-fila', kind: 'fila', note: 'aviso 1043' },
          { link: 'fila-trab', kind: 'fila' },
          { link: 'trab-listas', kind: 'req', note: '1.750 listas' },
          { link: 'resp-app', kind: 'req', note: 'abrir avisos' },
          { link: 'app-listas', kind: 'hit', note: '20 números' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/30-feed-e-timeline'],
      objetivo: 1,
    },
    {
      id: 'hidratar',
      kind: 'solucao',
      short: 'Hidratar',
      title: 'Números na lista, avisos na hora',
      body: [
        'Na abertura, o App lê os 20 números mais novos da lista e busca esses avisos de uma vez no banco: é **hidratar o feed**. Se um aviso foi apagado, a busca não o acha, e ele some da tela, mesmo com o número ainda na lista. Se foi corrigido, aparece corrigido.',
        'E se a tarefa rodar duas vezes? A lista guarda o par (responsável, aviso) uma vez só: gravar de novo não duplica, como na lição Idempotência.',
      ],
      conceitos: [
        {
          id: 'hidratar-o-feed',
          termo: 'Hidratar o feed',
          texto: 'Trocar os números do feed pronto pelos itens de verdade na hora de mostrar, buscando-os de uma vez. É aí que se confere se o item ainda existe e se quem lê ainda pode vê-lo. Não é a hidratação da página, do módulo 9: só o nome se parece.',
          formas: ['hidrata o feed'],
        },
      ],
      diff: [{ op: '+', text: 'Abrir: 20 números → 20 avisos numa busca' }],
      hud: {},
      scene: {
        trace: [
          { link: 'app-listas', kind: 'hit', note: '20 números' },
          { link: 'app-banco', kind: 'req', note: 'busca os 20' },
          { link: 'app-banco', kind: 'res', reverse: true, note: '19 (1 apagado)' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/30-feed-e-timeline'],
      objetivo: 2,
    },
    {
      id: 'teto',
      kind: 'tradeoff',
      short: 'Teto',
      title: 'Até onde a lista vai',
      body: [
        'Se cada lista guardasse tudo, cresceria 20 números por dia, para sempre. Guardam-se só os **200 mais recentes**, ≈10 dias de avisos: 200 × 32 B = 6,4 KB por pessoa; 3,5 milhões × 6,4 KB ≈ **22 GB**, que cabem nas 2 máquinas de cache.',
        'Quem rola além dos 200 recebe a parte antiga montada na leitura, direto das fontes: é raro, e pode demorar um pouco mais.',
        'E um aviso para 3,5 milhões de uma vez? A secretaria da rede manda um por semana, e pôr o número em 3,5 milhões de listas leva minutos e atrasa os avisos de todos. Esse fica para o caso do módulo.',
      ],
      conceitos: [
        {
          id: 'teto-do-feed',
          termo: 'Teto do feed',
          texto: 'O número máximo de itens que o feed pronto guarda por pessoa (aqui, 200). Deixa o tamanho previsível; o que passa do teto é buscado na leitura, se alguém pedir.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Montar na escrita multiplica cada publicação pelo número de leitores. Conte as gravações por segundo antes de escolher.' },
      diff: [{ op: '~', text: 'Listas: 200 números por pessoa, ≈22 GB' }],
      hud: {},
      scene: {
        update: [{ id: 'listas', meta: '200 por pessoa' }],
      },
      aprofundar: ['componentes-comuns-de-produto/30-feed-e-timeline'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um app de entregas mostra a cada cliente as promoções dos seus restaurantes favoritos. A tela junta 30 restaurantes por cliente a cada abertura e está lenta. O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'inteira',
          label: 'O restaurante espera gravar a promoção inteira em cada lista',
          consequence: 'Quem lança espera milhares de gravações, e a promoção encerrada continua nas listas.',
          hud: {},
        },
        {
          id: 'tarefa',
          label: 'Uma tarefa põe o número da promoção na lista de cada fã',
          consequence: 'Isso: abrir lê uma lista pronta e busca as promoções pelos números, conferindo se ainda valem.',
          hud: {},
        },
        {
          id: 'cache',
          label: 'Guardar a tela pronta de cada cliente por 1 dia',
          consequence: 'A promoção nova demora até um dia para aparecer.',
          hud: {},
        },
      ],
      recommended: 'tarefa',
      explanation: ['Muita leitura, poucas publicações e leitores conhecidos: montar na escrita, com fila e só números na lista, e hidratar o feed na abertura.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'O trabalho vai para quando se publica',
      body: [
        '**Montar na leitura** custava 11.700 consultas por segundo e 350 ms às 7h. **Montar na escrita** põe o número de cada aviso no **feed pronto** de cada leitor, por uma tarefa na fila: abrir cai para ≈20 ms, por ≈1.950 gravações por segundo nas listas.',
        'Na abertura, **hidratar o feed** troca os números pelos avisos e esconde o apagado. O **teto do feed** guarda só 200 por pessoa, ≈22 GB no total.',
        'Na próxima lição, os avisos espalhados em 256 pedaços precisam de um número que não se repita.',
      ],
      callout: { tone: 'ideia', text: 'Leitura muito mais frequente que publicação? Pague ao publicar, e guarde só números.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const idsQueSeguemOTempo = {
  id: 'ids-que-seguem-o-tempo',
  locale: 'pt-br',
  title: 'IDs que seguem o tempo',
  summary: 'Identificadores únicos e em ordem, gerados em várias máquinas.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Dar a cada aviso um número que não se repita na rede',
    'Saber o que a lista de avisos e o cursor esperam desse número',
    'Saber o que esse número promete, e o que não promete',
  ],
  premises: [
    { id: 'P1', text: 'Depois da divisão (lição Dividir os dados), avisos e mensagens moram em 256 pedaços, e cada pedaço os numera com o próprio contador, como fazia o banco único.' },
    { id: 'P2', text: 'São ≈11 milhões de avisos e mensagens por dia, ≈130 por segundo, criados em 20 instâncias do App.' },
    { id: 'P3', text: 'A lista de avisos vai do mais novo para o mais velho e pagina com o cursor do módulo 8.' },
  ],
  metrics: [M.repetidos, M.gerar, M.depende, M.ordem, M.disco],
  steps: [
    {
      id: 'repetido',
      kind: 'problema',
      short: 'Repetido',
      title: 'O aviso 1043 existe 256 vezes',
      body: [
        'Cada um dos 256 pedaços conta os seus avisos: 1, 2, 3… O aviso 1043 existe em 256 lugares. Um pai abre o link "aviso 1043" que recebeu da escola Rio Verde e cai num aviso da escola Monte Azul.',
        'A lista pronta da lição anterior guarda só "1043": na hora de hidratar o feed, o App não sabe de qual dos 256 pedaços buscar, e às vezes busca o aviso de outra escola.',
        'E a lista de quem tem filhos em duas escolas mistura dois contadores que não têm nada a ver um com o outro: o número já não diz o que é mais novo.',
      ],
      diff: [{ op: '+', text: 'Aviso 1043 em 256 pedaços' }],
      hud: { 'numero-repetido': 2, 'espera-numero': 0, 'peca-unica': 0, 'ordem-numero': 1, 'disco-indice': 0 },
      hudTargets: { 'numero-repetido': 0 },
      scene: {
        add: [
          { id: 'pai', kind: 'ator', label: 'Seu Jorge', col: 0, row: 1 },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1, meta: '20 instâncias' },
          { id: 'pedacos', kind: 'banco', label: '256 pedaços', col: 3, row: 1, state: 'falha', meta: '1043 × 256' },
        ],
        addLinks: [
          { id: 'pai-app', from: 'pai', to: 'app' },
          { id: 'app-pedacos', from: 'app', to: 'pedacos' },
        ],
        trace: [
          { link: 'pai-app', kind: 'req', note: 'aviso 1043' },
          { link: 'app-pedacos', kind: 'req' },
          { link: 'pai-app', kind: 'falha', reverse: true, note: 'outra escola' },
        ],
      },
      aprofundar: ['tempo-dinheiro-e-identificadores/11-identificadores-sequenciais'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição anterior?',
      prompt: 'Um aviso da escola vai a 1.750 responsáveis. Quem publica espera as 1.750 listas serem atualizadas?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'espera',
          label: 'Sim: confirma só depois das 1.750 listas',
          consequence: 'A professora espera ≈3,5 s, e uma queda no meio deixa metade dos pais sem o aviso.',
          hud: {},
        },
        {
          id: 'fila',
          label: 'Não: uma tarefa na fila de tarefas monta as listas',
          consequence: 'Isso: publicar grava o aviso e a tarefa; o trabalhador monta as listas em segundo plano.',
          hud: {},
        },
        {
          id: 'parte',
          label: 'Espera as primeiras 100 e deixa o resto para depois',
          consequence: 'Ainda espera, e agora com duas formas de montar a mesma lista.',
          hud: {},
        },
      ],
      recommended: 'fila',
      explanation: ['Montar na escrita não pode fazer quem publica esperar: a fila de tarefas guarda o trabalho, e ele é refeito se falhar.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'numerar',
      kind: 'decisao',
      short: 'Numerar',
      title: 'Como numerar em 20 instâncias?',
      prompt: 'Avisos e mensagens nascem em 20 instâncias e moram em 256 pedaços. Como dar a cada um um número?',
      body: ['O painel mostra se o mesmo número aparece em escolas diferentes, a espera para gerar um número, se publicar depende de uma peça só, se a lista fica em ordem pelo número e a escrita a mais no disco por causa do índice.'],
      conceitos: [
        {
          id: 'id-que-segue-o-tempo',
          termo: 'ID que segue o tempo',
          texto: 'Um identificador que cada máquina gera sozinha, sem perguntar a ninguém: único na rede inteira e quase em ordem de criação, porque começa pelo instante.',
          formas: ['IDs que seguem o tempo'],
        },
        {
          id: 'campos-do-id',
          termo: 'Tempo, máquina e contador',
          texto: 'Os três campos de um ID de 64 bits: 41 bits de instante em milissegundos (≈69 anos a partir de uma data escolhida), 10 bits de máquina (1.024 geradores) e 12 bits de contador (4.096 números por milissegundo em cada máquina). O primeiro bit fica em zero.',
        },
      ],
      options: [
        {
          id: 'central',
          label: 'Um contador central que as instâncias consultam',
          consequence: 'Único e em ordem, mas cada aviso espera ≈2 ms pela resposta. E, se o contador cai, ninguém publica nada na rede inteira.',
          hud: { 'numero-repetido': 0, 'espera-numero': 2, 'peca-unica': 2, 'ordem-numero': 0 },
          scene: {
            add: [{ id: 'contador', kind: 'servico', label: 'Contador central', col: 2, row: 0, state: 'sobrecarga', meta: 'se cai, para' }],
            addLinks: [{ id: 'app-contador', from: 'app', to: 'contador', label: 'próximo?' }],
          },
        },
        {
          id: 'tempo',
          label: 'Instante, número da máquina e um contador',
          consequence: 'Cada instância monta o número sozinha: o instante em milissegundos, o número dela e um contador que volta a zero a cada milissegundo. Nenhuma outra tem o mesmo número de máquina, então nada se repete, e o número cresce com o tempo. Gerar leva ≈0 ms.',
          hud: { 'numero-repetido': 0, 'espera-numero': 0, 'peca-unica': 0, 'ordem-numero': 0, 'disco-indice': 0 },
        },
        {
          id: 'aleatorio',
          label: 'Um número aleatório de 128 bits',
          consequence: 'Único na prática. Mas a ordem pelo número vira sorteio: a lista precisa de outra coluna para ordenar, e o índice recebe cada número novo num ponto qualquer: ≈50% a mais de escrita no disco.',
          hud: { 'numero-repetido': 0, 'ordem-numero': 2, 'disco-indice': 50 },
          scene: { update: [{ id: 'app', meta: '128 bits sorteados' }] },
        },
        {
          id: 'pedaco',
          label: 'Número do pedaço na frente, depois o contador dele',
          consequence: 'Único: cada pedaço só repete o próprio contador. Mas a ordem é por pedaço, não por tempo: quem tem filhos em duas escolas vê os avisos de uma antes dos da outra, mesmo os mais velhos.',
          hud: { 'numero-repetido': 0, 'ordem-numero': 1 },
          scene: { update: [{ id: 'pedacos', state: 'ok', meta: 'pedaço + contador' }] },
        },
      ],
      recommended: 'tempo',
      explanation: [
        'É um **ID que segue o tempo**: ninguém é consultado, nenhum número se repete, e quanto mais novo o aviso, maior o número.',
        'Os campos são **tempo, máquina e contador**, em 64 bits: 41 bits de instante dão ≈69 anos; 10 bits, 1.024 máquinas; 12 bits, 4.096 números por milissegundo em cada uma, ≈4,1 milhões por segundo, contra ≈130 por segundo da rede. São 63 bits, e o primeiro bit fica em zero.',
      ],
      diff: [{ op: '~', text: 'Cada instância gera o próprio número' }],
      hud: { 'numero-repetido': 0, 'espera-numero': 0, 'peca-unica': 0, 'ordem-numero': 0, 'disco-indice': 0 },
      scene: {
        update: [
          { id: 'app', meta: 'gera o próprio ID' },
          { id: 'pedacos', state: 'ok', meta: 'IDs únicos' },
        ],
        trace: [
          { link: 'pai-app', kind: 'req', note: 'mensagem nova' },
          { link: 'app-pedacos', kind: 'req', note: 'ID já pronto' },
        ],
      },
      pratica: { text: 'Formatos comuns:', techs: ['Snowflake (64 bits)', 'UUID v7 (128 bits, tempo na frente)', 'ULID (128 bits)'] },
      aprofundar: ['tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo', 'tempo-dinheiro-e-identificadores/12-identificadores-aleatorios'],
      objetivo: 0,
    },
    {
      id: 'aproximada',
      kind: 'tradeoff',
      short: 'Ordem',
      title: 'Em ordem, mas quase',
      body: [
        'Os relógios das 20 instâncias diferem por alguns milissegundos. Dois avisos criados com poucos milissegundos de diferença, em instâncias diferentes, podem sair trocados. Para a lista de avisos, ninguém percebe.',
        'Para decidir "quem se inscreveu primeiro na última vaga", não serve: isso é do banco, com transação. E se o relógio de uma instância for acertado para trás? O gerador guarda o último instante que usou: se o relógio volta, ele espera alcançar esse instante, ou recusa gerar. Repetir número, não.',
      ],
      conceitos: [
        {
          id: 'ordem-aproximada',
          termo: 'Ordem aproximada',
          texto: 'A ordem desses IDs é a dos relógios de cada máquina. Serve para listar do mais novo para o mais velho; não serve para decidir qual de dois eventos aconteceu primeiro.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Use o ID para ordenar a lista, não para desempatar quem chegou primeiro.' },
      diff: [{ op: '+', text: 'Relógio que volta: o gerador espera ou recusa' }],
      hud: {},
      scene: {},
      aprofundar: ['tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo'],
      objetivo: 2,
    },
    {
      id: 'texto',
      kind: 'solucao',
      short: 'Texto',
      title: 'O número que chega trocado',
      body: [
        'O app do celular recebe a lista em JSON, o formato de texto da API. O aviso 1860394021883904123 chega como 1860394021883904000: o JavaScript guarda números num formato exato só até ≈9 × 10¹⁵ (2⁵³), e um ID de 64 bits passa disso. O link abre outro aviso, ou nenhum.',
        'Na API, o ID vai entre aspas, como texto; o banco o guarda como número. E o mesmo texto serve de cursor para "carregar mais": a próxima página começa depois do último ID mostrado.',
      ],
      conceitos: [
        {
          id: 'id-como-texto',
          termo: 'ID de 64 bits viaja como texto',
          texto: 'Na API, o ID vai entre aspas. O JavaScript e os leitores de JSON que usam o mesmo formato arredondam inteiros acima de 2⁵³, e o ID chegaria trocado.',
          formas: ['viaja como texto'],
        },
      ],
      diff: [{ op: '~', text: 'API: "id": "1860394021883904123"' }],
      hud: {},
      scene: {
        trace: [
          { link: 'pai-app', kind: 'req', note: 'depois de "1860…"' },
          { link: 'pai-app', kind: 'res', reverse: true, note: '20 avisos' },
        ],
      },
      aprofundar: ['tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo'],
      objetivo: 1,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma rede de 30 lojas tem caixas que precisam emitir número de pedido mesmo com a internet fora. Como numerar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'servidor',
          label: 'Pedir ao servidor da rede o próximo número, a cada venda',
          consequence: 'Sem internet, o caixa para de vender.',
          hud: {},
        },
        {
          id: 'caixa',
          label: 'Cada caixa gera com o próprio número de máquina',
          consequence: 'Isso: instante, número do caixa e contador. Único sem perguntar a ninguém, e em ordem aproximada.',
          hud: {},
        },
        {
          id: 'sorteio',
          label: 'Sortear no caixa um número de 6 dígitos a cada venda',
          consequence: 'Com milhares de pedidos por dia, dois caixas logo sorteiam o mesmo número.',
          hud: {},
        },
      ],
      recommended: 'caixa',
      explanation: ['Muitos geradores sem conversa entre si: cada um com o seu número de máquina, o instante e um contador.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Único sem perguntar, quase em ordem',
      body: [
        'Com os avisos em 256 pedaços, o contador de cada um repetia números. O **ID que segue o tempo** junta **tempo, máquina e contador** em 64 bits: cada instância gera o seu, sem peça central, e a lista segue em ordem pelo número.',
        'A **ordem aproximada** serve para listar, não para decidir quem veio primeiro. E, como **o ID de 64 bits viaja como texto**, ele chega inteiro ao celular e serve de cursor.',
        'No caso do módulo, tudo isso junto: uma rede social com 20 milhões de pessoas por dia e uma cantora com 5 milhões de seguidores.',
      ],
      callout: { tone: 'ideia', text: 'Número gerado em muitas máquinas: dê a cada uma um número próprio e comece pelo instante.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const licoesDividir = [bancoNaoRelacional, dividirOsDados, hashConsistente, montarOFeedNaEscrita, idsQueSeguemOTempo];
