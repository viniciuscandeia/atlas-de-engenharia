import type { Case } from './types';

// Números do HUD saem das premissas (docs/planejamento/stack-e-roteiro.md).
// Rps, armazenamento e instâncias são calculados; p99, disponibilidade e custo são ilustrativos.

export const encurtador = {
  id: 'encurtador-de-url',
  locale: 'pt-br',
  title: 'Encurtador de URL',
  summary:
    'Do pedido vago ao primeiro sistema no ar: o que precisa ser bom, quanto ele aguenta e as decisões difíceis de desfazer.',
  minutes: 15,
  formato: 'caso',
  modulo: '01-fundamentos',
  prerequisitos: ['mural-de-avisos'],
  objetivos: [
    'Transformar um pedido vago em requisitos medidos',
    'Estimar a carga antes de desenhar',
    'Escolher estrutura, dados e identificadores sem exagero',
    'Pôr no ar o mínimo, de ponta a ponta, e medir',
  ],
  premises: [
    { id: 'P1', text: 'Lançamento: 1.000 links/dia; leitura:escrita 100:1; pico = 2× a média.' },
    { id: 'P2', text: '500 B por link × 5 anos × 1,5 (índices) ÷ 0,7 (ocupação do disco).' },
    { id: 'P6', text: 'Códigos base62 de 7 caracteres: 3,5 × 10¹² combinações.' },
  ],
  metrics: [
    { id: 'pico', curto: 'Pico', label: 'Pico de acessos', unit: 'rps', origem: 'calculado', better: 'neutral', format: 'dec1', icon: 'atividade' },
    { id: 'p99', curto: 'p99', label: 'Latência p99', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
    { id: 'disp', curto: 'No ar', label: 'Disponibilidade', unit: '%', origem: 'ilustrativo', better: 'up', format: 'dec2', icon: 'escudo' },
    { id: 'custo', curto: 'Custo', label: 'Custo', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
    { id: 'comp', curto: 'Peças', label: 'Tipos de peça', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'pecas' },
    { id: 'abuso', curto: 'Abuso', label: 'Remover abuso', unit: 'h', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'bandeira' },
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
        'Acima do diagrama fica o **painel**. Ele mostra o **pico de acessos** (quantos pedidos chegam por segundo no momento mais movimentado), a **latência p99** (quanto a resposta demora nos 1% piores casos, visto na primeira lição; aqui, medida no servidor, sem a viagem pela internet), a **disponibilidade** (quanto tempo o sistema fica no ar), o **custo** por mês, quantos **tipos de peça** há para operar e quanto tempo leva para **remover abuso** (tirar do ar um link de golpe). Cada "?" vira número nos próximos passos, menos o abuso: esse só dá para medir quando aparecer o primeiro golpe.',
        'Carga e espaço em disco saem de contas; latência, disponibilidade e custo, marcados com **≈**, são estimativas plausíveis, para comparar opções.',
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
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: "Lembra do mural?",
      prompt: "No mural do condomínio, um morador sugeriu pôr cache \"por garantia\". O que decidiu a resposta?",
      body: [
        "Uma pergunta do caso anterior, antes de começar. Responda de cabeça.",
      ],
      options: [
        {
          id: 'numero',
          label: "A conta: no pico, o mural já abria rápido",
          consequence:
            "Isso: 1 acesso por segundo e 150 ms para abrir. O cache resolveria um problema que não existia.",
          hud: {},
        },
        {
          id: 'moda',
          label: "O costume: cache é sempre bom ter, então entrou",
          consequence:
            "Não entrou: cada peça a mais custa dinheiro e traz defeito próprio, como mostrar aviso velho.",
          hud: {},
        },
        {
          id: 'preco',
          label: "O preço: R$ 20 por mês é caro para um condomínio",
          consequence:
            "O preço pesou pouco. Mesmo de graça, o cache traria aviso velho sem ganho que alguém notasse.",
          hud: {},
        },
      ],
      recommended: 'numero',
      explanation: [
        "Neste caso o volume é muito maior, mas a regra é a mesma: cada peça entra quando um número pede.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'atributos',
      kind: 'decisao',
      short: 'Requisitos',
      title: 'O que precisa ser bom?',
      prompt: 'Você tem uma hora com a líder para definir o que o encurtador precisa cumprir. O que sai dessa conversa?',
      body: [
        'Um encurtador faz duas coisas: **criar** um link curto e **redirecionar** quem clica nele. Elas não têm o mesmo peso — cada link criado é clicado muitas vezes.',
        'Além do que o sistema **faz** (as **funcionalidades**), importa **quão bem** ele faz: quão rápido responde, quanto tempo fica no ar, quanto custa manter. Cada uma dessas qualidades é um **atributo de qualidade** — e são eles, mais que a lista de funcionalidades, que decidem a **arquitetura**: quais peças o sistema tem e como elas se ligam.',
        'Funcionalidades e atributos juntos formam os **requisitos**: o que o sistema precisa atender. Escolha o que levar para o documento de requisitos.',
      ],
      options: [
        {
          id: 'tudo',
          label: 'Pedir tudo no máximo: bilhões de links e 99,999% no ar',
          consequence:
            'Ninguém discorda, mas nada mais pode ser decidido: toda opção "barata" viola alguma meta. O custo projetado passa de R$ 15 mil/mês antes do primeiro usuário.',
          hud: { custo: 15000 },
        },
        {
          id: 'medidos',
          label: 'Fechar 3 ou 4 metas com número e anotar o que não importa agora',
          consequence:
            'As metas viram linhas no painel: redirecionar rápido, ficar no ar, remover link malicioso depressa, custar pouco. Criar link pode ser mais lento.',
          hud: {},
        },
        {
          id: 'depois',
          label: 'Combinar só as funções e deixar rapidez e segurança para depois do lançamento',
          consequence:
            'Você entrega rápido, mas os requisitos aparecem com o sistema já em uso, como falhas que os usuários sentem. O painel fica sem metas para comparar.',
          hud: {},
          scene: { update: [{ id: 'q', meta: 'sem metas: nada para comparar' }] },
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
        'Algumas decisões são **difíceis de desfazer**: o formato do código curto (está em links impressos), o tipo de redirecionamento (mais adiante), quem é dono dos dados (qual parte do sistema guarda cada dado e é a única que pode alterá-lo). Essas precisam de cuidado agora.',
        'Outras podem esperar, como **cache** e **shards**: nada do que você fizer agora impede de acrescentá-las depois. Isto é um **trade-off** — uma escolha em que ganhar uma coisa custa outra: adiar poupa trabalho hoje e exige vigiar amanhã. Para elas, não decida "sim" ou "não": anote **o número que disparará a mudança** — o **gatilho**.',
        'Todo recurso tem um limite: quantas leituras por segundo o banco aguenta, quanto cabe no disco. O gatilho fica antes do limite — aqui, em 70% — para sobrar tempo de agir. Essa lista de decisões adiadas é o **estacionamento**, no canto do diagrama: "cache · banco a 70% do limite" lê-se "pôr cache quando o banco chegar a 70% do que aguenta".',
      ],
      conceitos: [
        {
          id: 'shard',
          termo: 'Shard',
          texto: 'Cada pedaço de um banco dividido em vários, quando os dados não cabem mais num só. Dividir é fácil de desenhar e difícil de operar.',
          formas: ['shards'],
          aprofunda: 'dividir-os-dados',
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
      prompt: 'O time tem 3 pessoas e o pico é de 2,3 pedidos por segundo. Como você organiza o código?',
      body: [
        'O sistema cuida de três assuntos: os **links** (criar e redirecionar), as **estatísticas** de cliques e a **moderação** (tirar do ar o que for abuso). A pergunta é como separá-los. No diagrama, o **App** é o programa do encurtador.',
      ],
      conceitos: [
        {
          id: 'monolito-modular',
          termo: 'Monolito modular',
          texto: 'Um programa só (**monolito**), dividido por dentro em **módulos**: partes que só se chamam por funções combinadas e não mexem nos dados umas das outras — essas são as **fronteiras**.',
          formas: ['monolito'],
        },
        {
          id: 'microsservicos',
          termo: 'Microsserviços',
          texto: 'Cada assunto vira um programa separado (um **serviço**), com deploy próprio; eles conversam pela rede.',
          aprofunda: 'quando-separar-um-servico',
        },
      ],
      options: [
        {
          id: 'modular',
          label: 'Fazer um programa só, dividido em três módulos separados',
          consequence: 'Uma caixa só para operar. Cada módulo é dono dos seus dados; dá para separar depois se um número pedir.',
          hud: { custo: 250, comp: 1 },
        },
        {
          id: 'micro',
          label: 'Fazer um programa para cada assunto',
          consequence:
            'Seis tipos de peça para operar (três serviços e as peças que os conectam). Cada redirecionamento atravessa a rede interna: p99 projetado em ~25 ms, contra ~14 ms num processo só. Custo ~R$ 1.100.',
          hud: { custo: 1100, comp: 6, p99: 25 },
          scene: {
            remove: ['q'],
            add: [
              { id: 'm2', kind: 'servico', label: 'links', col: 2, row: 1 },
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
          label: 'Fazer funções avulsas que a nuvem liga a cada pedido e cobra por chamada',
          consequence:
            'Funções avulsas (o modelo **serverless**) são quase grátis no começo (~R$ 40). Mas, sem uso, a nuvem desliga a função, e quem chega depois espera ela religar: o p99 vai a ~400 ms, 8× a meta. E o custo cresce junto com os cliques.',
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
        { op: '+', text: 'App com 3 módulos' },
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
            parts: ['links', 'estatísticas', 'moderação'],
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
      prompt: 'Cada link vira um registro com código, destino, dono, data e status. Onde você guarda esses registros?',
      body: [
        'O acesso dominante é **buscar um link pelo código**. Mas a moderação também precisa listar links por dono e por status.',
      ],
      options: [
        {
          id: 'relacional',
          label: 'Guardar num banco relacional, com índice único no código',
          consequence: 'Busca por código em ~1 ms. Listar por dono e moderar são consultas comuns. Cabe com folga nos 2 GB.',
          hud: { custo: 320, comp: 2 },
        },
        {
          id: 'chave-valor',
          label: 'Guardar num banco que só busca pela chave, espalhado por várias máquinas',
          consequence:
            'Esse tipo de banco (chave-valor, espalhado por várias máquinas) acha pela chave muito rápido. Mas cada listagem da moderação exige montar e manter, por conta própria, uma segunda forma de busca. E o mínimo de máquinas que esse banco exige custa mais.',
          hud: { custo: 650, comp: 2 },
        },
        {
          id: 'memoria',
          label: 'Guardar tudo só num cache em memória',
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
      prompt: 'O código curto vai parar em cartazes e mensagens e nunca mais muda. Como você gera cada código?',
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
          id: 'colisao',
          termo: 'Colisão',
          texto: 'Dois links recebendo o mesmo código. O índice único do passo anterior faz o banco recusar o segundo, e o App sorteia outro.',
          formas: ['colisões'],
        },
      ],
      options: [
        {
          id: 'sequencial',
          label: 'Contar em sequência: 1, 2, …, a, b, …',
          consequence:
            'Simples e curto, mas todo código seguinte é válido: dá para percorrer todos os códigos, copiar todos os links e saber quantos você tem.',
          hud: {},
          scene: { update: [{ id: 'app', meta: 'código: 1, 2, 3… (fácil de adivinhar)' }] },
        },
        {
          id: 'aleatorio',
          label: 'Sortear 7 letras e números; se já existir, sortear de novo',
          consequence:
            '3,5 trilhões de combinações. Mesmo que um dia existam 91 milhões de links, um curioso precisa de ~39 mil tentativas para achar um, e bloquear quem erra muitos códigos seguidos faz cada acerto levar horas.',
          hud: {},
        },
        {
          id: 'hash',
          label: 'Calcular um resumo do endereço de destino e cortar em 7 caracteres',
          consequence:
            'Esse resumo (um **hash**: a mesma URL gera sempre o mesmo código) revela se alguém já encurtou aquela URL, e cortado em 7 caracteres ainda colide: você precisa do mesmo tratamento de colisão da opção aleatória.',
          hud: {},
          scene: { update: [{ id: 'app', meta: 'código: resumo da URL · revela e colide' }] },
        },
      ],
      recommended: 'aleatorio',
      explanation: [
        'Identificador público é decisão de **mão única**: depois de impresso, você vive com ele. O aleatório não vaza volume nem ordem.',
        'E as colisões? Com 91 milhões de links, 1 em cada ~38 mil códigos novos já existe. O índice único recusa, o App sorteia de novo, e depois de 3 tentativas seguidas desiste e avisa um erro. É raro por link, mas acontece todo dia: precisa estar no código, não ser tratado como surpresa.',
        'Atenção: código difícil de adivinhar **não é proteção**: quem recebe o link, abre. Se um dia existir "link privado", ele precisa de outra proteção.',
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
      short: '301/302',
      title: 'Redirecionamento permanente ou temporário?',
      prompt: 'Alguém abre o link curto e o App manda o navegador para o destino. Que tipo de resposta o App usa?',
      body: [
        'O HTTP tem dois jeitos principais de redirecionar. **301** diz "mudou para sempre": o navegador e os servidores no caminho podem guardar a resposta e nunca mais perguntar. **302** diz "por enquanto": toda visita volta a perguntar. Toda resposta HTTP leva **cabeçalhos**: linhas extras com instruções para quem a recebe. O cabeçalho `Cache-Control: no-store` diz "não guarde esta resposta".',
        'Lembre da meta: link malicioso removido em até 1 hora.',
      ],
      options: [
        {
          id: '301',
          label: 'Responder 301 (permanente): o navegador guarda e não volta a perguntar',
          consequence:
            'Quem já visitou não passa mais pelo App: um link derrubado continua levando ao golpe, e as estatísticas perdem as visitas repetidas.',
          hud: { abuso: 720 },
        },
        {
          id: '302',
          label: 'Responder 302 (temporário) e pedir para não guardar a resposta',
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
        'Antes de qualquer refinamento, o sistema mínimo vai para **produção** (o ambiente que os usuários de verdade acessam), **de ponta a ponta**: um pipeline que compila (build), testa e publica (deploy); um teste que cria e redireciona um link; cópia de segurança diária.',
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
        {
          id: 'slo',
          termo: 'SLO',
          texto: 'Objetivo de nível de serviço: a meta medida que o time promete cumprir, como "99,9% das requisições respondidas em 28 dias".',
        },
      ],
      callout: { tone: 'ideia', text: 'Medir vem antes de otimizar: os próximos passos só existem porque há números.' },
      diff: [
        { op: '+', text: 'Pipeline, teste ponta a ponta, cópia de segurança' },
        { op: '+', text: 'Métricas e SLO de 99,9%' },
      ],
      hud: { p99: 14, disp: 99.95, custo: 320 },
      scene: { update: [{ id: 'app', meta: 'SLO 99,9% · medido' }] },
      pratica: { text: 'Ferramentas comuns para coletar essas medições:', techs: ['OpenTelemetry', 'Prometheus'] },
      objetivo: 3,
      aprofundar: ['observabilidade-e-operacao/12-slo-e-error-budget'],
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: "O número do pedido",
      prompt: "Uma loja on-line mostra ao cliente o código do pedido, que vai em e-mails e no atendimento. Como gerar esse código?",
      body: [
        "Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.",
      ],
      options: [
        {
          id: 'sequencia',
          label: "Numerar em sequência: 1001, 1002…, fácil de ditar no telefone",
          consequence:
            "Fácil de ditar, mas qualquer cliente descobre quantos pedidos a loja fez (compre hoje e amanhã e subtraia) e pode tentar ver o pedido 1003 de outra pessoa.",
          hud: {},
        },
        {
          id: 'aleatorio',
          label: "Sortear 8 letras e números, de novo se repetir",
          consequence:
            "Não revela volume nem deixa adivinhar pedidos alheios; com 8 posições, colisão é rara e o índice único resolve.",
          hud: {},
        },
        {
          id: 'cpf',
          label: "Usar o CPF do cliente seguido da data do pedido",
          consequence:
            "Expõe uma informação pessoal em todo e-mail, e dois pedidos do mesmo cliente no mesmo dia colidem.",
          hud: {},
        },
      ],
      recommended: 'aleatorio',
      explanation: [
        "Mesmo raciocínio do código curto: identificador público é decisão de mão única. Aleatório não vaza volume, e o índice único cuida das colisões.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'No ar, medido e com o estacionamento cheio',
      body: [
        'Do pedido vago saíram metas com número, uma conta de 2,3 por segundo no pico e um sistema de duas peças: um **App** em três módulos e um **banco relacional**. As decisões difíceis de desfazer, o formato do código e o tipo de redirecionamento, foram tomadas com cuidado; as outras foram para o estacionamento, com gatilho.',
        'Cada decisão vira um **registro de decisão** de uma frase: contexto, escolha, porquê. O que acontece quando o sistema é usado de verdade, com golpistas e um link viral, é o caso **Encurtador de URL: o crescimento**, no módulo 03.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Planejar é escolher o mais simples que atende aos números de hoje e anotar o que muda amanhã.',
      },
      diff: [{ op: '+', text: '5 decisões registradas' }],
      hud: {},
      scene: {},
      aprofundar: ['decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura'],
    },
  ],
} satisfies Case;
