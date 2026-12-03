import type { Case } from './types';

// Números do HUD saem das premissas P1–P7 (docs/planejamento/stack-e-roteiro.md).
// Rps, armazenamento e instâncias são calculados; p99, disponibilidade e custo são ilustrativos.

export const encurtador = {
  id: 'encurtador-de-url',
  locale: 'pt-br',
  title: 'Encurtador de URL',
  summary:
    'Do pedido vago ao sistema que aguenta um link viral — e por que quase nada do que "as big techs fazem" entra.',
  minutes: 25,
  formato: 'caso',
  modulo: '01-fundamentos',
  objetivos: [
    'Transformar um pedido vago em requisitos medidos',
    'Estimar a carga antes de desenhar',
    'Escolher estrutura, dados e identificadores sem exagero',
    'Projetar contra abuso e para remoção rápida',
    'Aumentar a capacidade só quando um número pede',
  ],
  premises: [
    { id: 'P1', text: 'Lançamento: 1.000 links/dia; leitura:escrita 100:1; pico = 2× a média.' },
    { id: 'P2', text: '500 B por link × 5 anos × 1,5 (índices) ÷ 0,7 (ocupação do disco).' },
    { id: 'P3', text: 'Mês 6 (medido): 20 milhões de redirecionamentos/dia; pico = 4× a média.' },
    { id: 'P4', text: 'Uma instância satura em 1.000 rps; mirar 60% de uso.' },
    { id: 'P5', text: 'O banco satura em 3.000 leituras/s; 1.800/s utilizáveis.' },
    { id: 'P6', text: 'Códigos base62 de 7 caracteres: 3,5 × 10¹² combinações.' },
    { id: 'P7', text: 'Um link viral recebe 40% do pico.' },
  ],
  metrics: [
    { id: 'pico', curto: 'Pico', label: 'Pico de acessos', unit: 'rps', better: 'neutral', format: 'dec1', icon: 'atividade' },
    { id: 'p99', curto: 'p99', label: 'Latência p99', unit: 'ms', better: 'down', format: 'int', icon: 'cronometro' },
    { id: 'disp', curto: 'No ar', label: 'Disponibilidade', unit: '%', better: 'up', format: 'dec2', icon: 'escudo' },
    { id: 'custo', curto: 'Custo', label: 'Custo', unit: 'R$/mês', better: 'down', format: 'brl', icon: 'moedas' },
    { id: 'comp', curto: 'Peças', label: 'Tipos de peça', unit: '', better: 'down', format: 'int', icon: 'pecas' },
    { id: 'abuso', curto: 'Abuso', label: 'Remover abuso', unit: 'h', better: 'down', format: 'dec1', icon: 'bandeira' },
  ],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Faz um encurtador igual àquele famoso',
      body: [
        'Um **encurtador de links** troca um endereço da web (uma **URL**) longo por um curto, como `sho.rt/abc`: quem abre o curto é levado ao longo. Sua líder pede um para o produto. Sem números, sem prazo de resposta, sem dizer o que acontece se ele cair.',
        'É assim que quase todo sistema começa: um pedido vago. A tentação é abrir o editor e desenhar caixas. Mas toda caixa que você desenhar agora é um **chute**, porque ainda não sabe o que precisa ser bom. No diagrama, o **?** é justamente isso: o sistema que ainda não existe.',
        'Acima do diagrama fica o **painel**. Ele mostra o **pico de acessos** (quantos pedidos chegam por segundo no momento mais movimentado), a **latência p99** (quanto a resposta demora nos piores casos; o "p99" é explicado no próximo passo), a **disponibilidade** (quanto tempo o sistema fica no ar), o **custo** por mês, quantos **tipos de peça** há para operar e quanto tempo leva para **remover abuso** (tirar do ar um link de golpe). Cada "?" vira número nos próximos passos.',
        'Os valores são **ilustrativos**: carga e espaço em disco são calculados; latência, disponibilidade e custo são estimativas plausíveis, para comparar opções.',
      ],
      conceitos: [
        {
          id: 'requisicao-e-resposta',
          termo: 'Requisição e resposta',
          texto: 'Quem usa o sistema manda uma **requisição** (um pedido) pela internet e recebe uma **resposta**. No diagrama, o cartão escuro que anda pelas ligações é uma requisição; o cartão claro, uma resposta.',
        },
        {
          id: 'http',
          termo: 'HTTP',
          texto: 'O conjunto de regras (**protocolo**) que navegador e servidor seguem para trocar requisições na web. `GET` pede algo, `POST` cria algo. A resposta traz um **código de status**: 2xx deu certo (201 = criado), 3xx manda ir a outro endereço, 4xx o pedido foi recusado.',
        },
      ],
      callout: {
        tone: 'ideia',
        text: 'Antes de escolher qualquer tecnologia, descubra o que o sistema precisa fazer bem — e quanto.',
      },
      diff: [{ op: '+', text: 'Usuário, um "?" e o site de destino' }],
      hud: { pico: null, p99: null, disp: null, custo: null, comp: null, abuso: null },
      scene: {
        add: [
          { id: 'u', kind: 'cliente', label: 'Usuário', col: 0, row: 1 },
          { id: 'q', kind: 'nota', label: '?', col: 2, row: 1 },
          { id: 'dest', kind: 'externo', label: 'Site de destino', col: 4, row: 1 },
        ],
        addLinks: [
          { id: 'u-q', from: 'u', to: 'q', label: 'sho.rt/abc' },
          { id: 'q-dest', from: 'q', to: 'dest', label: 'url longa' },
        ],
        trace: [
          { link: 'u-q', kind: 'req' },
          { link: 'q-dest', kind: 'req' },
        ],
      },
    },
    {
      id: 'atributos',
      kind: 'decisao',
      short: 'Requisitos',
      title: 'O que precisa ser bom?',
      prompt: 'Você tem uma hora com a líder. O que sai dessa conversa?',
      body: [
        'Um encurtador faz duas coisas: **criar** um link curto e **redirecionar** quem clica nele. Elas não têm o mesmo peso — cada link criado é clicado muitas vezes.',
        'Além do que o sistema **faz** (as **funcionalidades**), importa **quão bem** ele faz: quão rápido responde, quanto tempo fica no ar, quanto custa manter. Cada uma dessas qualidades é um **atributo de qualidade** — e são eles, mais que a lista de funcionalidades, que decidem a **arquitetura**: quais peças o sistema tem e como elas se ligam.',
        'Funcionalidades e atributos juntos formam os **requisitos**: o que o sistema precisa atender. Escolha o que levar para o documento de requisitos.',
      ],
      conceitos: [
        {
          id: 'disponibilidade',
          termo: 'Disponibilidade',
          texto: 'Fração do tempo em que o sistema responde. 99,9% em 28 dias permite cerca de 40 minutos fora do ar; 99,999%, menos de 30 segundos — e cada 9 a mais custa caro.',
        },
        {
          id: 'latencia-p99',
          termo: 'Latência p99',
          texto: 'Latência é o tempo entre o pedido e a resposta. **p99** é o tempo que 99 de cada 100 respostas não ultrapassam: mede os piores casos, que a média esconde.',
        },
      ],
      options: [
        {
          id: 'tudo',
          label: 'Tudo no máximo: bilhões de links, 99,999% de disponibilidade',
          consequence:
            'Ninguém discorda, mas nada mais pode ser decidido: toda opção "barata" viola alguma meta. O custo projetado passa de R$ 15 mil/mês antes do primeiro usuário.',
          hud: { custo: 15000 },
        },
        {
          id: 'medidos',
          label: '3 ou 4 atributos com número, e o resto explicitamente "não importa agora"',
          consequence:
            'As metas viram linhas no painel: redirecionar rápido, ficar no ar, remover link malicioso depressa, custar pouco. Criar link pode ser mais lento.',
          hud: {},
        },
        {
          id: 'depois',
          label: 'Só funcionalidades agora; desempenho e segurança "depois"',
          consequence:
            'Você entrega rápido, mas os requisitos aparecem com o sistema já em uso, como falhas que os usuários sentem. O painel fica sem metas para comparar.',
          hud: {},
        },
      ],
      recommended: 'medidos',
      explanation: [
        'Quando tudo é prioridade, nada é. Atributo de qualidade só ajuda a decidir se tiver **número** e **contexto**: "p99 do redirecionamento ≤ 50 ms na hora de maior movimento", não "rápido".',
        'A conversa revela a assimetria que guia o caso: **ler é 100× mais comum que escrever**. Redirecionar precisa ser rápido; criar pode esperar 300 ms.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Metas: p99 ≤ 50 ms · 99,9% em 28 dias · abuso removido em ≤ 1 h · até R$ 500/mês.',
      },
      diff: [{ op: '+', text: 'Metas no painel (linhas-alvo)' }],
      hud: {},
      hudTargets: { p99: 50, disp: 99.9, custo: 500, abuso: 1 },
      scene: {},
      objetivo: 0,
      aprofundar: [
        'planejamento-e-requisitos/02-atributos-de-qualidade/05-selecao-dos-atributos-prioritarios',
        'escalabilidade-e-performance/02-latencia-percentis-e-cauda',
      ],
    },
    {
      id: 'guardanapo',
      kind: 'solucao',
      short: 'Estimativa',
      title: 'Conta de guardanapo',
      body: [
        'Da conversa com a líder sai uma estimativa: **1.000 links criados por dia** no lançamento, cada um clicado umas 100 vezes. São 100 mil redirecionamentos por dia. Um dia tem 86.400 segundos: **1,16 requisição por segundo (rps)** em média. O tráfego não é uniforme; supondo que o horário de **pico** tenha o dobro da média, **2,3 rps**.',
        'Cada link ocupa ~500 bytes. Em 5 anos, somando o espaço extra que o **banco de dados** (o programa que guarda os links em disco; daqui em diante, "o banco") usa para buscar rápido e uma folga para o disco não encher, dá **2 GB**. Mesmo se o produto for 10× melhor que o esperado: 23 rps e 20 GB.',
      ],
      conceitos: [
        {
          id: 'pico',
          termo: 'Pico',
          texto: 'O momento mais movimentado do dia. É para ele que se dimensiona o sistema, não para a média: quem chega no pico também precisa ser atendido.',
        },
      ],
      callout: {
        tone: 'ideia',
        text: 'Os números escolhem o design. 23 rps e 20 GB cabem numa máquina comum, com sobra.',
      },
      diff: [{ op: '~', text: 'Pico: ? → 2,3 rps' }],
      hud: { pico: 2.3 },
      scene: { update: [{ id: 'q', meta: 'pico 2,3 rps · 2 GB em 5 anos' }] },
      objetivo: 1,
      aprofundar: ['escalabilidade-e-performance/24-capacity-planning'],
    },
    {
      id: 'agora-ou-depois',
      kind: 'tradeoff',
      short: 'Adiar',
      title: 'Decidir agora ou adiar com gatilho',
      body: [
        'Algumas decisões são **difíceis de desfazer**: o formato do código curto (está em links impressos), o tipo de redirecionamento (passo 8), quem é dono dos dados (qual parte do sistema guarda cada dado e é a única que pode alterá-lo). Essas precisam de cuidado agora.',
        'Outras podem esperar, como **cache** e **shards**: nada do que você fizer agora impede de acrescentá-las depois. Isto é um **trade-off** — uma escolha em que ganhar uma coisa custa outra: adiar poupa trabalho hoje e exige vigiar amanhã. Para elas, não decida "sim" ou "não": anote **o número que disparará a mudança** — o **gatilho**.',
        'Todo recurso tem um limite: quantas leituras por segundo o banco aguenta, quanto cabe no disco. O gatilho fica antes do limite — aqui, em 70% — para sobrar tempo de agir. Essa lista de decisões adiadas é o **estacionamento**, no canto do diagrama: "cache · banco a 70% do limite" lê-se "pôr cache quando o banco chegar a 70% do que aguenta".',
      ],
      conceitos: [
        {
          id: 'cache',
          termo: 'Cache',
          texto: 'Cópia de respostas prontas, guardada em memória para não repetir a consulta ao banco. É rápido, mas pode servir um dado desatualizado.',
        },
        {
          id: 'shard',
          termo: 'Shard',
          texto: 'Cada pedaço de um banco dividido em vários, quando os dados não cabem mais num só. Dividir é fácil de desenhar e difícil de operar.',
        },
      ],
      callout: {
        tone: 'cuidado',
        text: '"Adiar" sem gatilho é esquecer. O gatilho transforma o adiamento em decisão.',
      },
      diff: [{ op: '+', text: 'Estacionamento de decisões com gatilhos' }],
      hud: {},
      scene: {
        add: [
          {
            id: 'park',
            kind: 'nota',
            label: 'Estacionamento',
            col: 0,
            row: 2,
            state: 'adiado',
            parts: ['cache · banco a 70% do limite', 'shards · disco 70% cheio'],
          },
        ],
      },
      aprofundar: ['planejamento-e-requisitos/16-arquitetura-minima-viavel'],
    },
    {
      id: 'estrutura',
      kind: 'decisao',
      short: 'Estrutura',
      title: 'Por onde começar a estrutura?',
      prompt: 'Time de 3 pessoas, 2,3 rps no pico. Como organizar o código que roda?',
      body: [
        'O sistema tem quatro responsabilidades: **encurtar**, **redirecionar**, **estatísticas** e **moderação** (tirar do ar o que for abuso). A pergunta é como separá-las. No diagrama, o **App** é o programa do encurtador.',
      ],
      conceitos: [
        {
          id: 'deploy',
          termo: 'Deploy',
          texto: 'Publicar uma nova versão do sistema em **produção** — o ambiente que os usuários reais usam. "Um deploy" = tudo sobe junto, numa peça só.',
        },
        {
          id: 'monolito-modular',
          termo: 'Monolito modular',
          texto: 'Um programa só (**monolito**), dividido por dentro em **módulos**: partes que só se chamam por funções combinadas e não mexem nos dados umas das outras — essas são as **fronteiras**.',
        },
        {
          id: 'microsservicos',
          termo: 'Microsserviços',
          texto: 'Cada responsabilidade vira um programa separado (um **serviço**), com deploy próprio; eles conversam pela rede.',
        },
        {
          id: 'serverless',
          termo: 'Serverless',
          texto: 'Você entrega só funções; uma empresa que aluga computadores pela internet (um **provedor de nuvem**) as executa quando chega um pedido e cobra por chamada. Sem uso, a função é desligada, e a chamada seguinte espera ela religar.',
        },
      ],
      options: [
        {
          id: 'modular',
          label: 'Monolito modular: um deploy, quatro módulos com fronteiras claras',
          consequence: 'Uma caixa só para operar. Cada módulo é dono dos seus dados; dá para separar depois se um número pedir.',
          hud: { custo: 250, comp: 1 },
        },
        {
          id: 'micro',
          label: 'Microsserviços: um serviço por responsabilidade',
          consequence:
            'Sete tipos de peça para operar (quatro serviços e as peças que os conectam). Cada redirecionamento atravessa a rede interna: p99 projetado em ~25 ms, contra ~14 ms num processo só. Custo ~R$ 1.100.',
          hud: { custo: 1100, comp: 7, p99: 25 },
          scene: {
            remove: ['q'],
            add: [
              { id: 'm1', kind: 'servico', label: 'encurtar', col: 2, row: 0 },
              { id: 'm2', kind: 'servico', label: 'redirecionar', col: 2, row: 1 },
              { id: 'm3', kind: 'servico', label: 'estatísticas', col: 3, row: 0 },
              { id: 'm4', kind: 'servico', label: 'moderação', col: 3, row: 1 },
            ],
            addLinks: [
              { id: 'u-m2', from: 'u', to: 'm2' },
              { id: 'm2-m3', from: 'm2', to: 'm3' },
              { id: 'm2-m4', from: 'm2', to: 'm4' },
            ],
            removeLinks: ['u-q', 'q-dest'],
          },
        },
        {
          id: 'serverless',
          label: 'Funções serverless',
          consequence:
            'Quase grátis no começo (~R$ 40), mas a espera para religar a função leva o p99 a ~400 ms — 8× a meta. E o custo cresce junto com os cliques.',
          hud: { custo: 40, comp: 1, p99: 400 },
        },
      ],
      recommended: 'modular',
      explanation: [
        'Com 3 pessoas e fronteiras ainda incertas, microsserviços trocam um problema que você **não tem** (coordenar muitos times) por vários que você **passa a ter** (rede, deploy coordenado, dados espalhados).',
        'O monolito **modular** guarda a opção: módulos que não mexem nos dados uns dos outros podem virar serviços quando — e se — um número pedir.',
      ],
      diff: [
        { op: '-', text: 'O "?"' },
        { op: '+', text: 'App com 4 módulos' },
      ],
      hud: { custo: 250, comp: 1 },
      scene: {
        remove: ['q'],
        removeLinks: ['u-q', 'q-dest'],
        add: [
          {
            id: 'app',
            kind: 'servico',
            label: 'App',
            col: 2,
            row: 1,
            parts: ['encurtar', 'redirecionar', 'estatísticas', 'moderação'],
          },
        ],
        addLinks: [
          { id: 'u-app', from: 'u', to: 'app', label: 'GET /abc' },
          { id: 'u-dest', from: 'u', to: 'dest', label: 'segue o redirecionamento', dashed: true },
        ],
      },
      aprofundar: ['arquitetura-e-estilos/07-monolito-modular'],
    },
    {
      id: 'dados',
      kind: 'decisao',
      short: 'Dados',
      title: 'Onde guardar os links?',
      prompt: 'Cada link é uma linha: código, destino, dono, data, status. Onde ela mora?',
      body: [
        'O acesso dominante é **buscar um link pelo código**. Mas a moderação também precisa listar links por dono e por status.',
      ],
      conceitos: [
        {
          id: 'banco-relacional',
          termo: 'Banco relacional',
          texto: 'Guarda dados em **tabelas** de linhas e colunas e responde a consultas variadas: por código, por dono, por status.',
        },
        {
          id: 'indice-unico',
          termo: 'Índice único',
          texto: '**Índice** é a estrutura que deixa o banco achar uma linha sem varrer a tabela inteira. **Único** = o banco recusa dois links com o mesmo código.',
        },
        {
          id: 'banco-chave-valor-distribuido',
          termo: 'Banco chave-valor distribuído',
          texto: 'Guarda pares chave → valor espalhados por várias máquinas. Buscar pela chave é muito rápido; qualquer outra consulta você constrói por conta própria.',
        },
      ],
      options: [
        {
          id: 'relacional',
          label: 'Banco relacional com índice único no código',
          consequence: 'Busca por código em ~1 ms. Listar por dono e moderar são consultas comuns. Cabe com folga nos 2 GB.',
          hud: { custo: 320, comp: 2 },
        },
        {
          id: 'chave-valor',
          label: 'Banco chave-valor distribuído',
          consequence:
            'Busca ótima, mas cada listagem da moderação exige montar e manter, por conta própria, uma segunda forma de busca. E o mínimo de máquinas que esse banco exige custa mais.',
          hud: { custo: 650, comp: 2 },
        },
        {
          id: 'memoria',
          label: 'Guardar tudo num cache em memória',
          consequence: 'Rápido até a primeira reinicialização. Aí todos os links impressos e compartilhados quebram de uma vez.',
          hud: { custo: 280, comp: 2, disp: 97 },
        },
      ],
      recommended: 'relacional',
      explanation: [
        'Nenhum requisito medido pede outra coisa. O relacional atende o acesso principal **e** as consultas da moderação, com garantias de unicidade que você vai usar no próximo passo.',
        'Trocar de banco depois é caro; por isso a escolha mais conservadora que atende os números é a certa agora.',
      ],
      diff: [{ op: '+', text: 'Banco relacional: links(código único, destino, dono, criado_em, status)' }],
      hud: { custo: 320, comp: 2 },
      scene: {
        add: [{ id: 'db', kind: 'banco', label: 'Banco relacional', col: 3, row: 1, meta: 'tabela links · 2 GB' }],
        addLinks: [{ id: 'app-db', from: 'app', to: 'db', label: 'busca por código' }],
        trace: [
          { link: 'u-app', kind: 'req' },
          { link: 'app-db', kind: 'req' },
          { link: 'app-db', kind: 'res', reverse: true },
          { link: 'u-app', kind: 'res', reverse: true },
          { link: 'u-dest', kind: 'req' },
        ],
      },
      pratica: { text: 'Bancos relacionais comuns para esse papel:', techs: ['PostgreSQL', 'MySQL'] },
      aprofundar: ['banco-de-dados/19-escolha-do-modelo-de-dados'],
    },
    {
      id: 'codigo',
      kind: 'decisao',
      short: 'Código',
      title: 'Como gerar o código curto?',
      prompt: 'O código vai parar em cartazes e mensagens. Uma vez publicado, não muda. Como gerá-lo?',
      body: [
        'O código é um **identificador público**: qualquer pessoa vê, copia e pode tentar adivinhar outros.',
      ],
      conceitos: [
        {
          id: 'base62',
          termo: 'base62',
          texto: 'Escrever um número com 62 símbolos: 0–9, a–z e A–Z. Com 7 posições, são 62⁷ ≈ 3,5 trilhões de códigos possíveis.',
        },
        {
          id: 'hash',
          termo: 'Hash',
          texto: 'Função que transforma um texto num código de tamanho fixo; o mesmo texto gera sempre o mesmo código.',
        },
        {
          id: 'colisao',
          termo: 'Colisão',
          texto: 'Dois links recebendo o mesmo código. O índice único do passo 6 faz o banco recusar o segundo, e o App sorteia outro.',
        },
      ],
      options: [
        {
          id: 'sequencial',
          label: 'Contador sequencial em base62 (1, 2, …, a, b, …)',
          consequence:
            'Simples e curto, mas todo código seguinte é válido: dá para percorrer todos os códigos, copiar todos os links e saber quantos você tem.',
          hud: {},
        },
        {
          id: 'aleatorio',
          label: '7 caracteres aleatórios + índice único + novo sorteio se colidir',
          consequence:
            '3,5 trilhões de combinações. Mesmo que um dia existam 91 milhões de links, um curioso precisa de ~39 mil tentativas para achar um, e bloquear quem erra muitos códigos seguidos faz cada acerto levar horas.',
          hud: {},
        },
        {
          id: 'hash',
          label: 'Hash da URL de destino, truncado',
          consequence:
            'Revela se alguém já encurtou aquela URL e ainda colide; você precisa do mesmo tratamento de colisão da opção aleatória.',
          hud: {},
        },
      ],
      recommended: 'aleatorio',
      explanation: [
        'Identificador público é decisão de **mão única**: depois de impresso, você vive com ele. O aleatório não vaza volume nem ordem, e o índice único do banco resolve as raras colisões.',
        'Atenção: aleatório **não é segredo**. Se um dia existir "link privado", ele precisa de outra proteção.',
      ],
      callout: { tone: 'cuidado', text: 'Aleatório dificulta adivinhar; não autoriza ninguém.' },
      diff: [{ op: '~', text: 'App gera códigos aleatórios (ex.: k7Qa9Xz)' }],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: 'código: k7Qa9Xz' }],
        trace: [
          { link: 'u-app', kind: 'req', note: 'POST /links' },
          { link: 'app-db', kind: 'req', note: 'único?' },
          { link: 'app-db', kind: 'res', reverse: true },
          { link: 'u-app', kind: 'res', reverse: true, note: '201' },
        ],
      },
      objetivo: 2,
      pratica: { text: 'Geradores de ids curtos aleatórios:', techs: ['nanoid', 'crypto.randomBytes + base62'] },
      aprofundar: ['tempo-dinheiro-e-identificadores/12-identificadores-aleatorios'],
    },
    {
      id: 'redirecionamento',
      kind: 'decisao',
      short: '301 ou 302',
      title: 'Redirecionamento permanente ou temporário?',
      prompt: 'Quando alguém abre o link curto, que resposta o App devolve?',
      body: [
        'O HTTP tem dois jeitos principais de redirecionar. **301** diz "mudou para sempre": o navegador e os servidores no caminho podem guardar a resposta e nunca mais perguntar. **302** diz "por enquanto": toda visita volta a perguntar. Toda resposta HTTP leva **cabeçalhos**: linhas extras com instruções para quem a recebe. O cabeçalho `Cache-Control: no-store` diz "não guarde esta resposta".',
        'Lembre da meta: link malicioso removido em até 1 hora.',
      ],
      options: [
        {
          id: '301',
          label: '301 permanente',
          consequence:
            'Quem já visitou não passa mais pelo App: um link derrubado continua levando ao golpe, e as estatísticas perdem as visitas repetidas.',
          hud: { abuso: 720 },
        },
        {
          id: '302',
          label: '302 temporário, sem guardar (no-store)',
          consequence: 'Toda visita passa pelo App: dá para remover um link na hora e contar cada clique. O custo é uma ida ao servidor a mais.',
          hud: {},
        },
      ],
      recommended: '302',
      explanation: [
        'A meta de remoção decide. Com 301, a decisão de derrubar um link não alcança quem já tem a resposta guardada.',
        'O preço do 302 — toda visita chega ao servidor — é pequeno com 2,3 rps, e é isso que torna possível a moderação e a contagem dos próximos passos.',
      ],
      diff: [{ op: '~', text: 'Resposta: 302 + Cache-Control: no-store' }],
      hud: {},
      scene: {
        trace: [
          { link: 'u-app', kind: 'req' },
          { link: 'app-db', kind: 'req' },
          { link: 'app-db', kind: 'res', reverse: true },
          { link: 'u-app', kind: 'res', reverse: true, note: '302' },
          { link: 'u-dest', kind: 'req' },
        ],
      },
      pratica: { text: 'Cabeçalhos da resposta:', techs: ['302 Found', 'Cache-Control: no-store'] },
      aprofundar: ['escalabilidade-e-performance/21-cache-http'],
    },
    {
      id: 'no-ar',
      kind: 'solucao',
      short: 'No ar',
      title: 'Esqueleto ambulante no ar',
      body: [
        'Antes de qualquer refinamento, o sistema mínimo vai para produção **de ponta a ponta**: um pipeline que compila (build), testa e publica (deploy); um teste que cria e redireciona um link; backup diário.',
        'E você passa a **medir**: redirecionamentos, erros e latência, com um objetivo de disponibilidade de 99,9% em 28 dias — um **SLO** (objetivo de nível de serviço). Sem medição, os gatilhos do estacionamento nunca disparam.',
      ],
      conceitos: [
        {
          id: 'esqueleto-ambulante',
          termo: 'Esqueleto ambulante',
          texto: 'A versão mais fina do sistema que já funciona de ponta a ponta em produção. Depois, cada parte engorda sem que o todo pare.',
        },
        {
          id: 'pipeline-de-entrega',
          termo: 'Pipeline',
          texto: 'Sequência automática que, a cada mudança no código, compila, testa e publica.',
        },
      ],
      callout: { tone: 'ideia', text: 'Medir vem antes de otimizar: os próximos passos só existem porque há números.' },
      diff: [
        { op: '+', text: 'Pipeline, teste ponta a ponta, backup' },
        { op: '+', text: 'Métricas e SLO de 99,9%' },
      ],
      hud: { p99: 14, disp: 99.95, custo: 320 },
      scene: { update: [{ id: 'app', meta: 'SLO 99,9% · medido' }] },
      pratica: { text: 'Ferramentas comuns para coletar essas medições:', techs: ['OpenTelemetry', 'Prometheus'] },
      aprofundar: ['observabilidade-e-operacao/12-slo-e-error-budget'],
    },
    {
      id: 'spam',
      kind: 'problema',
      short: 'Abuso',
      title: 'Semana 3: o domínio entrou numa lista de bloqueio',
      body: [
        '**Spammers** (quem dispara golpes e propaganda em massa) descobriram que dá para criar links de graça: **40 links de phishing por dia** (golpe que imita um site de confiança para roubar senhas) apontam para cópias de sites de instituições financeiras. Provedores de e-mail põem o seu domínio (o `sho.rt`) numa **lista de bloqueio** — inclusive os links legítimos.',
        'Hoje, um link malicioso só sai do ar quando alguém denuncia e um humano olha: **72 horas** em média. A meta era 1.',
      ],
      diff: [{ op: '+', text: 'Spammer criando links' }],
      hud: { abuso: 72 },
      scene: {
        add: [{ id: 'spam', kind: 'ator', label: 'Spammer', col: 0, row: 0, state: 'falha' }],
        addLinks: [{ id: 'spam-app', from: 'spam', to: 'app', label: '40 links/dia' }],
        trace: [
          { link: 'spam-app', kind: 'req', note: 'POST /links' },
          { link: 'app-db', kind: 'req' },
        ],
      },
    },
    {
      id: 'abuso',
      kind: 'decisao',
      short: 'Conter',
      title: 'Como conter o abuso?',
      prompt: 'O que muda na criação de links?',
      body: ['Qualquer defesa tem custo para quem é legítimo. A pergunta é onde pôr a **fricção** (o esforço extra exigido de quem cria um link).'],
      conceitos: [
        {
          id: 'limite-por-origem',
          termo: 'Limite por origem',
          texto: 'Teto de pedidos por endereço IP ou por conta num período. Passou do teto, o App recusa com o código HTTP **429** ("pedidos demais").',
        },
        {
          id: 'reputacao-de-url',
          termo: 'Reputação de URL',
          texto: 'Serviço externo que diz se um endereço está em listas de golpe ou vírus. Consultado **em segundo plano**: o link é criado na hora e verificado logo depois.',
        },
        {
          id: 'captcha',
          termo: 'CAPTCHA',
          texto: 'Desafio ("marque os semáforos") para separar pessoas de robôs.',
        },
        {
          id: 'esquema-do-endereco',
          termo: 'Esquema do endereço',
          texto: 'O começo da URL antes dos dois-pontos: `https:`, `javascript:`, `data:`. Aceitar só http e https impede links que rodam código no navegador de quem clica.',
        },
      ],
      options: [
        {
          id: 'manual',
          label: 'Mais gente revisando denúncias',
          consequence: 'Continua dependendo de alguém denunciar. Cai para ~24 h, ainda 24× a meta, e custa uma pessoa.',
          hud: { abuso: 24 },
        },
        {
          id: 'captcha',
          label: 'CAPTCHA e login obrigatórios para todo mundo',
          consequence: 'A criação legítima cai ~30%. Robôs pagam serviços que resolvem CAPTCHA; o abuso só cai à metade.',
          hud: { abuso: 36 },
        },
        {
          id: 'camadas',
          label: 'Defesa em camadas: limite por origem, checagem do destino, só http(s), remoção imediata',
          consequence:
            'Anônimo cria até 10 links por dia; destinos são verificados em segundo plano; um link derrubado para de funcionar na hora, porque toda visita passa pelo App.',
          hud: { abuso: 0.5 },
        },
      ],
      recommended: 'camadas',
      explanation: [
        'Nenhuma camada sozinha resolve; juntas, deixam o abuso caro e curto. A remoção imediata só é possível por causa do **302** do passo 8 — decisões antigas pagando dividendos.',
        'A fricção fica só onde o risco é alto: anônimo e destino desconhecido. Quem tem conta mal percebe.',
      ],
      callout: { tone: 'cuidado', text: 'Valide o esquema do destino: aceite só http e https. Um link curto para `javascript:` ou `data:` vira ataque contra quem clica.' },
      diff: [
        { op: '+', text: 'Limite: 10 links/dia por origem anônima' },
        { op: '+', text: 'Checagem de reputação do destino' },
        { op: '~', text: 'Spammer: barrado' },
      ],
      hud: { abuso: 0.5 },
      scene: {
        update: [
          { id: 'spam', state: 'ok' },
          { id: 'app', meta: 'limite 10/dia por origem' },
        ],
        add: [{ id: 'rep', kind: 'externo', label: 'Reputação de URL', col: 4, row: 0 }],
        addLinks: [{ id: 'app-rep', from: 'app', to: 'rep', label: 'em 2º plano', dashed: true }],
        trace: [{ link: 'spam-app', kind: 'falha', note: '429' }],
      },
      objetivo: 3,
      pratica: { text: 'Serviços usados nessas camadas:', techs: ['Google Safe Browsing', 'URLhaus (abuse.ch)'] },
      aprofundar: ['seguranca-por-design/18-abuso-e-fraude'],
    },
    {
      id: 'cliques',
      kind: 'decisao',
      short: 'Cliques',
      title: 'O produto quer contar cliques',
      prompt: 'Cada redirecionamento precisa somar 1 ao contador do link. Como?',
      body: [
        'Parece trivial. Mas pense no **link viral**: 40% do tráfego indo para a mesma linha do banco.',
      ],
      conceitos: [
        {
          id: 'instancia',
          termo: 'Instância',
          texto: 'Uma cópia do App em execução. Hoje há uma; se ela cair, o que estava só na memória dela se perde.',
        },
        {
          id: 'bloqueio-de-linha',
          termo: 'Bloqueio de linha',
          texto: 'Enquanto uma escrita altera uma linha do banco, as outras escritas na mesma linha esperam a vez.',
        },
        {
          id: 'fila',
          termo: 'Fila',
          texto: 'Lista de tarefas pendentes: um lado **publica** o trabalho, outro **consome** depois, no seu ritmo. Nada se perde se o consumidor atrasar.',
        },
      ],
      options: [
        {
          id: 'update',
          label: 'Alterar o contador no banco a cada clique (um UPDATE)',
          consequence:
            'Hoje ninguém nota. Com um link viral concentrando centenas de cliques por segundo na mesma linha, as escritas esperam a vez no bloqueio e o p99 projetado vai de 14 para 450 ms.',
          hud: { p99: 450 },
        },
        {
          id: 'lote',
          label: 'Somar em memória e gravar tudo de uma vez (em lote) a cada 10 s',
          consequence: 'Uma escrita por link a cada 10 s, não uma por clique. Nenhuma peça nova. Se uma instância cair, perde até 10 s de contagem.',
          hud: {},
        },
        {
          id: 'fila',
          label: 'Publicar cada clique numa fila e consumir em outro serviço',
          consequence: 'Nenhum clique perdido, mas +2 peças para operar e +R$ 400/mês — para uma estatística que ninguém pediu exata.',
          hud: { custo: 720, comp: 4 },
          scene: {
            add: [
              { id: 'fila', kind: 'fila', label: 'Fila de cliques', col: 1, row: 0 },
              { id: 'cons', kind: 'servico', label: 'Contador', col: 2, row: 0 },
            ],
            addLinks: [
              { id: 'app-fila', from: 'app', to: 'fila' },
              { id: 'fila-cons', from: 'fila', to: 'cons' },
            ],
            trace: [
              { link: 'u-app', kind: 'req' },
              { link: 'app-fila', kind: 'fila' },
            ],
          },
        },
      ],
      recommended: 'lote',
      explanation: [
        'A pergunta certa é: **quanta exatidão o negócio precisa?** Ninguém decide nada com a diferença entre 10.482 e 10.479 cliques. Perder até 10 s numa falha é aceitável — e fica registrado.',
        'A fila vai para o estacionamento, com gatilho: se um dia a contagem precisar ser exata (cobrança por clique, por exemplo).',
      ],
      diff: [
        { op: '~', text: 'App: contagem em memória, gravada a cada 10 s' },
        { op: '+', text: 'Estacionamento: fila, se a contagem precisar ser exata' },
      ],
      hud: {},
      scene: {
        update: [
          { id: 'app', meta: 'cliques: lote a cada 10 s' },
          { id: 'park', parts: ['cache · banco a 70% do limite', 'shards · disco 70% cheio', 'fila · se a contagem tiver de ser exata'] },
        ],
        trace: [
          { link: 'u-app', kind: 'req' },
          { link: 'u-app', kind: 'res', reverse: true, note: '302' },
          { link: 'app-db', kind: 'req', note: 'lote' },
        ],
      },
      pratica: { text: 'A gravação em lote vira um comando que insere ou atualiza (upsert):', techs: ['INSERT … ON CONFLICT DO UPDATE'] },
      aprofundar: ['escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache'],
    },
    {
      id: 'mes-6',
      kind: 'problema',
      short: 'Mês 6',
      title: 'Mês 6: as metas estouraram',
      body: [
        'O produto deu certo: **20 milhões de redirecionamentos por dia**, pico de **926 por segundo** (agora 4× a média: o tráfego ficou mais concentrado). Há três dias o p99 está em 180 ms e a disponibilidade do mês caiu para 99,2%.',
        '**Testes de carga** (encher o sistema de pedidos simulados até ele não dar conta) mediram os limites: uma instância do App satura em 1.000 requisições por segundo; o banco aguenta 1.800 leituras por segundo, já descontada a folga. O banco, que a estimativa dava 2 GB em cinco anos, já guarda **98 GB**: são 91 milhões de links. Criou-se muito mais link do que o previsto — cada um recebe uns 40 cliques, não 100.',
        'Olhe onde está a dor: a instância do App usa 93% do processador (**CPU**, quase no limite). O banco está em **51%** do seu limite, com consultas de 1 ms. O gargalo não é o banco.',
        'Aumentar a capacidade do sistema é **escalar**. Com cerca de 400× mais tráfego no pico, a empresa revê o orçamento: até **R$ 1.000/mês**.',
      ],
      conceitos: [
        {
          id: 'saturacao',
          termo: 'Saturação',
          texto: 'Ponto em que um recurso não dá conta de mais pedidos e as respostas passam a esperar a vez. Por isso se planeja usar só uma parte da capacidade.',
        },
        {
          id: 'gargalo',
          termo: 'Gargalo',
          texto: 'O recurso que esgota primeiro e limita o sistema inteiro. Reforçar qualquer outro não muda nada.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Antes de aumentar a capacidade, ache o gargalo. O instinto manda mexer no banco; os números apontam para o App.' },
      diff: [
        { op: '~', text: 'App: sobrecarga (CPU 93%)' },
        { op: '~', text: 'Banco: 51% da capacidade' },
      ],
      hud: { pico: 926, p99: 180, disp: 99.2 },
      hudTargets: { custo: 1000 },
      scene: {
        update: [
          { id: 'app', state: 'sobrecarga', meta: 'CPU 93%' },
          { id: 'db', meta: 'leituras 51% do limite · 98 GB' },
          { id: 'spam', state: 'ok' },
        ],
        trace: [
          { link: 'u-app', kind: 'req' },
          { link: 'u-app', kind: 'req' },
          { link: 'u-app', kind: 'req' },
          { link: 'app-db', kind: 'req' },
          { link: 'app-db', kind: 'res', reverse: true },
          { link: 'u-app', kind: 'res', reverse: true, note: 'resposta em 180 ms' },
        ],
      },
    },
    {
      id: 'escalar',
      kind: 'decisao',
      short: 'Escalar',
      title: 'O que fazer agora?',
      prompt: '926 rps no pico, App saturado, banco a 51%. Qual a mudança?',
      body: [
        'Dá para escalar **verticalmente** (uma máquina maior) ou **horizontalmente** (mais máquinas iguais dividindo o trabalho). Três propostas chegaram na reunião.',
      ],
      conceitos: [
        {
          id: 'balanceador',
          termo: 'Balanceador',
          texto: 'Peça que recebe todas as requisições e as distribui entre as instâncias; se uma cai, para de mandar para ela.',
        },
        {
          id: 'sem-estado',
          termo: 'Sem estado',
          texto: 'Uma instância não guarda nada de que as outras precisem: qualquer uma atende qualquer pedido. O que precisa durar fica no banco.',
        },
        {
          id: 'n-mais-1',
          termo: 'N+1',
          texto: 'Ter uma instância além das N necessárias, para perder uma sem cair.',
        },
      ],
      options: [
        {
          id: 'big-tech',
          label: '"Como as big techs": cache espalhado em várias máquinas, 4 shards e microsserviços',
          consequence:
            'p99 cai para 16 ms — mas com 10 peças para operar, R$ 2.400/mês e 6 a 8 semanas de trabalho. E um cache atrasaria a remoção de links maliciosos.',
          hud: { p99: 16, disp: 99.9, custo: 2400, comp: 10 },
        },
        {
          id: 'maior',
          label: 'Trocar a máquina por uma 2× maior',
          consequence: 'p99 cai para ~40 ms, mas a capacidade só dobra e tudo continua numa única máquina: se ela cair, cai tudo.',
          hud: { p99: 40, disp: 99.5, custo: 560 },
        },
        {
          id: 'horizontal',
          label: '3 instâncias sem estado atrás de um balanceador (N+1)',
          consequence: 'Cada instância a 31% no pico; perdendo uma, as outras ficam a 46%. p99 15 ms, 99,97% de disponibilidade, R$ 700/mês.',
          hud: { p99: 15, disp: 99.97, custo: 700, comp: 3 },
        },
      ],
      recommended: 'horizontal',
      explanation: [
        'O App é **sem estado** no que importa: os links ficam no banco, e a única coisa em memória é a contagem em lote, que tolera perder 10 s. Por isso replicá-lo é barato. Duas instâncias aguentam a carga; a terceira é para perder uma sem cair — isso é **N+1**.',
        'Cache e shards continuam no estacionamento com gatilhos medidos: cache quando o banco passar de 70% do limite (1.260 leituras/s); shards quando o disco passar de 70%.',
      ],
      diff: [
        { op: '+', text: 'Balanceador' },
        { op: '+', text: 'App × 3 instâncias' },
        { op: '~', text: 'p99: 180 → 15 ms' },
      ],
      hud: { p99: 15, disp: 99.97, custo: 700, comp: 3 },
      scene: {
        add: [
          { id: 'lb', kind: 'balanceador', label: 'Balanceador', col: 1, row: 1 },
          { id: 'app2', kind: 'servico', label: 'App 2', col: 2, row: 1 },
          { id: 'app3', kind: 'servico', label: 'App 3', col: 2, row: 2 },
        ],
        update: [{ id: 'app', label: 'App 1', row: 0, state: 'ok', meta: 'CPU 31%', parts: [] }],
        removeLinks: ['u-app', 'spam-app', 'app-db'],
        addLinks: [
          { id: 'app-db', from: 'app', to: 'db' }, // as três ligações App→Banco ficam iguais
          { id: 'u-lb', from: 'u', to: 'lb' },
          { id: 'spam-lb', from: 'spam', to: 'lb' },
          { id: 'lb-app', from: 'lb', to: 'app' },
          { id: 'lb-app2', from: 'lb', to: 'app2' },
          { id: 'lb-app3', from: 'lb', to: 'app3' },
          { id: 'app2-db', from: 'app2', to: 'db' },
          { id: 'app3-db', from: 'app3', to: 'db' },
        ],
        trace: [
          { link: 'u-lb', kind: 'req' },
          { link: 'lb-app2', kind: 'req' },
          { link: 'app2-db', kind: 'req' },
          { link: 'app2-db', kind: 'res', reverse: true },
          { link: 'lb-app2', kind: 'res', reverse: true },
          { link: 'u-lb', kind: 'res', reverse: true, note: '302' },
        ],
      },
      objetivo: 4,
      pratica: { text: 'Balanceadores comuns:', techs: ['Nginx', 'HAProxy', 'balanceador gerenciado da nuvem'] },
      aprofundar: [
        'escalabilidade-e-performance/11-escala-vertical-e-horizontal',
        'escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache',
      ],
    },
    {
      id: 'conta',
      kind: 'tradeoff',
      short: 'Conta',
      title: 'O que ganhamos e o que pagamos',
      body: [
        'Ganhamos: perder uma instância não derruba nada, e o p99 voltou para baixo da meta.',
        'Pagamos: o custo subiu 2,2×; o deploy agora precisa ser gradual (uma instância por vez); e há três fontes de lote de cliques em vez de uma. O estacionamento continua cheio — e vigiado: o banco está em 51% do limite (o gatilho do cache é 70%) e os 98 GB ocupam 20% do disco de 500 GB (o gatilho de dividir é 70%).',
      ],
      diff: [{ op: '~', text: 'Estacionamento: banco 51% (gatilho 70%) · disco 20% (gatilho 70%)' }],
      hud: {},
      scene: {
        update: [{ id: 'park', meta: 'banco 51% (gatilho 70%) · disco 20% (gatilho 70%)' }],
      },
      aprofundar: ['planejamento-e-requisitos/04-analise-de-trade-offs'],
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Decisões registradas',
      body: [
        'Em seis meses, o sistema foi de 1 para 3 tipos de peça (balanceador, App, banco), e **cada acréscimo foi justificado por um número**. O que ficou de fora não foi esquecido: está no estacionamento, com gatilho.',
        'Cada decisão vira um **registro de decisão** de uma frase — contexto, escolha, porquê. É isso que deixa a próxima pessoa entender o sistema sem refazer a investigação.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Planejar é escolher o mais simples que atende aos números de hoje e anotar o que muda amanhã.',
      },
      diff: [{ op: '+', text: '8 decisões registradas' }],
      hud: {},
      scene: {},
      aprofundar: ['decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura'],
    },
  ],
} satisfies Case;
