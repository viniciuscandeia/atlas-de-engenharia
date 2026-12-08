import type { Case } from './types';
import { encurtador } from './encurtador-de-url';

// Segunda metade do encurtador: o sistema do primeiro caso, seis meses depois.
// Números do HUD saem das premissas (docs/planejamento/stack-e-roteiro.md).

export const encurtadorCrescimento = {
  id: 'encurtador-crescimento',
  locale: 'pt-br',
  title: 'Encurtador de URL: o crescimento',
  summary: 'Seis meses depois: golpistas, cliques para contar e um link viral. Crescer só quando um número pede.',
  minutes: 15,
  formato: 'caso',
  modulo: '04-arquivos-e-segundo-plano',
  prerequisitos: ['encurtador-de-url'],
  objetivos: [
    'Projetar contra abuso e para remoção rápida',
    'Escolher quanta exatidão uma contagem precisa',
    'Aumentar a capacidade só quando um número pede',
  ],
  premises: [
    { id: 'P1', text: 'Lançamento: 1.000 links/dia; leitura:escrita 100:1; pico = 2× a média.' },
    { id: 'P3', text: 'Mês 6 (medido): 50 mil links/dia; 20 milhões de redirecionamentos/dia; pico = 4× a média.' },
    { id: 'P4', text: 'Uma instância satura em 1.000 rps; mirar 60% de uso.' },
    { id: 'P5', text: 'O banco satura em 3.000 leituras/s; 1.800/s utilizáveis.' },
    { id: 'P7', text: 'Um link viral recebe 40% do pico.' },
  ],
  metrics: encurtador.metrics,
  steps: [
    {
      id: 'recap',
      kind: 'solucao',
      short: 'Onde paramos',
      title: 'O encurtador no ar',
      body: [
        'No primeiro caso, o encurtador foi ao ar: um **App** dividido em três módulos (links, estatísticas, moderação), um **banco relacional** com índice único no código, códigos aleatórios de 7 caracteres e redirecionamento **302** sem guardar a resposta. Tudo medido, com um SLO de 99,9%.',
        'No estacionamento, duas decisões adiadas com gatilho: cache, se o banco passar de 70% do que aguenta; shards, se o disco passar de 70%. Agora o sistema começa a ser usado de verdade, e aparecem problemas que nenhuma conversa previu.',
      ],
      callout: { tone: 'ideia', text: 'Crescer não é adivinhar o futuro: é reagir a números, com as decisões já anotadas.' },
      diff: [{ op: '+', text: 'O sistema do primeiro caso' }],
      hud: { pico: 2.3, p99: 14, disp: 99.95, custo: 320, comp: 2, abuso: null },
      hudTargets: { p99: 50, disp: 99.9, custo: 500, abuso: 1 },
      scene: {
        add: [
          { id: 'u', kind: 'cliente', label: 'Usuário', col: 0, row: 1 },
          { id: 'app', kind: 'servico', label: 'App', col: 2, row: 1, parts: ['links', 'estatísticas', 'moderação'], meta: 'SLO 99,9% · medido' },
          { id: 'db', kind: 'banco', label: 'Banco relacional', col: 3, row: 1, meta: 'tabela links' },
          { id: 'dest', kind: 'externo', label: 'Site de destino', col: 4, row: 1 },
          { id: 'park', kind: 'nota', label: 'Estacionamento', col: 0, row: 2, state: 'adiado', parts: ['cache · banco a 70% do limite', 'shards · disco 70% cheio'] },
        ],
        addLinks: [
          { id: 'u-app', from: 'u', to: 'app', label: 'GET /abc' },
          { id: 'u-dest', from: 'u', to: 'dest', label: 'segue o redirecionamento', dashed: true },
          { id: 'app-db', from: 'app', to: 'db', label: 'busca por código' },
        ],
        trace: [
          { link: 'u-app', kind: 'req' },
          { link: 'app-db', kind: 'req' },
          { link: 'app-db', kind: 'res', reverse: true },
          { link: 'u-app', kind: 'res', reverse: true, note: '302' },
          { link: 'u-dest', kind: 'req' },
        ],
      },
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: "Lembra do primeiro caso?",
      prompt: "Um link curto foi denunciado como golpe. Por que dá para tirá-lo do ar na hora, até para quem já recebeu o link?",
      body: [
        "Uma pergunta do caso anterior, antes de seguir. Responda de cabeça.",
      ],
      options: [
        {
          id: 'aleatorio',
          label: "O código é aleatório, então ninguém mais acha o link",
          consequence:
            "Aleatório dificulta adivinhar, mas quem já recebeu o link continua clicando nele.",
          hud: {},
        },
        {
          id: '302',
          label: "Toda visita passa pelo App: a resposta é 302",
          consequence:
            "Isso: o navegador não guardou a resposta, então cada clique pergunta ao App, que já sabe que o link caiu.",
          hud: {},
        },
        {
          id: 'indice',
          label: "O banco tem índice único no código do link",
          consequence:
            "O índice acha o link rápido e impede códigos repetidos; não tira nada do ar.",
          hud: {},
        },
      ],
      recommended: '302',
      explanation: [
        "Decisões antigas pagam dividendos: o 302 do primeiro caso é o que torna possível a moderação deste.",
      ],
      diff: [],
      hud: {},
      scene: {},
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
      prompt: 'Golpistas estão criando links que levam a páginas falsas. O que muda na criação de links?',
      body: ['Qualquer defesa tem custo para quem é legítimo. A pergunta é onde pôr a **fricção** (o esforço extra exigido de quem cria um link).'],
      conceitos: [
        {
          id: 'limite-por-origem',
          termo: 'Limite por origem',
          texto: 'Teto de pedidos por endereço IP ou por conta num período. Passou do teto, o App recusa com o código HTTP **429** ("pedidos demais").',
          aprofunda: 'limite-de-uso-e-cotas',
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
          label: 'Pôr mais gente revisando denúncias',
          consequence: 'Continua dependendo de alguém denunciar. Cai para ~24 h, ainda 24× a meta, e custa uma pessoa.',
          hud: { abuso: 24 },
        },
        {
          id: 'captcha',
          label: 'Exigir login e um desafio "marque os semáforos" de todo mundo',
          consequence: 'A criação legítima cai ~30%. Robôs pagam serviços que resolvem esses desafios (os CAPTCHAs); o abuso só cai à metade.',
          hud: { abuso: 36 },
        },
        {
          id: 'camadas',
          label: 'Limitar por origem, checar o destino e derrubar na hora',
          consequence:
            'Anônimo cria até 10 links por dia; só http e https são aceitos; um serviço de reputação (que diz se o endereço está em listas de golpe) confere cada destino em segundo plano; um link derrubado para de funcionar na hora, porque toda visita passa pelo App.',
          hud: { abuso: 0.5 },
        },
      ],
      recommended: 'camadas',
      explanation: [
        'Nenhuma camada sozinha resolve; juntas, deixam o abuso caro e curto. A remoção imediata só é possível por causa do **302** do primeiro caso: decisões antigas pagando dividendos.',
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
      objetivo: 0,
      pratica: { text: 'Serviços usados nessas camadas:', techs: ['Google Safe Browsing', 'URLhaus (abuse.ch)'] },
      aprofundar: ['seguranca-por-design/18-abuso-e-fraude'],
    },
    {
      id: 'cliques',
      kind: 'decisao',
      short: 'Cliques',
      title: 'O produto quer contar cliques',
      prompt: 'O produto quer mostrar quantos cliques cada link recebeu. Como você soma cada clique?',
      body: [
        'Parece trivial. Mas pense no **link viral**: 40% do tráfego indo para a mesma linha do banco.',
      ],
      conceitos: [
        {
          id: 'instancia',
          termo: 'Instância',
          texto: 'Uma cópia do App em execução. Hoje há uma; se ela cair, o que estava só na memória dela se perde.',
          formas: ['instâncias'],
          aprofunda: 'mais-de-um-servidor',
        },
        {
          id: 'bloqueio-de-linha',
          termo: 'Bloqueio de linha',
          texto: 'Enquanto uma escrita altera uma linha do banco, as outras escritas na mesma linha esperam a vez.',
          aprofunda: 'edicao-concorrente',
        },
      ],
      options: [
        {
          id: 'update',
          label: 'Somar 1 no banco a cada clique',
          consequence:
            'Hoje ninguém nota. Com um link viral concentrando centenas de cliques por segundo na mesma linha, as escritas esperam a vez no bloqueio e o p99 projetado vai de 14 para 450 ms.',
          hud: { p99: 450 },
        },
        {
          id: 'lote',
          label: 'Somar na memória e gravar tudo de uma vez a cada 10 s',
          consequence: 'Uma escrita por link a cada 10 s, não uma por clique. Nenhuma peça nova. Se uma instância cair, perde até 10 s de contagem.',
          hud: {},
        },
        {
          id: 'fila',
          label: 'Mandar cada clique para uma fila e somar em outro programa',
          consequence: 'A fila guarda cada clique até o outro programa somar, no ritmo dele: nenhum clique perdido. Mas são +2 peças para operar e +R$ 400/mês, para uma estatística que ninguém pediu exata.',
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
      objetivo: 1,
      aprofundar: ['escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache'],
    },
    {
      id: 'mes-6',
      kind: 'problema',
      short: 'Mês 6',
      title: 'Mês 6: as metas estouraram',
      body: [
        'O produto deu certo: **20 milhões de redirecionamentos por dia**, pico de **926 por segundo** (agora 4× a média: o tráfego ficou mais concentrado). Há três dias o p99 está em 180 ms e a disponibilidade do mês caiu para 99,2%.',
        '**Testes de carga** (encher o sistema de pedidos simulados até ele não dar conta) mediram os limites: uma instância do App satura em 1.000 requisições por segundo; o banco aguenta 1.800 leituras por segundo, já descontada a folga. O banco já guarda **9 milhões de links** (cerca de 7 GB): o produto cria 50 mil links por dia, 50× o previsto, e cada um recebe uns 400 cliques, não 100. Nesse ritmo, a estimativa de 2 GB em cinco anos vira ~100 GB.',
        'Olhe onde está a dor: a instância do App usa 93% do processador (**CPU**, quase no limite). O banco está em **51%** do seu limite, com consultas de 1 ms. O gargalo não é o banco.',
        'Aumentar a capacidade do sistema é **escalar**. Com cerca de 400× mais tráfego no pico, a empresa revê o orçamento: até **R$ 1.000/mês**.',
      ],
      conceitos: [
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
          { id: 'db', meta: 'leituras 51% do limite · 7 GB' },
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
      prompt: 'No pico chegam 926 pedidos por segundo. O App não dá conta, e o banco usa metade do que aguenta. O que você muda?',
      body: [
        'Dá para escalar **verticalmente** (uma máquina maior) ou **horizontalmente** (mais máquinas iguais dividindo o trabalho). Três propostas chegaram na reunião.',
      ],
      conceitos: [
        {
          id: 'balanceador',
          termo: 'Balanceador',
          texto: 'Peça que recebe todas as requisições e as distribui entre as instâncias; se uma cai, para de mandar para ela.',
          formas: ['balanceadores'],
          aprofunda: 'mais-de-um-servidor',
        },
        {
          id: 'sem-estado',
          termo: 'Sem estado',
          texto: 'Uma instância não guarda nada de que as outras precisem: qualquer uma atende qualquer pedido. O que precisa durar fica no banco.',
          aprofunda: 'mais-de-um-servidor',
        },
      ],
      options: [
        {
          id: 'big-tech',
          label: 'Copiar as big techs: cache em várias máquinas, banco dividido em 4 e microsserviços',
          consequence:
            'p99 cai para 16 ms — mas com 10 peças para operar, R$ 2.400/mês e 6 a 8 semanas de trabalho. E cada link removido por abuso precisa ser apagado também do cache.',
          hud: { p99: 16, disp: 99.9, custo: 2400, comp: 10 },
        },
        {
          id: 'maior',
          label: 'Trocar por uma máquina maior',
          consequence: 'p99 cai para ~40 ms, mas a capacidade só dobra e tudo continua numa única máquina: se ela cair, cai tudo.',
          hud: { p99: 40, disp: 99.95, custo: 560 },
        },
        {
          id: 'horizontal',
          label: 'Rodar 3 cópias iguais do App, com uma de folga',
          consequence: 'Cada instância a 31% no pico; perdendo uma, as outras ficam a 46%. p99 15 ms, 99,97% de disponibilidade, R$ 700/mês.',
          hud: { p99: 15, disp: 99.97, custo: 700, comp: 3 },
        },
      ],
      recommended: 'horizontal',
      explanation: [
        'O App é **sem estado** no que importa: os links e os limites por origem ficam no banco, e a única coisa em memória é a contagem em lote, que tolera perder 10 s. Por isso replicá-lo é barato. Duas instâncias aguentam a carga; a terceira é para perder uma sem cair.',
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
      objetivo: 2,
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
        'Ganhamos: perder uma instância do App não derruba nada, e o p99 voltou para baixo da meta. Mas o banco continua sendo peça única: se ele cair, cai tudo. Por enquanto isso cabe no SLO de 99,9%; um banco de reserva vai para o estacionamento.',
        'Pagamos: o custo subiu 2,2×; o deploy agora precisa ser gradual (uma instância por vez); e há três fontes de lote de cliques em vez de uma. O estacionamento continua cheio — e vigiado: o banco está em 51% do limite (o gatilho do cache é 70%) e os ~7 GB ocupam 7% do disco de 100 GB (o gatilho de dividir é 70%; nesse ritmo, uns 5 anos).',
      ],
      diff: [
        { op: '~', text: 'Estacionamento: banco 51% (gatilho 70%) · disco 7% (gatilho 70%)' },
        { op: '+', text: 'Estacionamento: banco de reserva, se uma queda do banco estourar o SLO' },
      ],
      hud: {},
      scene: {
        update: [
          {
            id: 'park',
            meta: 'banco 51% (gatilho 70%) · disco 7% (gatilho 70%)',
            parts: [
              'cache · banco a 70% do limite',
              'shards · disco 70% cheio',
              'fila · se a contagem tiver de ser exata',
              'banco de reserva · se uma queda estourar o SLO',
            ],
          },
        ],
      },
      conceitos: [
        {
          id: 'n-mais-1',
          termo: 'N+1',
          texto: 'Ter uma instância além das N necessárias, para perder uma sem cair. Aqui, N = 2 e há 3.',
          aprofunda: 'mais-de-um-servidor',
        },
      ],
      aprofundar: ['planejamento-e-requisitos/04-analise-de-trade-offs'],
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: "Os ingressos do show",
      prompt: "Um site de ingressos vende um show em 10 minutos. No pico, o programa do site usa 95% do processador; o banco, 30% do que aguenta. O que você muda primeiro?",
      body: [
        "Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.",
      ],
      options: [
        {
          id: 'copias',
          label: "Mais cópias do site, atrás de um balanceador",
          consequence:
            "O gargalo é o processador do site: mais cópias dividem o trabalho, e o banco a 30% aguenta. Mesmo raciocínio do mês 6.",
          hud: {},
        },
        {
          id: 'banco',
          label: "Um banco maior, porque é onde ficam os ingressos",
          consequence:
            "O banco está a 30%: reforçá-lo não muda nada enquanto o site estiver no limite.",
          hud: {},
        },
        {
          id: 'cache',
          label: "Pôr cache em tudo, antes do show, por garantia",
          consequence:
            "Ingresso muda a cada venda: o cache mostraria lugares já vendidos, e o gargalo continua no site.",
          hud: {},
        },
      ],
      recommended: 'copias',
      explanation: [
        "Ache o **gargalo** antes de mexer: o número aponta para a peça que esgota primeiro.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Decisões registradas',
      body: [
        'Em seis meses, o sistema foi de 2 para 3 tipos de peça (balanceador, App, banco), e **cada acréscimo foi justificado por um número**. O que ficou de fora não foi esquecido: está no estacionamento, com gatilho.',
        'Cada decisão vira um **registro de decisão** de uma frase — contexto, escolha, porquê. É isso que deixa a próxima pessoa entender o sistema sem refazer a investigação.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Planejar é escolher o mais simples que atende aos números de hoje e anotar o que muda amanhã.',
      },
      diff: [{ op: '+', text: '3 decisões registradas (8 com o primeiro caso)' }],
      hud: {},
      scene: {},
      aprofundar: ['decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura'],
    },
  ],
} satisfies Case;
