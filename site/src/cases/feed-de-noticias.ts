import type { Case, MetricDef } from './types';
import { metricasCopiar } from './licoes-copiar';
import { metricasDividir } from './licoes-dividir';

// Caso que fecha o módulo 13. Roteiro em docs/planejamento/modulos/13-quando-um-banco-nao-basta.md.
// A Varal, rede social: 20 milhões de pessoas por dia, 10 aberturas cada, pico de 5 vezes a média às 21h.
// Aberturas: 200 milhões ÷ 86.400 s ≈ 2.300 por segundo; pico ≈ 11.600. Posts: 10% publicam 1 por dia, 2 milhões ÷ 86.400 ≈ 23
// por segundo; pico ≈ 116. Entradas: 23 × 200 seguidores = 4.600 por segundo; pico ≈ 23.000.
// Posts em 5 anos: 2 milhões × 365 × 5 × 1 KB ≈ 3,65 TB; com 3 cópias, ≈11 TB.
// Ligações de seguir: 20 milhões × 200 = 4 bilhões; em 256 pedaços. Consultas no pico: abrir 11.600 + publicar 116.
//   Guardadas pelos dois lados: ≈11.700 por segundo, um pedaço cada. Só pelo lado seguido: 11.600 × 256 ≈ 3 milhões.
//   Só pelo lado de quem segue: 11.600 + 116 × 256 ≈ 41.300. Pela data: (11.600 + 116) × 256 ≈ 3 milhões.
// Listas: 20 milhões × 200 × 32 B = 128 GB; 256 GB com uma cópia; 4 máquinas de 64 GB cheias. De 4 para 6 máquinas:
//   no círculo, as duas novas assumem 2 de 6 ≈ 33%; pelo resto da divisão, só fica quem tem o mesmo resto por 4 e por 6
//   (4 em 12): 67% mudam.
// Lia Moura: 5 milhões de entradas a 50.000 por segundo = 100 s; com 5 vezes os trabalhadores, 20 s.
// Post viral: na primeira página de quase todos, ≈11.600 buscas por segundo numa máquina de cache de 8.000.
//   Cópia de 2 s em 60 instâncias: 60 ÷ 2 = 30 por segundo. Em 8 chaves: 11.600 ÷ 8 = 1.450 por chave.
// Inativos: 40% das entradas iam para quem não abre o app há mais de 30 dias: 23.000 × 0,6 ≈ 13.800.
// Latências, custos e meses de obra são estimativas para comparar opções.

const D = metricasDividir;
const C = metricasCopiar;

const M = {
  p99: { id: 'p99-tela-inicial', curto: 'Inicial', label: 'Latência p99 da tela inicial no pico', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  aparecer: { id: 'tempo-aparecer', curto: 'Aparecer', label: 'Tempo até um post aparecer para quem segue, no pior caso', unit: 's', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  entradas: { id: 'entradas-pico', curto: 'Entradas', label: 'Gravações por segundo nas listas, no pico', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'atividade' },
  custoPosts: { id: 'custo-posts', curto: 'Posts', label: 'Custo de guardar os posts', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  seguir: { id: 'consultas-seguir', curto: 'Seguir', label: 'Consultas por segundo nas ligações de seguir, no pico', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'pecas' },
  listas: { id: 'listas-gb', curto: 'Listas', label: 'Tamanho das listas no cache, sem cópia', unit: 'GB', origem: 'calculado', better: 'down', format: 'int', icon: 'nivel' },
  pulado: { id: 'post-pulado', curto: 'Pulado', label: 'Post repetido ou pulado ao carregar mais?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'passos' },
} satisfies Record<string, MetricDef>;

export const feedDeNoticias = {
  id: 'feed-de-noticias',
  locale: 'pt-br',
  title: 'Feed de notícias',
  summary: 'Muita leitura, publicações de quem você segue.',
  minutes: 35,
  formato: 'caso',
  modulo: '13-quando-um-banco-nao-basta',
  objetivos: [
    'Abrir a tela inicial em menos de 200 ms no pico',
    'Mostrar o post de quem a pessoa segue em segundos, inclusive o da Lia',
    'Guardar posts, ligações de seguir e listas para os próximos 5 anos',
    'Rolar o feed sem post repetido nem pulado',
  ],
  premises: [
    { id: 'P1', text: 'A Varal é uma rede social com 20 milhões de pessoas por dia. Cada uma abre o app 10 vezes por dia, e o pico das 21h tem 5 vezes a média.' },
    { id: 'P2', text: '10% das pessoas publicam 1 post por dia. Em média, cada pessoa segue 200 contas e tem 200 seguidores, contando quem já não abre o app.' },
    { id: 'P3', text: 'Hoje, posts e ligações de seguir moram num banco relacional com réplicas, e cada abertura junta na hora os posts de quem a pessoa segue. O App roda em 60 instâncias no pico.' },
  ],
  metrics: [M.p99, M.aparecer, M.entradas, M.custoPosts, D.obra, M.seguir, M.listas, D.chavesMudam, C.naMaquina, M.pulado],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Três segundos para abrir',
      body: [
        'A Varal pede: "Chegamos a 20 milhões de pessoas por dia. A tela inicial demora 3 s para abrir e, quando a cantora Lia Moura, com 5 milhões de seguidores, posta, milhões abrem o app juntos e a tela de todo mundo trava. E o carregar mais às vezes repete posts. Resolvam sem parar o app."',
        'As contas: 20 milhões × 10 = 200 milhões de aberturas por dia ÷ 86.400 s ≈ 2.315 por segundo; no pico, × 5 ≈ **11.600 por segundo**. Posts: 2 milhões por dia ÷ 86.400 s ≈ 23,1 por segundo; no pico, ≈**116**. Cada pessoa segue 200 contas.',
      ],
      diff: [
        { op: '+', text: '≈11.600 aberturas por segundo no pico' },
        { op: '+', text: '≈116 posts por segundo no pico' },
      ],
      hud: { 'p99-tela-inicial': 3000, 'tempo-aparecer': 0, 'entradas-pico': 0, 'custo-posts': 9000, 'meses-obra': 0, 'consultas-seguir': null, 'listas-gb': null, 'chaves-mudam': null, 'na-maquina': null, 'post-pulado': 2 },
      hudTargets: { 'p99-tela-inicial': 200, 'tempo-aparecer': 5 },
      scene: {
        add: [
          { id: 'pessoas', kind: 'pessoas', label: 'Pessoas', col: 0, row: 1, meta: '11.600 aberturas/s' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1, state: 'sobrecarga', meta: '3 s no p99' },
          { id: 'banco', kind: 'banco', label: 'Banco relacional', col: 3, row: 2, state: 'sobrecarga', meta: 'posts e seguidores' },
        ],
        addLinks: [
          { id: 'pessoas-app', from: 'pessoas', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco', label: 'tudo' },
        ],
        trace: [
          { link: 'pessoas-app', kind: 'req', note: 'abrir' },
          { link: 'app-banco', kind: 'req', note: 'quem eu sigo' },
          { link: 'app-banco', kind: 'req', note: 'posts de 200' },
          { link: 'pessoas-app', kind: 'res', reverse: true, note: '3 s' },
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
      title: 'Lembra da lição Rastreamento?',
      prompt: 'A tela inicial leva 3 s no p99. Antes de mexer na arquitetura, como saber para onde vão os 3 s?',
      body: ['Uma pergunta de um módulo anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'cpu',
          label: 'Olhar a CPU média do banco no pico',
          consequence: 'A média diz que o banco trabalha, não qual parte da abertura demora.',
          hud: {},
        },
        {
          id: 'rastro',
          label: 'Seguir o rastro de uma abertura lenta',
          consequence: 'Isso: o rastro mostra cada consulta da abertura, com o tempo de cada uma.',
          hud: {},
        },
        {
          id: 'maior',
          label: 'Trocar o banco por um maior e medir de novo',
          consequence: 'Gasta-se primeiro e descobre-se depois, e talvez o tempo nem esteja no banco.',
          hud: {},
        },
      ],
      recommended: 'rastro',
      explanation: ['O rastro mostra a abertura: "quem eu sigo" em ≈50 ms, depois 200 buscas de posts, uma por conta seguida, e a mais lenta segura a tela. O problema é o jeito de montar, não um índice.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'posts',
      kind: 'decisao',
      short: 'Posts',
      title: 'Onde guardar os posts?',
      prompt: 'São 2 milhões de posts por dia, ≈1 KB cada, lidos pelo autor hoje e, depois, um a um na hora de mostrar. Em 5 anos, ≈3,65 TB; com 3 cópias, ≈11 TB. Onde guardar?',
      body: ['Hoje os posts custam ≈R$ 9.000 por mês no relacional, com as réplicas. O painel mostra a latência p99 da tela inicial, o tempo até um post aparecer para quem segue, as gravações nas listas, o custo de guardar os posts e os meses de obra para mudar.'],
      options: [
        {
          id: 'documentos',
          label: 'Posts e ligações de seguir num banco de documentos',
          consequence: 'Os posts cabem bem. Mas cada conta vira um documento com a lista de quem a segue, e o da Lia, com 5 milhões de nomes, passa do tamanho que um documento aceita. Custa ≈R$ 8.000 por mês, e refazer as ligações de seguir leva ≈6 meses.',
          hud: { 'custo-posts': 8000, 'meses-obra': 6 },
          scene: { update: [{ id: 'banco', label: 'Banco de documentos', state: 'falha', meta: 'a Lia não cabe' }] },
        },
        {
          id: 'maior',
          label: 'Posts no relacional, numa única máquina com disco de 16 TB',
          consequence: 'Cabe por uns anos, sem obra. Mas uma máquina desse tamanho, com duas réplicas, custa ≈R$ 15.000 por mês, e o backup de tudo numa máquina só passa de 9 horas e cresce todo ano.',
          hud: { 'custo-posts': 15000, 'meses-obra': 0 },
          scene: { update: [{ id: 'banco', meta: '16 TB · R$ 15 mil' }] },
        },
        {
          id: 'colunar',
          label: 'Só os posts num colunar largo, o resto no relacional',
          consequence: 'Os posts vão para um banco colunar largo de 6 máquinas, com 3 cópias de cada post: ≈R$ 6.000 por mês, e cresce somando máquina. As ligações de seguir ficam no relacional. ≈2 meses de obra.',
          hud: { 'custo-posts': 6000, 'meses-obra': 2 },
        },
        {
          id: 'objetos',
          label: 'Posts no armazenamento de objetos, um arquivo cada',
          consequence: 'Guardar fica baratíssimo (≈R$ 800 por mês, ≈1 mês de obra), mas a abertura ainda busca os posts de 200 contas, e cada busca de arquivo leva dezenas de milissegundos: p99 ≈3,4 s.',
          hud: { 'p99-tela-inicial': 3400, 'custo-posts': 800, 'meses-obra': 1 },
          scene: {
            add: [{ id: 'objetos', kind: 'armazem', label: 'Objetos', col: 2, row: 0, meta: '1 arquivo por post' }],
            addLinks: [{ id: 'app-objetos', from: 'app', to: 'objetos' }],
          },
        },
      ],
      recommended: 'colunar',
      explanation: [
        'O padrão de acesso dos posts é gravação moderada (116 por segundo no pico), leitura enorme pelo autor e pelo número, sem juntar com outra tabela: um banco colunar largo, que espalha as cópias e cresce somando máquina.',
        'Modelado pela consulta: uma tabela acha o post pelo número, para mostrar o feed; outra guarda os posts de cada autor, em ordem, para o perfil. As ligações de seguir têm perguntas de relacional e ficam lá.',
      ],
      diff: [
        { op: '+', text: 'Posts: colunar largo, 6 máquinas, 3 cópias' },
        { op: '~', text: 'Relacional: só as ligações de seguir' },
      ],
      hud: { 'custo-posts': 6000, 'meses-obra': 2 },
      scene: {
        update: [{ id: 'banco', label: 'Quem segue quem', state: 'ok', meta: 'relacional' }],
        add: [{ id: 'posts', kind: 'banco', label: 'Posts', col: 2, row: 0, meta: 'colunar · 11 TB' }],
        addLinks: [{ id: 'app-posts', from: 'app', to: 'posts', label: 'pelo número' }],
        trace: [
          { link: 'app-banco', kind: 'req', note: 'quem eu sigo' },
          { link: 'app-posts', kind: 'req', note: 'posts' },
        ],
      },
      pratica: { text: 'Bancos que fazem esse papel:', techs: ['Cassandra', 'ScyllaDB', 'DynamoDB'] },
      aprofundar: ['banco-de-dados/19-escolha-do-modelo-de-dados', 'banco-de-dados/20-modelagem-nao-relacional'],
      objetivo: 2,
    },
    {
      id: 'seguir',
      kind: 'decisao',
      short: 'Seguir',
      title: 'Dividir as ligações de seguir',
      prompt: 'São 20 milhões × 200 = 4 bilhões de ligações, em 256 pedaços. Abrir o app pergunta "quem eu sigo"; cada post pergunta "quem me segue", para notificar os seguidores. Como guardar cada ligação?',
      body: ['O painel passa a mostrar as consultas por segundo nas ligações de seguir, no pico.'],
      conceitos: [
        {
          id: 'grafo-de-seguidores',
          termo: 'Quem segue quem, nos dois sentidos',
          texto: 'Guardar cada ligação "A segue B" duas vezes: na lista de quem A segue, no pedaço de A, e na lista de seguidores de B, no pedaço de B. Cada pergunta vai a um pedaço só; seguir e deixar de seguir gravam nos dois lados.',
        },
      ],
      options: [
        {
          id: 'seguido',
          label: 'Uma vez só, no pedaço da conta que é seguida',
          consequence: '"Quem me segue" vai a um pedaço. Mas "quem eu sigo", a pergunta de toda abertura, vai aos 256: 11.600 × 256 ≈ 3 milhões de consultas por segundo.',
          hud: { 'consultas-seguir': 3000000 },
          scene: { update: [{ id: 'banco', state: 'sobrecarga', meta: 'abrir: 256 pedaços' }] },
        },
        {
          id: 'seguidor',
          label: 'Uma vez só, no pedaço de quem passou a seguir',
          consequence: 'Abrir vai a um pedaço. Mas cada post pergunta "quem me segue" aos 256: 11.600 + 116 × 256 ≈ 41.300 consultas por segundo, e a conta cresce a cada pedaço novo.',
          hud: { 'consultas-seguir': 41300 },
          scene: { update: [{ id: 'banco', state: 'sobrecarga', meta: 'post: 256 pedaços' }] },
        },
        {
          id: 'dois',
          label: 'Duas vezes, uma no pedaço de cada lado da ligação',
          consequence: 'São 8 bilhões de linhas em vez de 4, e seguir grava em dois pedaços. Em troca, as duas perguntas vão a um pedaço só: ≈11.700 consultas por segundo.',
          hud: { 'consultas-seguir': 11700 },
        },
        {
          id: 'data',
          label: 'Pela data em que a pessoa começou a seguir a conta',
          consequence: 'As ligações novas caem todas no mesmo pedaço, e as duas perguntas vão aos 256: ≈3 milhões de consultas por segundo.',
          hud: { 'consultas-seguir': 3000000 },
          scene: { update: [{ id: 'banco', state: 'sobrecarga', meta: 'tudo: 256 pedaços' }] },
        },
      ],
      recommended: 'dois',
      explanation: [
        'Duas perguntas frequentes com chaves diferentes pedem duas cópias, cada uma com a sua chave do shard: **quem segue quem, nos dois sentidos**. Ocupa o dobro, e seguir vira duas gravações, que precisam acabar iguais mesmo se uma falhar e for refeita.',
      ],
      diff: [{ op: '~', text: 'Ligações de seguir: 2 cópias, 256 pedaços' }],
      hud: { 'consultas-seguir': 11700 },
      scene: {
        update: [{ id: 'banco', meta: '256 pedaços · 2×' }],
        trace: [
          { link: 'app-banco', kind: 'req', note: 'quem eu sigo' },
          { link: 'app-banco', kind: 'res', reverse: true, note: '1 pedaço' },
        ],
      },
      aprofundar: ['banco-de-dados/18-sharding'],
      objetivo: 2,
    },
    {
      id: 'comum',
      kind: 'decisao',
      short: 'Comum',
      title: 'O post de uma conta comum',
      prompt: 'Uma conta com 200 seguidores publica. Hoje, cada abertura busca os posts de 200 contas e junta: 3 s no p99. O que fazer?',
      body: ['O painel mostra também o tamanho das listas no cache.'],
      options: [
        {
          id: 'leitura',
          label: 'Seguir juntando na abertura, agora com o banco dividido',
          consequence: '"Quem eu sigo" ficou rápido, mas a abertura ainda busca os posts de 200 contas em pedaços diferentes e espera o mais lento: p99 ≈1,5 s.',
          hud: { 'p99-tela-inicial': 1500, 'tempo-aparecer': 0, 'entradas-pico': 0 },
          scene: { update: [{ id: 'app', meta: '200 buscas' }] },
        },
        {
          id: 'inteiro',
          label: 'Copiar o post inteiro na lista de cada seguidor',
          consequence: 'Abrir fica rápido (≈80 ms), mas cada lista guarda 200 posts de 1 KB: 20 milhões × 200 KB = 4 TB de listas, em vez de 128 GB. E o post apagado continua em 200 listas.',
          hud: { 'p99-tela-inicial': 80, 'tempo-aparecer': 2, 'entradas-pico': 23000, 'listas-gb': 4000 },
        },
        {
          id: 'lista',
          label: 'Uma tarefa na fila põe o número na lista de cada um',
          consequence: 'Publicar grava o post e uma tarefa; um trabalhador pergunta "quem me segue" e põe o número do post no feed pronto de cada seguidor, com teto de 200. Abrir lê a lista e busca 20 posts de uma vez, no cache na frente do banco de posts: p99 ≈120 ms. O preço: 116 × 200 ≈ 23.000 gravações por segundo no pico, e 20 milhões × 200 × 32 B = 128 GB de listas de quem abre o app.',
          hud: { 'p99-tela-inicial': 120, 'tempo-aparecer': 2, 'entradas-pico': 23000, 'listas-gb': 128 },
        },
        {
          id: 'tela',
          label: 'Guardar a tela inicial pronta de cada pessoa por 5 min',
          consequence: 'Quem abre de novo em 5 min vê a cópia; quem não abria havia mais tempo espera os mesmos 3 s. E o post novo leva até 5 min para aparecer.',
          hud: { 'p99-tela-inicial': 3000, 'tempo-aparecer': 300 },
        },
      ],
      recommended: 'lista',
      explanation: [
        'É montar na escrita: o post de uma conta comum custa 200 gravações, uma vez, e cada uma das milhares de aberturas que vêm depois só lê uma lista. A lista guarda só números, e a abertura hidrata o feed, sem mostrar post apagado.',
        'Quem publica não espera: a fila de tarefas faz o trabalho. E o par (seguidor, post) só entra uma vez na lista, mesmo se a tarefa rodar de novo. Pôr o número do post na lista de cada seguidor, ao publicar, também se chama **empurrar** o post.',
      ],
      diff: [
        { op: '+', text: 'Fila e trabalhadores montam os feeds prontos' },
        { op: '+', text: 'Cache de posts para hidratar o feed' },
      ],
      hud: { 'p99-tela-inicial': 120, 'tempo-aparecer': 2, 'entradas-pico': 23000, 'listas-gb': 128 },
      scene: {
        update: [
          { id: 'app', state: 'ok', meta: '60 instâncias' },
          { id: 'posts', meta: 'colunar + cache' },
        ],
        removeLinks: ['app-banco'],
        add: [
          { id: 'listas', kind: 'cache', label: 'Feeds prontos', col: 2, row: 1, meta: '200 por pessoa' },
          { id: 'fila', kind: 'fila', label: 'Fila de tarefas', col: 1, row: 2 },
          { id: 'trab', kind: 'servico', label: 'Trabalhadores', col: 2, row: 2 },
        ],
        addLinks: [
          { id: 'app-listas', from: 'app', to: 'listas', label: 'abrir' },
          { id: 'app-fila', from: 'app', to: 'fila', label: 'post novo' },
          { id: 'fila-trab', from: 'fila', to: 'trab' },
          { id: 'trab-banco', from: 'trab', to: 'banco' },
          { id: 'trab-listas', from: 'trab', to: 'listas' },
        ],
        trace: [
          { link: 'app-fila', kind: 'fila', note: 'post novo' },
          { link: 'fila-trab', kind: 'fila' },
          { link: 'trab-banco', kind: 'req', note: 'quem me segue' },
          { link: 'trab-listas', kind: 'req', note: '200 listas' },
          { link: 'app-listas', kind: 'hit', note: '20 números' },
          { link: 'app-posts', kind: 'hit', note: '20 posts' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/30-feed-e-timeline'],
      objetivo: 0,
    },
    {
      id: 'listas',
      kind: 'decisao',
      short: 'Listas',
      title: 'As listas não cabem mais',
      prompt: 'As listas somam 128 GB, 256 GB com uma cópia de cada, em 4 máquinas de cache de 64 GB, cheias. A equipe vai somar a 5ª e a 6ª. Como escolher a máquina de cada lista?',
      body: ['O painel passa a mostrar as chaves que mudam de máquina.'],
      options: [
        {
          id: 'resto',
          label: 'Somar as duas e trocar o resto da divisão de 4 para 6',
          consequence: 'Só fica no lugar a lista com o mesmo resto por 4 e por 6: 4 em cada 12. 67% das listas mudam de máquina. Copiá-las antes são ≈170 GB, e leva horas; trocar sem copiar deixa 2/3 das listas vazias, refeitas na abertura: p99 ≈1,5 s.',
          hud: { 'chaves-mudam': 67, 'p99-tela-inicial': 1500 },
          scene: { update: [{ id: 'listas', state: 'falha', meta: '67% mudam' }] },
        },
        {
          id: 'circulo',
          label: 'Somar as duas no círculo, com 100 pontos por máquina',
          consequence: 'As duas novas assumem 2 de cada 6 listas, ≈33%, um pouco de cada máquina antiga. Só ≈85 GB são copiados antes de a troca valer: p99 segue em ≈120 ms.',
          hud: { 'chaves-mudam': 33, 'p99-tela-inicial': 120 },
        },
        {
          id: 'refazer',
          label: 'Somar as duas, apagar as listas e refazê-las dos posts',
          consequence: 'O feed pronto pode ser refeito, mas não de uma vez: 20 milhões de listas levam horas, e até lá cada abertura monta na leitura: p99 ≈3 s.',
          hud: { 'chaves-mudam': 100, 'p99-tela-inicial': 3000 },
          scene: { update: [{ id: 'listas', state: 'falha', meta: 'refazendo' }] },
        },
        {
          id: 'sem-copia',
          label: 'Tirar a cópia de cada lista para caber nas 4',
          consequence: 'Nada muda de lugar, e 128 GB cabem nas 4. Mas a máquina que cai leva um quarto das listas, refeitas por horas: p99 ≈1,5 s para 5 milhões de pessoas.',
          hud: { 'chaves-mudam': 0, 'p99-tela-inicial': 1500 },
          scene: { update: [{ id: 'listas', meta: 'sem cópia' }] },
        },
      ],
      recommended: 'circulo',
      explanation: ['Com hash consistente e pontos virtuais, somar duas máquinas só move o que elas assumem, ≈1/3, e como a regra é conhecida, as listas que mudam são copiadas antes. O resto da divisão mudaria 2/3 delas de lugar.'],
      diff: [{ op: '~', text: 'Feeds prontos: 6 máquinas, círculo com pontos virtuais' }],
      hud: { 'chaves-mudam': 33, 'p99-tela-inicial': 120 },
      scene: {
        update: [{ id: 'listas', meta: '6 máquinas' }],
        trace: [
          { link: 'app-listas', kind: 'hit', note: 'próximo ponto' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves'],
      objetivo: 2,
    },
    {
      id: 'lia',
      kind: 'decisao',
      short: 'Lia',
      title: 'A cantora com 5 milhões de seguidores',
      prompt: 'Às 21h, a Lia publica. A tarefa tem de pôr o número em 5 milhões de listas, a 50.000 gravações por segundo: 100 s, e os posts de todo mundo esperam atrás dela na fila. O que fazer?',
      body: ['O painel mostra a latência p99 da tela inicial, o tempo até um post aparecer para quem segue, no pior caso, e as gravações nas listas no pico.'],
      conceitos: [
        {
          id: 'feed-hibrido',
          termo: 'Feed híbrido',
          texto: 'Contas comuns empurram: o post vai para o feed pronto de cada seguidor. Contas enormes não empurram: na abertura, o app busca os posts recentes delas e junta ao feed pronto.',
          formas: ['feeds híbridos'],
        },
        {
          id: 'atraso-do-feed',
          termo: 'Atraso de entrega do feed',
          texto: 'O tempo entre publicar e o post aparecer no feed de quem segue. Vira uma meta medida, como a latência: aqui, até 5 s no pior caso.',
          formas: ['atraso do feed'],
        },
      ],
      options: [
        {
          id: 'mais',
          label: 'Mais trabalhadores, para empurrar 5 milhões mais rápido',
          consequence: 'Com 5 vezes os trabalhadores, 250.000 gravações por segundo: 20 s. O cache das listas recebe um pico 10 vezes maior, e a Lia publica 3 vezes por noite.',
          hud: { 'tempo-aparecer': 20, 'entradas-pico': 250000 },
          scene: { update: [{ id: 'trab', state: 'sobrecarga', meta: '5× · 250 mil/s' }] },
        },
        {
          id: 'separada',
          label: 'Uma fila só para contas enormes, empurrando com calma',
          consequence: 'Os posts comuns voltam a aparecer em ≈2 s. Mas os fãs da Lia esperam até 100 s, e cada post dela ainda grava 5 milhões de entradas, a 50.000 por segundo.',
          hud: { 'tempo-aparecer': 100, 'entradas-pico': 50000 },
        },
        {
          id: 'hibrido',
          label: 'Contas enormes não empurram; o app busca na abertura',
          consequence: 'O post da Lia é gravado uma vez, nos posts dela. Na abertura, o App junta o feed pronto com os posts recentes das poucas contas enormes que a pessoa segue, um pedaço por conta: p99 de 120 para ≈150 ms. Os posts comuns seguem em ≈2 s, e o pico de aberturas quando a Lia posta agora lê listas prontas.',
          hud: { 'p99-tela-inicial': 150, 'tempo-aparecer': 2, 'entradas-pico': 23000 },
        },
        {
          id: 'avisar',
          label: 'Empurrar normalmente e avisar os usuários que pode atrasar',
          consequence: 'Toda noite em que a Lia publica, a fila grava a 50.000 por segundo por 100 s, e o post de qualquer pessoa leva até 100 s para aparecer.',
          hud: { 'tempo-aparecer': 100, 'entradas-pico': 50000 },
          scene: { update: [{ id: 'fila', state: 'sobrecarga', meta: '5 mi na frente' }] },
        },
      ],
      recommended: 'hibrido',
      explanation: [
        'É o **feed híbrido**: as contas comuns empurram, e as poucas enormes são buscadas na abertura. Cada lado faz o que é barato para ele: 200 gravações para um post comum, uma busca a mais para quem segue a Lia.',
        'O tempo até aparecer é o **atraso de entrega do feed**, e merece meta e alarme como a latência: aqui, 5 s no pior caso.',
      ],
      diff: [
        { op: '+', text: 'Contas enormes: buscadas na abertura' },
        { op: '~', text: 'Abrir: feed pronto + posts das contas enormes' },
      ],
      hud: { 'p99-tela-inicial': 150, 'tempo-aparecer': 2, 'entradas-pico': 23000 },
      scene: {
        update: [{ id: 'posts', meta: 'Lia: grava 1 vez' }],
        trace: [
          { link: 'app-posts', kind: 'req', note: 'post da Lia' },
          { link: 'pessoas-app', kind: 'req', note: 'abrir' },
          { link: 'app-listas', kind: 'hit', note: 'feed pronto' },
          { link: 'app-posts', kind: 'req', note: 'posts da Lia' },
        ],
      },
      pratica: {
        text: 'Na prática, a conta vira "enorme" pelas taxas, não só pelo número de seguidores: quantas aberturas por segundo leriam os posts dela contra quantas gravações cada post custa. E ela entra e sai da lista com folga, para não trocar de lado a cada dia. Onde isso aparece:',
        techs: ['fila separada por tamanho da conta', 'lista de contas enormes no cache'],
      },
      aprofundar: ['componentes-comuns-de-produto/30-feed-e-timeline'],
      objetivo: 1,
    },
    {
      id: 'ordem',
      kind: 'decisao',
      short: 'Ordem',
      title: 'A ordem do feed e o carregar mais',
      prompt: 'A tela mostra 20 posts e um botão "carregar mais". Entre uma página e outra, chegam posts novos no topo. Como ordenar e continuar a lista?',
      body: ['O painel mostra se algum post aparece repetido ou é pulado ao carregar mais.'],
      options: [
        {
          id: 'pular',
          label: 'Pela hora do post, pulando 20 posts a cada página',
          consequence: 'Chegam 3 posts novos no topo, e a página 2 começa 3 posts antes: eles aparecem repetidos. Se um post some, um é pulado.',
          hud: { 'post-pulado': 2 },
          scene: { update: [{ id: 'app', meta: 'página 2 repete' }] },
        },
        {
          id: 'id',
          label: 'Pelo ID que segue o tempo, que serve de cursor',
          consequence: 'O ID de cada post começa pelo instante, e o feed pronto já está em ordem por ele. "Carregar mais" pede os posts depois do último ID mostrado, que viaja como texto: nada repete, nada pula.',
          hud: { 'post-pulado': 0 },
        },
        {
          id: 'hora',
          label: 'Pela hora do post, continuando depois da última hora vista',
          consequence: 'Não repete por causa dos novos, mas dois posts no mesmo segundo empatam, e o segundo pode ficar de fora.',
          hud: { 'post-pulado': 1 },
        },
        {
          id: 'aleatorio',
          label: 'Por um ID sorteado, com o número da página no endereço',
          consequence: 'O ID sorteado não diz nada sobre a ordem, e a página no endereço repete posts como hoje.',
          hud: { 'post-pulado': 2 },
          scene: { update: [{ id: 'app', meta: 'ordem sorteada' }] },
        },
      ],
      recommended: 'id',
      explanation: ['O ID que segue o tempo é único, em ordem aproximada e serve de cursor: a paginação por cursor do módulo 8, sem desempate à parte, porque dois IDs nunca são iguais.'],
      diff: [{ op: '~', text: 'Carregar mais: depois do último ID' }],
      hud: { 'post-pulado': 0 },
      scene: {
        trace: [
          { link: 'pessoas-app', kind: 'req', note: 'depois de "1860…"' },
          { link: 'app-listas', kind: 'hit', note: 'próximos 20' },
        ],
      },
      aprofundar: ['tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo'],
      objetivo: 3,
    },
    {
      id: 'viral',
      kind: 'decisao',
      short: 'Viral',
      title: 'O post que está em todo feed',
      prompt: 'Um vídeo de cachorro viraliza e entra na primeira página de quase todos. Hidratar o feed busca esse post ≈11.600 vezes por segundo, numa máquina de cache que atende 8.000. O que fazer?',
      body: ['O painel mostra a latência p99 da tela inicial e os pedidos por segundo na máquina de cache mais cheia.'],
      options: [
        {
          id: 'maquinas',
          label: 'Dobrar o número de máquinas do cache de posts',
          consequence: 'O post viral continua morando numa máquina só, que segue acima do que aguenta: p99 ≈900 ms.',
          hud: { 'na-maquina': 11600, 'p99-tela-inicial': 900 },
          scene: { update: [{ id: 'posts', state: 'sobrecarga', meta: 'cache: 11.600/s' }] },
        },
        {
          id: 'local',
          label: 'Cada instância guarda o post viral por 2 s',
          consequence: 'As 60 instâncias buscam o post uma vez a cada 2 s: 60 ÷ 2 = 30 pedidos por segundo na máquina. Uma correção leva até 2 s para aparecer.',
          hud: { 'na-maquina': 30, 'p99-tela-inicial': 150 },
        },
        {
          id: 'banco',
          label: 'Ler o post viral direto no banco colunar de posts',
          consequence: 'As 11.600 leituras do mesmo post vão às 3 cópias dele no banco colunar, que não dão conta: p99 ≈2 s.',
          hud: { 'na-maquina': 0, 'p99-tela-inicial': 2000 },
          scene: { update: [{ id: 'posts', state: 'falha', meta: 'banco: 11.600/s' }] },
        },
        {
          id: 'chaves',
          label: 'Gravar o post em 8 chaves e sortear uma a cada leitura',
          consequence: 'Funciona (11.600 ÷ 8 = 1.450 por chave), mas cada correção grava 8 vezes, e por um instante leitores diferentes veem versões diferentes.',
          hud: { 'na-maquina': 1450, 'p99-tela-inicial': 150 },
          scene: { update: [{ id: 'posts', meta: 'viral em 8 chaves' }] },
        },
      ],
      recommended: 'local',
      explanation: ['O post viral é uma chave quente: o círculo espalha chaves, não acessos. A cópia de poucos segundos na instância, do módulo 12, leva a máquina de 11.600 para 30 pedidos por segundo.'],
      diff: [{ op: '+', text: 'Cada instância guarda o post viral por 2 s' }],
      hud: { 'na-maquina': 30, 'p99-tela-inicial': 150 },
      scene: {
        update: [
          { id: 'app', meta: 'viral: cópia 2 s' },
          { id: 'posts', meta: 'cache: 30/s' },
        ],
        trace: [
          { link: 'pessoas-app', kind: 'req', note: 'abrir' },
          { link: 'app-posts', kind: 'req', note: 'a cada 2 s' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache'],
      objetivo: 0,
    },
    {
      id: 'inativos',
      kind: 'solucao',
      short: 'Inativos',
      title: 'Listas que ninguém lê',
      body: [
        'O trabalhador grava ≈23.000 entradas por segundo no pico, e 40% delas vão para seguidores que não abrem o app há mais de um mês. As listas deles ficam fora do cache, guardadas à parte, e ninguém as lê.',
        'A tarefa passa a pular essas pessoas. Quando uma delas volta, a primeira abertura monta o feed na leitura, uma vez, grava a lista e a pessoa volta a receber. As entradas caem para 23.000 × 0,6 ≈ **13.800 por segundo**.',
      ],
      conceitos: [
        {
          id: 'leitor-inativo',
          termo: 'Leitor inativo',
          texto: 'Quem não abre o app há muito tempo (aqui, 30 dias). Não recebe entradas no feed pronto; quando volta, o feed é montado na leitura uma vez, e a pessoa volta a receber.',
          formas: ['leitores inativos'],
        },
      ],
      diff: [{ op: '~', text: 'Pula quem não abre há 30 dias: ≈13.800 entradas/s' }],
      hud: { 'entradas-pico': 13800 },
      scene: {
        update: [{ id: 'trab', meta: 'pula inativos' }],
        trace: [
          { link: 'trab-banco', kind: 'req', note: 'quem me segue' },
          { link: 'trab-listas', kind: 'req', note: 'só ativos' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/30-feed-e-timeline'],
      objetivo: 1,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma plataforma de cursos avisa os alunos de cada professor quando sai aula nova. A maioria dos professores tem 50 alunos; um famoso tem 800 mil. Como montar a tela "Novidades"?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'empurrar',
          label: 'Empurrar cada professor pela mesma fila',
          consequence: 'A aula do famoso grava 800 mil entradas, e as aulas dos outros esperam atrás dela.',
          hud: {},
        },
        {
          id: 'hibrido',
          label: 'Empurrar os comuns; o famoso é buscado ao abrir',
          consequence: 'Isso: 50 gravações por aula comum, e uma busca a mais para os alunos do famoso.',
          hud: {},
        },
        {
          id: 'ler',
          label: 'Juntar na abertura as aulas de cada professor seguido',
          consequence: 'Funciona com poucos alunos, e fica lento quando cada um segue dezenas de professores.',
          hud: {},
        },
      ],
      recommended: 'hibrido',
      explanation: ['Feed híbrido: quem tem poucos leitores empurra; quem tem muitíssimos é buscado na abertura.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Um feed para 20 milhões',
      body: [
        'Os posts foram para um banco colunar largo, e as ligações de seguir ficaram no relacional, divididas em 256 pedaços e guardadas como **quem segue quem, nos dois sentidos**. O post de uma conta comum entra no feed pronto de cada seguidor por uma tarefa na fila, e as listas crescem no círculo, movendo ≈1/3 ao somar duas máquinas.',
        'A Lia não empurra: o **feed híbrido** busca os posts das contas enormes na abertura, e o **atraso de entrega do feed** fica em ≈2 s. O ID que segue o tempo ordena e serve de cursor; o post viral fica 2 s em cada instância; e o **leitor inativo** só recebe quando volta. A tela inicial abre em ≈150 ms no pico.',
      ],
      callout: { tone: 'ideia', text: 'Para cada parte, pergunte quem lê, quem escreve e quantas vezes. A resposta escolhe o banco, a chave e a hora de montar.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
