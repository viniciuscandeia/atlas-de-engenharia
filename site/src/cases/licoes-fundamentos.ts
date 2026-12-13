import type { Case } from './types';

// Lições do módulo 01. Fio condutor: a Padaria Bom Grão e o site dela.
// Os números são ilustrativos, mas as contas fecham: médias, p99, pico e taxa de acerto saem das premissas.

export const abrirUmLink = {
  id: 'o-que-acontece-ao-abrir-um-link',
  locale: 'pt-br',
  title: 'O que acontece ao abrir um link',
  summary: 'Requisição, resposta e por que medir a latência p99.',
  minutes: 10,
  formato: 'licao',
  modulo: '01-fundamentos',
  objetivos: [
    'Seguir o caminho de um pedido do celular ao servidor e de volta',
    'Ler o código de status de uma resposta',
    'Medir a demora pelos piores casos, não pela média',
  ],
  premises: [
    { id: 'P1', text: 'Ana abre o cardápio da Padaria Bom Grão pelo celular.' },
    { id: 'P2', text: '100 aberturas medidas: 95 levam 400 ms, 4 levam 1 s, 1 leva 4 s.' },
  ],
  metrics: [
    { id: 'media', curto: 'Média', label: 'Tempo médio para abrir', unit: 'ms', origem: 'calculado', better: 'down', format: 'int', icon: 'cronometro' },
    { id: 'p99', curto: 'p99', label: 'Latência p99', unit: 'ms', origem: 'calculado', better: 'down', format: 'int', icon: 'atividade' },
  ],
  steps: [
    {
      id: 'tela',
      kind: 'solucao',
      short: 'A tela',
      title: 'Como usar esta tela',
      body: [
        'Esta trilha ensina a planejar um sistema, da ideia ao que roda na internet. Não precisa ter desenhado um sistema antes: cada palavra técnica é explicada no passo em que aparece, num quadro de **Conceitos novos**. Esqueceu uma? O botão **Glossário** junta todas.',
        'O fundo quadriculado é o **palco**. Nele, o **diagrama** mostra as peças do sistema; um ponto andando pelas ligações é um pedido indo e voltando. Em cima, o **painel** mostra os números de cada passo; **?** quer dizer "ainda não sabemos".',
        'Cada passo tem um símbolo: ▲ **problema**, ● **solução**, ◐ **troca**, ◆ **decisão** (você escolhe antes de ler a resposta) e ■ **resumo**. Para andar, use **Próximo** ou as setas ← → do teclado.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Nos passos ◆, errar faz parte: você vê no palco ou no painel o que a escolha causou e pode tentar de novo antes de ler a resposta.',
      },
      diff: [{ op: '+', text: 'Um celular e um site' }],
      hud: { media: null },
      scene: {
        add: [
          { id: 'cel', kind: 'cliente', label: 'Celular', col: 0, row: 1 },
          { id: 'site', kind: 'servico', label: 'Site', col: 4, row: 1 },
        ],
        addLinks: [{ id: 'cel-site', from: 'cel', to: 'site' }],
        trace: [
          { link: 'cel-site', kind: 'req' },
          { link: 'cel-site', kind: 'res', reverse: true },
        ],
      },
    },
    {
      id: 'toque',
      kind: 'problema',
      short: 'Toque',
      title: 'Um toque no link',
      body: [
        'Ana recebe no grupo da família o link do cardápio da **Padaria Bom Grão** e toca nele. Meio segundo depois, a página está na tela. Parece instantâneo, mas o celular dela acabou de conversar com um computador do outro lado da cidade.',
        'Esta lição segue essa conversa, peça por peça. Ela é a base de tudo o que vem depois: todo sistema da trilha é feito de pedidos indo e respostas voltando.',
      ],
      conceitos: [
        {
          id: 'requisicao-e-resposta',
          termo: 'Requisição e resposta',
          texto: 'Quem usa o sistema manda uma **requisição** (um pedido) pela internet e recebe uma **resposta**. No diagrama, o ponto lilás que anda pelas ligações é uma requisição; o anel verde, uma resposta.',
          formas: ['requisição', 'requisições'],
        },
        {
          id: 'servidor',
          termo: 'Servidor',
          texto: 'Computador (ou programa) que fica ligado esperando requisições e devolvendo respostas. "O servidor caiu" quer dizer que ninguém está respondendo.',
          formas: ['servidores'],
        },
      ],
      diff: [{ op: '~', text: 'Celular da Ana e o site da padaria' }],
      hud: {},
      scene: {
        update: [
          { id: 'cel', label: 'Celular da Ana' },
          { id: 'site', label: 'Site da padaria' },
        ],
        removeLinks: ['cel-site'],
        addLinks: [{ id: 'cel-site', from: 'cel', to: 'site', label: 'cardápio' }],
        trace: [
          { link: 'cel-site', kind: 'req' },
          { link: 'cel-site', kind: 'res', reverse: true },
        ],
      },
      objetivo: 0,
    },
    {
      id: 'endereco',
      kind: 'solucao',
      short: 'Endereço',
      title: 'Primeiro, achar o endereço',
      body: [
        'O link diz `bomgrao.com.br/cardapio`, mas a internet não entrega pedidos para nomes: entrega para números, como `203.0.113.7`. Antes de tudo, o celular pergunta ao **DNS** qual é o número de `bomgrao.com.br`.',
        'A resposta fica guardada no celular por um tempo. Na próxima vez que Ana abrir o cardápio, essa etapa é pulada.',
      ],
      conceitos: [
        {
          id: 'dns',
          termo: 'DNS',
          texto: 'A "lista telefônica" da internet: traduz um nome, como `bomgrao.com.br`, no número do computador que responde por ele.',
        },
      ],
      diff: [{ op: '+', text: 'DNS: nome → número' }],
      hud: {},
      scene: {
        add: [{ id: 'dns', kind: 'externo', label: 'DNS', col: 2, row: 0 }],
        addLinks: [{ id: 'cel-dns', from: 'cel', to: 'dns', label: 'qual o número?' }],
        trace: [
          { link: 'cel-dns', kind: 'req' },
          { link: 'cel-dns', kind: 'res', reverse: true, note: '203.0.113.7' },
        ],
      },
      objetivo: 0,
    },
    {
      id: 'pedido',
      kind: 'solucao',
      short: 'Pedido',
      title: 'O pedido e a resposta',
      body: [
        'Com o número em mãos, o celular manda o pedido: `GET /cardapio`, ou seja, "me dê o cardápio". O site da padaria monta a página e devolve uma resposta que começa com **200**: deu certo, aqui está.',
        'Se o link estivesse errado, viria **404** (não existe); se o site estivesse com defeito, **500** (erro do lado de lá). O primeiro dígito do código já diz de quem é o problema.',
      ],
      conceitos: [
        {
          id: 'http',
          termo: 'HTTP',
          texto: 'O conjunto de regras (**protocolo**) que navegador e servidor seguem para trocar requisições na web. `GET` pede uma página. A resposta traz um **código de status**, e o primeiro dígito diz o tipo: 2 deu certo, 3 manda ir a outro endereço, 4 o pedido estava errado, 5 o servidor falhou.',
        },
      ],
      callout: {
        tone: 'ideia',
        text: '4xx: o problema está no pedido. 5xx: o problema está no servidor. Saber isso já corta metade de uma investigação.',
      },
      diff: [{ op: '~', text: 'GET /cardapio → 200' }],
      hud: {},
      scene: {
        trace: [
          { link: 'cel-site', kind: 'req' },
          { link: 'cel-site', kind: 'res', reverse: true, note: '200' },
        ],
      },
      objetivo: 1,
    },
    {
      id: 'demora',
      kind: 'problema',
      short: 'Demora',
      title: 'Quanto demorou?',
      body: [
        'O dono da padaria quer saber se o site é rápido. Você mede **100 aberturas** do cardápio: 95 levam 400 ms (menos de meio segundo), 4 levam 1 s e uma leva 4 s, num celular com sinal ruim.',
        'A média dá **460 ms**. Parece ótimo. Mas 5 pessoas em cada 100 esperaram um segundo ou mais, e a média não conta isso para ninguém.',
      ],
      diff: [{ op: '~', text: 'Média: ? → 460 ms' }],
      hud: { media: 460 },
      calculo: {
        titulo: 'Tempo médio para abrir',
        linhas: ['95 × 400 ms = 38.000 ms', '4 × 1 s = 4.000 ms', '1 × 4 s = 4.000 ms'],
        destaque: '46.000 ms ÷ 100 = 460 ms',
      },
      scene: {
        trace: [
          { link: 'cel-site', kind: 'req' },
          { link: 'cel-site', kind: 'res', reverse: true },
        ],
      },
    },
    {
      id: 'que-numero',
      kind: 'decisao',
      short: 'Que número?',
      title: 'Que número mostra a lentidão?',
      prompt: 'O dono quer acompanhar um único número que diga se o site está lento para os clientes. Qual?',
      body: [
        'O dono não vai ler 100 medições toda semana: vai olhar esse número no painel e decidir por ele se precisa mexer em algo. Por isso o número escolhido vira a meta, e um bom número piora quando as pessoas sentem o site lento.',
      ],
      conceitos: [
        {
          id: 'latencia-p99',
          termo: 'Latência p99',
          texto: 'Latência é quanto a resposta demora. Ponha 100 aberturas em fila, da mais rápida à mais lenta: o **p99** é o tempo da 99ª. Ou seja, 99 terminam nesse tempo ou antes, e só 1 demora mais. A média esconde os casos lentos; o p99, não.',
          formas: ['p99', 'latência'],
        },
      ],
      options: [
        {
          id: 'media',
          label: 'A média de todas as aberturas, que resume bem o dia: 460 ms',
          consequence:
            'O painel fica verde para sempre. Num dia em que 10 pessoas em cada 100 esperam 3 segundos, a média vai a 660 ms e ainda parece aceitável. Ninguém nota, só os clientes.',
          hud: { media: 460 },
          scene: { update: [{ id: 'site', meta: 'painel: média 460 ms · sempre verde' }] },
        },
        {
          id: 'p99',
          label: 'O tempo em que 99 de cada 100 aberturas já terminaram: 1 s',
          consequence:
            'O painel mostra 1 s, e isso incomoda: é o sinal de que há gente esperando demais. Quando o p99 cair, os piores casos melhoraram de verdade.',
          hud: { p99: 1000 },
        },
        {
          id: 'melhor',
          label: 'O tempo mais comum, com sinal bom: 400 ms',
          consequence:
            'É o que o site faz no melhor dia, com o melhor sinal. Não diz nada sobre quem está esperando.',
          hud: {},
          scene: { update: [{ id: 'site', meta: 'painel: tempo comum 400 ms' }] },
        },
      ],
      recommended: 'p99',
      explanation: [
        'Ordene as 100 medições da mais rápida para a mais lenta: a 99ª é o **p99**. Aqui ela cai no grupo de 1 s. A média mistura os poucos lentos com os muitos rápidos e os faz sumir.',
        'E a abertura de 4 s? É o 1 em 100 que fica acima do p99. Um caso isolado costuma ser azar (sinal ruim, celular velho); o p99 mostra os lentos que se repetem.',
        'Quem reclama de site lento está quase sempre nesses casos. Por isso as metas de rapidez da trilha usam o p99.',
      ],
      diff: [{ op: '+', text: 'p99 no painel: 1 s' }],
      hud: { p99: 1000 },
      scene: { update: [{ id: 'site', meta: 'p99 1 s · média 460 ms' }] },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: "Outro sistema, a mesma pergunta",
      prompt: "O app de um banco mede o tempo para mostrar o saldo: 98 de cada 100 vezes leva 0,2 s; 2 vezes leva 6 s. A média dá 0,3 s. O que você conta ao gerente?",
      body: [
        "Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.",
      ],
      options: [
        {
          id: 'media',
          label: "A média de 0,3 s, que mostra que o app é rápido",
          consequence:
            "A média dilui os 2 casos de 6 s entre os 98 rápidos. O gerente acha que está tudo bem, e quem espera 6 s para ver o saldo liga para o banco.",
          hud: {},
        },
        {
          id: 'p99',
          label: "O p99: 6 s, e 2 em cada 100 esperam isso",
          consequence:
            "Ordenadas as 100 medições, a 99ª é de 6 s. É o número que mostra quem sofre, e é ele que precisa cair.",
          hud: {},
        },
        {
          id: 'p98',
          label: "O p99: 0,2 s, porque 98 de cada 100 vezes levam isso",
          consequence:
            "Ordenadas as 100 medições, até a 98ª dá 0,2 s, mas a 99ª já é de 6 s. O p99 é 6 s; 0,2 s é o tempo comum, e não diz nada sobre quem espera.",
          hud: {},
        },
      ],
      recommended: 'p99',
      explanation: [
        "Mesmo raciocínio da padaria, outro sistema: a média esconde os piores casos e o p99 os mostra. Com 2 lentos em 100, a 99ª medição já é lenta.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'O caminho de um toque',
      body: [
        'Um toque no link vira: pergunta ao **DNS** (nome → número), **requisição** `GET` ao servidor, **resposta** com código de status. Tudo em meio segundo, e cada etapa pode demorar ou falhar.',
        'Para dizer se isso é rápido, olhe o **p99**, não a média. A próxima lição pergunta o que, além de rapidez, o site da padaria precisa fazer bem.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Média esconde quem espera. Meta de rapidez se escreve em p99.',
      },
      diff: [],
      hud: {},
      scene: {
        trace: [
          { link: 'cel-dns', kind: 'req' },
          { link: 'cel-dns', kind: 'res', reverse: true },
          { link: 'cel-site', kind: 'req' },
          { link: 'cel-site', kind: 'res', reverse: true },
        ],
      },
    },
  ],
} satisfies Case;

export const oQuePrecisaSerBom = {
  id: 'o-que-precisa-ser-bom',
  locale: 'pt-br',
  title: 'O que precisa ser bom',
  summary: 'Atributos de qualidade e o que é disponibilidade.',
  minutes: 10,
  formato: 'licao',
  modulo: '01-fundamentos',
  objetivos: [
    'Separar o que o sistema faz de quão bem ele faz',
    'Traduzir "não pode cair" em horas por mês',
    'Escolher metas que cabem no problema',
  ],
  premises: [
    { id: 'P1', text: 'A padaria quer receber encomendas pelo site, para retirar no dia seguinte.' },
    { id: 'P2', text: 'Um mês tem 720 horas.' },
  ],
  metrics: [
    { id: 'disp', curto: 'No ar', label: 'Disponibilidade', unit: '%', origem: 'calculado', better: 'up', format: 'dec2', icon: 'escudo' },
    { id: 'fora', curto: 'Fora', label: 'Tempo fora do ar por mês', unit: 'h', origem: 'calculado', better: 'down', format: 'dec2', icon: 'relogio' },
    { id: 'custo', curto: 'Custo', label: 'Custo', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  ],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: '"Só precisa funcionar"',
      body: [
        'O dono da Bom Grão quer receber encomendas pelo site: o cliente escolhe os pães à noite e retira de manhã. O pedido dele é um só: "precisa funcionar".',
        '"Funcionar" esconde várias perguntas. Abrir em quanto tempo? Ficar fora do ar quanto, no máximo? Custar até quanto? Sem essas respostas, qualquer desenho parece bom.',
      ],
      diff: [{ op: '+', text: 'Clientes, o dono e uma pergunta' }],
      hud: { disp: null, fora: null, custo: null },
      scene: {
        add: [
          { id: 'clientes', kind: 'pessoas', label: 'Clientes', col: 0, row: 2 },
          { id: 'dono', kind: 'ator', label: 'Dono', col: 1, row: 0 },
          { id: 'q', kind: 'nota', label: 'O que é "funcionar"?', col: 2, row: 1 },
        ],
        addLinks: [
          { id: 'clientes-q', from: 'clientes', to: 'q', label: 'encomenda' },
          { id: 'dono-q', from: 'dono', to: 'q', label: 'vê a lista' },
        ],
        trace: [
          { link: 'clientes-q', kind: 'req' },
          { link: 'dono-q', kind: 'req' },
        ],
      },
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: "Lembra da lição anterior?",
      prompt: "Um cliente abre o link do cardápio que recebeu e vê 404. De quem é o problema?",
      body: [
        "Uma pergunta da lição anterior, antes de seguir.",
      ],
      options: [
        {
          id: 'link',
          label: "Do link: o endereço pedido não existe",
          consequence:
            "Isso: 4 no começo quer dizer que o pedido estava errado. O servidor respondeu, só não achou o que foi pedido.",
          hud: {},
        },
        {
          id: 'servidor',
          label: "Do servidor da padaria, que travou no meio da noite",
          consequence:
            "Servidor com defeito responde com 5, como 500. Um 404 mostra que ele está de pé e respondendo.",
          hud: {},
        },
        {
          id: 'internet',
          label: "Da internet do celular, que caiu bem na hora",
          consequence:
            "Sem internet não chega resposta nenhuma, nem 404. Se veio um código, a conversa aconteceu.",
          hud: {},
        },
      ],
      recommended: 'link',
      explanation: [
        "O primeiro dígito do código de status diz de quem é o problema: 4, do pedido; 5, do servidor. Nesta lição, a pergunta muda: além de responder, quão bem o site precisa responder?",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'faz-e-quao-bem',
      kind: 'solucao',
      short: 'Faz × bem',
      title: 'O que faz e quão bem faz',
      body: [
        'Separe a lista em duas. O que o site **faz**: mostrar os pães, receber a encomenda, mostrar ao dono a lista do dia. E **quão bem** faz: abrir rápido, ficar no ar, guardar a encomenda sem perder, custar pouco.',
        'A segunda lista decide mais do que a primeira. Um site que recebe encomendas e um que recebe encomendas **sem nunca cair** são sistemas de tamanhos muito diferentes.',
      ],
      conceitos: [
        {
          id: 'requisitos',
          termo: 'Requisitos',
          texto: 'O que o sistema precisa fazer (**funções**) e quão bem precisa fazer (**qualidades**), combinado antes de construir.',
          formas: ['requisito'],
        },
        {
          id: 'atributo-de-qualidade',
          termo: 'Atributo de qualidade',
          texto: 'Uma qualidade medível do sistema: rapidez, tempo no ar, custo, segurança. Só ajuda a decidir quando vem com número: "abre em até 2 s", não "rápido".',
          formas: ['atributos de qualidade'],
        },
      ],
      diff: [{ op: '+', text: 'Funções e qualidades separadas' }],
      hud: {},
      scene: { update: [{ id: 'q', parts: ['faz: cardápio, encomenda, lista do dia', 'quão bem: ?'] }] },
      objetivo: 0,
    },
    {
      id: 'nove',
      kind: 'solucao',
      short: 'Noves',
      title: 'Disponibilidade em horas',
      body: [
        'Disponibilidade se escreve em porcentagem, mas se sente em horas. Um mês tem 720 horas. **99%** no ar deixa 1% fora: 720 × 1% = 7,2 horas; **99,9%**, 43 minutos; **99,99%**, 4 minutos.',
        'Cada 9 a mais divide o tempo fora por 10 e multiplica o trabalho: máquinas de reserva, alguém de plantão de madrugada, testes de queda. O preço não sobe em linha reta.',
      ],
      conceitos: [
        {
          id: 'disponibilidade',
          termo: 'Disponibilidade',
          texto: 'Fração do tempo em que o sistema responde sem erro. 99% em um mês permite cerca de 7 horas fora do ar; 99,9%, uns 43 minutos — e cada 9 a mais custa caro.',
        },
      ],
      callout: {
        tone: 'ideia',
        text: 'Quando alguém disser "não pode cair", pergunte: quantas horas por mês você aceita?',
      },
      diff: [{ op: '+', text: '99% = 7,2 h · 99,9% = 43 min · 99,99% = 4 min' }],
      calculo: {
        titulo: 'Os noves (fora do ar por mês)',
        icone: 'escudo',
        linhas: ['99%      → 720 h × 1% = 7,2 h', '99,5%    → 3,6 h', '99,9%    → 43 min', '99,99%   → 4 min', '99,999%  → 26 s'],
        destaque: 'cada 9 a mais: tempo fora ÷ 10',
        tom: 'alerta',
      },
      hud: {},
      scene: {},
      objetivo: 1,
    },
    {
      id: 'meta',
      kind: 'decisao',
      short: 'Meta',
      title: 'Quanto tempo no ar?',
      prompt: 'Qual meta de disponibilidade você combina com o dono da padaria?',
      conceitos: [
        {
          id: 'hospedagem',
          termo: 'Hospedagem',
          texto: 'Empresa que deixa o seu sistema ligado em computadores dela, por uma mensalidade. Na **hospedagem gerenciada**, ela também cuida da máquina: liga, atualiza e reinicia quando trava.',
          formas: ['hospedagens'],
        },
      ],
      body: [
        'Pense em quem sofre quando o site cai. As encomendas são para o dia seguinte e a maioria chega entre 19h e 22h. Se o site cair por uma hora de madrugada, quase ninguém percebe. Se cair às 20h, o cliente liga ou manda mensagem.',
        'O dono aceita pagar até **R$ 100 por mês** pelo site. No painel, **≈** marca um número estimado, como o custo.',
      ],
      options: [
        {
          id: 'quatro-noves',
          label: '99,99%: no máximo 4 minutos fora do ar por mês',
          consequence:
            'Exige duas máquinas em lugares diferentes e alguém de plantão. O custo passa de R$ 2 mil por mês, mais que o lucro das encomendas.',
          hud: { disp: 99.99, fora: 0.07, custo: 2000 },
        },
        {
          id: 'meio',
          label: '99,5%: até 3,6 h fora por mês, manutenção só de madrugada',
          consequence:
            'Uma hospedagem simples cumpre. Se cair à noite, o telefone da padaria é a reserva, como sempre foi.',
          hud: { disp: 99.5, fora: 3.6, custo: 60 },
        },
        {
          id: 'sem-meta',
          label: 'Sem meta: o site fica no ar quanto conseguir, e vocês veem depois',
          consequence:
            'Ninguém sabe se 5 horas fora em dezembro é normal ou um problema. A conversa só acontece depois da primeira noite de encomendas perdidas.',
          hud: { disp: null, fora: null },
          scene: { update: [{ id: 'q', parts: ['faz: cardápio, encomenda, lista do dia', 'quão bem: sem meta'] }] },
        },
      ],
      recommended: 'meio',
      explanation: [
        'A meta certa é a que cabe no estrago de uma queda. Encomenda para amanhã aguenta uma hora fora; pagamento com cartão na fila do caixa, não.',
        'E a meta tem número: 99,5% permite 3,6 horas por mês. A porcentagem não escolhe a hora da queda, então vale medir à parte o horário das 19h às 22h. Se as quedas nesse horário passarem de uma hora no mês, a conversa com o dono já está pronta.',
      ],
      diff: [{ op: '~', text: 'Meta: 99,5% no ar' }],
      hud: { disp: 99.5, fora: 3.6, custo: 60 },
      hudTargets: { disp: 99.5, custo: 100 },
      scene: { update: [{ id: 'q', label: 'Site de encomendas', parts: ['faz: cardápio, encomenda, lista do dia', '99,5% no ar · até R$ 100'] }] },
      objetivo: 2,
    },
    {
      id: 'brigam',
      kind: 'tradeoff',
      short: 'Trocas',
      title: 'As qualidades brigam entre si',
      conceitos: [
        {
          id: 'trade-off',
          termo: 'Trade-off',
          texto: 'Em português, uma **troca**: escolha em que ganhar uma coisa custa outra. Mais tempo no ar custa mais dinheiro. Todo passo marcado com ◐ mostra uma.',
          formas: ['trade-offs'],
        },
      ],
      body: [
        'Mais disponibilidade custa mais dinheiro. Mais segurança costuma pedir mais etapas para o cliente. Guardar tudo para sempre ocupa espaço. Não dá para maximizar todas ao mesmo tempo.',
        'Por isso se escolhem **poucas** qualidades, as que mais importam para este sistema, e se escreve o número de cada uma. As outras ficam "boas o bastante".',
      ],
      diff: [{ op: '~', text: 'Prioridade: no ar à noite e custo baixo' }],
      hud: {},
      scene: { update: [{ id: 'q', parts: ['faz: cardápio, encomenda, lista do dia', '99,5% no ar · até R$ 100', 'prioridade: no ar à noite, custo baixo'] }] },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: "A farmácia do bairro",
      prompt: "A farmácia quer um site para mostrar se um remédio tem em estoque. Quem não acha liga para a farmácia, aberta das 8h às 22h. Que meta de tempo no ar você combina?",
      body: [
        "Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.",
      ],
      options: [
        {
          id: 'quatro-noves',
          label: "99,99%: no máximo 4 minutos por mês, porque é saúde",
          consequence:
            "Parece responsável, mas exige máquinas de reserva e plantão para algo que o telefone já cobre. Remédio urgente não depende do site.",
          hud: {},
        },
        {
          id: 'meio',
          label: "99,5%: até 3,6 h por mês; o telefone é a reserva",
          consequence:
            "Cabe no estrago: se o site cair, o cliente liga, como faz hoje. E o número deixa claro quando é preciso agir.",
          hud: {},
        },
        {
          id: 'sem-meta',
          label: "Sem meta nenhuma: é só uma consulta de estoque",
          consequence:
            "Sem número, ninguém sabe se 10 horas fora numa semana é normal. A conversa só acontece depois da reclamação.",
          hud: {},
        },
      ],
      recommended: 'meio',
      explanation: [
        "Mesma pergunta da padaria: quanto custa uma hora fora do ar para quem usa? Com o telefone de reserva, pouco. \"É saúde\" não muda isso, porque o site não é o único caminho.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Metas com número',
      body: [
        '"Precisa funcionar" virou: mostrar, receber e listar encomendas; ficar **99,5%** no ar (até 3,6 horas fora por mês); custar até **R$ 100**. Com isso dá para comparar opções.',
        'Falta uma conta: quanta gente vai usar o site no pior momento. É a próxima lição.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Toda qualidade importante ganha um número. Sem número, não há como saber se a escolha foi boa.',
      },
      diff: [
        { op: '-', text: 'A nota com os requisitos' },
        { op: '+', text: 'Site de encomendas, com metas' },
      ],
      hud: {},
      // A nota vira o site que a lição especificou: o que faz e as metas que ele precisa cumprir.
      scene: {
        remove: ['q'],
        removeLinks: ['clientes-q', 'dono-q'],
        add: [{ id: 'site', kind: 'servico', label: 'Site de encomendas', col: 2, row: 1, meta: '99,5% no ar · até R$ 100' }],
        addLinks: [
          { id: 'clientes-site', from: 'clientes', to: 'site', label: 'encomenda' },
          { id: 'dono-site', from: 'dono', to: 'site', label: 'vê a lista' },
        ],
        trace: [
          { link: 'clientes-site', kind: 'req' },
          { link: 'clientes-site', kind: 'res', reverse: true },
          { link: 'dono-site', kind: 'req' },
          { link: 'dono-site', kind: 'res', reverse: true },
        ],
      },
    },
  ],
} satisfies Case;

export const contaDeGuardanapo = {
  id: 'conta-de-guardanapo',
  locale: 'pt-br',
  title: 'Conta de guardanapo',
  summary: 'Estimar pico e volume antes de escolher peças.',
  minutes: 10,
  formato: 'licao',
  modulo: '01-fundamentos',
  objetivos: [
    'Estimar o uso com números redondos',
    'Achar o pico, não a média',
    'Comparar o pico com o que a máquina aguenta',
  ],
  premises: [
    { id: 'P1', text: 'A padaria tem 20 mil seguidores; 1 em cada 10 abre o site no dia da promoção.' },
    { id: 'P2', text: 'Metade dessas visitas chega nos 10 minutos depois do post (para simplificar, espalhada por igual nesses 10 minutos).' },
    { id: 'P3', text: 'Abrir o site = ~10 requisições (página, fotos, estilos).' },
    { id: 'P4', text: 'O plano atual da hospedagem atende ~50 requisições por segundo.' },
  ],
  metrics: [
    { id: 'media', curto: 'Média', label: 'Média do dia', unit: 'req/s', origem: 'calculado', better: 'neutral', format: 'dec2', icon: 'atividade' },
    { id: 'pico', curto: 'Pico', label: 'Pico de requisições', unit: 'req/s', origem: 'calculado', better: 'neutral', format: 'int', icon: 'atividade' },
    { id: 'uso', curto: 'Uso', label: 'Uso da capacidade no pico', unit: '%', origem: 'calculado', better: 'down', format: 'int', icon: 'pecas' },
  ],
  steps: [
    {
      id: 'promocao',
      kind: 'problema',
      short: 'Promoção',
      title: '"Vai aguentar?"',
      body: [
        'A Bom Grão vai anunciar amanhã, às 10h, pão de queijo pela metade do preço, só pelo site. O post sai para **20 mil seguidores**. O dono pergunta: "o site vai aguentar?".',
        'Dá para responder sem testar nada e sem chutar: com uma conta que cabe num guardanapo.',
      ],
      diff: [{ op: '+', text: 'Seguidores, o site e o post de amanhã' }],
      hud: { media: null, uso: null },
      scene: {
        add: [
          { id: 'seguidores', kind: 'pessoas', label: 'Seguidores', col: 0, row: 1, meta: '20 mil' },
          { id: 'site', kind: 'servico', label: 'Site da padaria', col: 3, row: 1, meta: 'aguenta ~50 req/s' },
        ],
        addLinks: [{ id: 'seg-site', from: 'seguidores', to: 'site', label: 'abrem o site' }],
        trace: [
          { link: 'seg-site', kind: 'req' },
          { link: 'seg-site', kind: 'res', reverse: true },
        ],
      },
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: "Lembra da lição anterior?",
      prompt: "O dono disse que o site \"não pode cair\". O que você pergunta a ele?",
      body: [
        "Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.",
      ],
      options: [
        {
          id: 'horas',
          label: "Quantas horas fora do ar por mês ele aceita",
          consequence:
            "Transforma \"não pode cair\" num número, como 99,5%: 3,6 horas por mês. Com ele dá para comparar opções.",
          hud: {},
        },
        {
          id: 'servidor',
          label: "Se ele quer pagar por um servidor mais caro e melhor",
          consequence:
            "Pula a meta e vai direto à peça. Sem saber o que precisa ser bom, não há como saber se o caro vale.",
          hud: {},
        },
        {
          id: 'nada',
          label: "Se ele aceita 99,99%, já que não pode cair",
          consequence:
            "Propõe um número sem perguntar quanto custa uma queda. 99,99% exige máquinas de reserva e plantão; a meta tem de caber no estrago, e é ele quem sabe o estrago.",
          hud: {},
        },
      ],
      recommended: 'horas',
      explanation: [
        "Toda meta precisa de número. Nesta lição, o número é outro: quantos pedidos chegam no pior momento.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'redondos',
      kind: 'solucao',
      short: 'Números',
      title: 'Números redondos',
      body: [
        'Comece pelo dia inteiro. 1 em cada 10 seguidores abre o site: **2 mil visitas**. Cada visita pede ~10 coisas ao servidor (a página, as fotos, os estilos): **20 mil requisições**.',
        'Um dia tem 86.400 segundos: 20 mil ÷ 86.400 dá uma média de **0,23 requisição por segundo**. Parece nada.',
      ],
      conceitos: [
        {
          id: 'conta-de-guardanapo',
          termo: 'Conta de guardanapo',
          texto: 'Estimativa rápida, com números redondos, feita antes de desenhar. Não precisa ser exata: precisa dizer se o problema é de 1 por segundo ou de 1 milhão por segundo.',
        },
      ],
      callout: {
        tone: 'cuidado',
        text: 'Visita não é requisição. Uma página com 9 fotos são 10 pedidos ao servidor. Conte na unidade que a máquina vê.',
      },
      diff: [{ op: '~', text: 'Média do dia: 0,23 req/s' }],
      calculo: {
        titulo: 'Média do dia',
        linhas: ['20.000 seguidores ÷ 10 = 2.000', '2.000 visitas × 10 = 20.000 req'],
        destaque: '20.000 ÷ 86.400 s = 0,23 req/s',
      },
      hud: { media: 0.23 },
      objetivo: 0,
      scene: {},
    },
    {
      id: 'pico',
      kind: 'problema',
      short: 'Pico',
      title: 'Ninguém chega na média',
      body: [
        'As pessoas não chegam espalhadas pelo dia: chegam quando veem o post. Metade das visitas acontece nos 10 primeiros minutos. São 1.000 visitas em 600 segundos, ~1,7 por segundo, ou **17 requisições por segundo**.',
        'O pico é **mais de 70 vezes** a média. Um site dimensionado pela média cairia exatamente na hora da promoção.',
      ],
      conceitos: [
        {
          id: 'pico',
          termo: 'Pico',
          texto: 'O momento mais movimentado. É para ele que se dimensiona o sistema, não para a média: quem chega no pico também precisa ser atendido.',
          formas: ['picos'],
        },
      ],
      callout: {
        tone: 'cuidado',
        text: '17 por segundo é a média desses 10 minutos. Logo depois do post chega mais: se o primeiro minuto tiver 50% a mais, são 25 por segundo, metade do que o site aguenta. A folga do próximo passo existe para isso.',
      },
      diff: [
        { op: '~', text: 'Pico: 17 req/s (mais de 70× a média)' },
        { op: '+', text: 'Hipótese: site feito para a média recusa o pico' },
      ],
      calculo: {
        titulo: 'Pico em 10 minutos',
        icone: 'atividade',
        linhas: ['1.000 visitas × 10 = 10.000 req', '10.000 ÷ 600 s'],
        destaque: '≈ 17 req/s, mais de 70× a média',
        tom: 'alerta',
      },
      hud: { pico: 17 },
      // Hipótese do texto ("um site dimensionado pela média cairia"): uma peça à parte, no limite, recusando pedidos.
      // O site de verdade (50 req/s) só é comparado no passo seguinte; esta peça sai lá.
      scene: {
        add: [
          { id: 'site-media', kind: 'servico', label: 'Site feito para a média', col: 3, row: 0, state: 'sobrecarga', carga: 100, meta: 'aguenta 0,23 req/s' },
        ],
        addLinks: [{ id: 'seg-media', from: 'seguidores', to: 'site-media' }],
        trace: [
          { link: 'seg-media', kind: 'falha' },
          { link: 'seg-media', kind: 'falha' },
          { link: 'seg-media', kind: 'falha' },
        ],
      },
      objetivo: 1,
    },
    {
      id: 'capacidade',
      kind: 'solucao',
      short: 'Folga',
      title: 'Comparar com o que aguenta',
      body: [
        'O plano atual da hospedagem atende ~50 requisições por segundo. No pico, o site vai usar 17 de 50: **34%**.',
        'Por que não planejar para usar 100%? Perto do limite, os pedidos começam a esperar na fila e a demora cresce de repente, não aos poucos. A regra prática é ficar abaixo de 60–70% no pico.',
      ],
      conceitos: [
        {
          id: 'saturacao',
          termo: 'Saturação',
          texto: 'Ponto em que um recurso não dá conta de mais pedidos e as respostas passam a esperar a vez. Por isso se planeja usar só uma parte da capacidade.',
          formas: ['satura', 'saturado', 'saturar'],
        },
      ],
      diff: [
        { op: '~', text: 'Uso no pico: 34% da capacidade' },
        { op: '-', text: 'Hipótese do site feito para a média' },
      ],
      calculo: {
        titulo: 'Uso no pico',
        icone: 'pecas',
        linhas: ['pico    17 req/s', 'limite  50 req/s'],
        destaque: '17 ÷ 50 = 34% da capacidade',
      },
      hud: { uso: 34 },
      hudTargets: { uso: 60 },
      objetivo: 2,
      scene: { remove: ['site-media'], removeLinks: ['seg-media'] },
    },
    {
      id: 'o-que-fazer',
      kind: 'decisao',
      short: 'Fazer?',
      title: 'O que fazer antes da promoção?',
      prompt: 'Com o pico estimado em 34% da capacidade, o que você recomenda ao dono?',
      body: ['A conta está feita. Agora ela precisa virar uma decisão, e a decisão pode ser não mexer em nada.'],
      options: [
        {
          id: 'plano-maior',
          label: 'Contratar o plano maior só por amanhã',
          consequence:
            'O uso no pico cai para 17%, mas você paga o dobro e mexe no site na véspera, quando qualquer mudança pode dar errado. Gasto e risco para resolver um problema que a conta diz que não existe.',
          hud: { uso: 17 },
        },
        {
          id: 'nada',
          label: 'Não mexer agora; acima de 60%, a próxima promoção vai no plano maior',
          consequence:
            'Às 10h05 o painel mostra ~34%, como a conta previu. Se passasse de 60%, a troca de plano já estava combinada com o dono para a próxima promoção, sem mexer no site no meio do pico.',
          hud: { uso: 34 },
        },
        {
          id: 'teste',
          label: 'Simular a promoção hoje à noite com pedidos de mentira, para ter certeza',
          consequence:
            'Você passa a noite montando o teste para confirmar o que a conta já disse: 34%. Teste vale quando a conta dá perto do limite; aqui sobra folga.',
          hud: { uso: 34 },
          scene: { update: [{ id: 'site', meta: 'simulação · uma noite de trabalho' }] },
        },
      ],
      recommended: 'nada',
      explanation: [
        'A conta mostrou folga: 34% no pior momento. Mexer na véspera traz mais risco do que ficar parado.',
        'O que muda a decisão é um número combinado antes: **60% de uso**. Se aparecer, a ação já está escolhida, sem pânico às 10h e sem mexer no site durante o pico.',
      ],
      diff: [{ op: '+', text: 'Plano B: plano maior se o uso passar de 60%' }],
      hud: { uso: 34 },
      scene: { update: [{ id: 'site', meta: '34% às 10h05' }] },
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: "As matrículas da escola",
      prompt: "Uma escola abre as matrículas às 8h. São 6 mil famílias, e metade tenta nos primeiros 30 minutos. Cada matrícula faz ~20 requisições. O servidor atende 40 por segundo. O que você recomenda?",
      body: [
        "Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.",
      ],
      options: [
        {
          id: 'certo',
          label: "Trocar para um plano maior antes das 8h",
          consequence:
            "3 mil famílias em 1.800 segundos são 1,7 por segundo, e cada uma faz 20 requisições: 33 por segundo. É 83% do que o servidor aguenta, acima dos 60–70%: perto do limite, a fila cresce de repente.",
          hud: {},
        },
        {
          id: 'media',
          label: "Não mexer: 6 mil × 20 ÷ um dia inteiro dá 1,4 por segundo",
          consequence:
            "É a média do dia, e as famílias não chegam espalhadas. O pico é 24 vezes isso: 33 por segundo, 83% do servidor.",
          hud: {},
        },
        {
          id: 'familias',
          label: "Não mexer: são só 1,7 famílias por segundo",
          consequence:
            "Contou famílias, não requisições. A máquina vê 20 vezes mais: 33 por segundo, 83% do que aguenta.",
          hud: {},
        },
      ],
      recommended: 'certo',
      explanation: [
        "Mesmos três passos da padaria: quantos chegam, em quanto tempo e quantas requisições cada um faz. Pular qualquer um muda a resposta em dezenas de vezes.",
        "Aqui a conta não deixa folga: 83% passa da regra de 60–70%. Quando é assim, mexer antes vale o risco, ao contrário da padaria.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'A conta antes do medo',
      body: [
        '20 mil seguidores → 2 mil visitas → 20 mil requisições no dia → média de 0,23 por segundo → **pico de 17 por segundo** → **34%** do que o site aguenta. Cinco linhas, números redondos, resposta segura.',
        'Os casos da trilha começam sempre assim. Antes de qualquer peça, a pergunta é: quantos por segundo, no pior momento?',
      ],
      callout: {
        tone: 'ideia',
        text: 'Dimensione pelo pico, conte na unidade que a máquina vê e deixe folga.',
      },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const ondeGuardar = {
  id: 'onde-guardar',
  locale: 'pt-br',
  title: 'Onde guardar',
  summary: 'Banco relacional e índice.',
  minutes: 10,
  formato: 'licao',
  modulo: '01-fundamentos',
  objetivos: [
    'Entender por que o programa não guarda os dados sozinho',
    'Organizar os dados em tabelas, sem repetir informação',
    'Achar uma linha rápido com um índice',
  ],
  premises: [
    { id: 'P1', text: '~45 encomendas por dia; em 3 anos, ~50 mil.' },
    { id: 'P2', text: 'Na retirada, o atendente busca a encomenda pelo telefone do cliente.' },
    { id: 'P3', text: 'O banco é o plano mais barato da hospedagem: ler as tabelas inteiras do disco leva ~400 ms.' },
  ],
  metrics: [
    { id: 'busca', curto: 'Busca', label: 'Tempo para achar uma encomenda', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'busca' },
    { id: 'perdidas', curto: 'Perdidas', label: 'Encomendas perdidas por mês', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  ],
  steps: [
    {
      id: 'caderno',
      kind: 'problema',
      short: 'Caderno',
      title: 'Encomendas que somem',
      body: [
        'Hoje as encomendas da Bom Grão chegam por mensagem e vão para um caderno no balcão. Todo mês, umas **5 se perdem**: a mensagem ficou para trás, a letra estava ilegível, a página molhou.',
        'O site vai receber as encomendas. Mas o programa do site esquece tudo quando é reiniciado, e ele é reiniciado a cada versão nova. As encomendas precisam morar em outro lugar.',
      ],
      diff: [{ op: '+', text: 'Clientes, site e o caderno' }],
      hud: { busca: null, perdidas: 5 },
      scene: {
        add: [
          { id: 'clientes', kind: 'pessoas', label: 'Clientes', col: 0, row: 1 },
          { id: 'site', kind: 'servico', label: 'Site', col: 2, row: 1 },
          { id: 'caderno', kind: 'nota', label: 'Caderno', col: 4, row: 1, meta: '5 perdidas por mês' },
        ],
        addLinks: [
          { id: 'clientes-site', from: 'clientes', to: 'site', label: 'encomenda' },
          { id: 'site-caderno', from: 'site', to: 'caderno', dashed: true },
        ],
        trace: [
          { link: 'clientes-site', kind: 'req' },
          { link: 'site-caderno', kind: 'falha', note: 'perdida' },
        ],
      },
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: "Lembra da lição anterior?",
      prompt: "O post da promoção levou 2 mil visitas ao site, metade nos 10 primeiros minutos. Para escolher o tamanho da máquina, que número importa?",
      body: [
        "Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.",
      ],
      options: [
        {
          id: 'pico',
          label: "As requisições por segundo nos 10 minutos depois do post",
          consequence:
            "É o pico, e é para ele que se dimensiona: quem chega nesses minutos também precisa ser atendido.",
          hud: {},
        },
        {
          id: 'media',
          label: "A média de requisições do dia inteiro, que é o uso mais comum",
          consequence:
            "A média dilui o pico: a promoção trouxe mais de 70 vezes ela.",
          hud: {},
        },
        {
          id: 'total',
          label: "As 2 mil visitas do dia",
          consequence:
            "Visitas do dia não dizem quanto chega por segundo, e cada visita faz ~10 requisições. A máquina vê requisições por segundo.",
          hud: {},
        },
      ],
      recommended: 'pico',
      explanation: [
        "A conta de guardanapo vale aqui também: o banco precisa aguentar o pico de gravações, não a média.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'banco',
      kind: 'solucao',
      short: 'Banco',
      title: 'Um banco de dados',
      body: [
        'O lugar certo é um **banco de dados**: um programa feito só para guardar e devolver dados, que sobrevive a reinícios e não perde o que confirmou ter gravado.',
        'O mais comum é o **banco relacional**. Ele guarda tudo em **tabelas**, como planilhas: cada encomenda é uma linha; cliente, produto, quantidade e dia de retirada são colunas.',
      ],
      conceitos: [
        {
          id: 'banco-relacional',
          termo: 'Banco relacional',
          texto: 'Programa que guarda dados em tabelas (linhas e colunas) e responde a consultas. Grava cada alteração inteira ou não grava nada, e o que confirmou ter gravado sobrevive a uma queda do servidor. Duas pessoas mudando a mesma linha ao mesmo tempo ainda pedem cuidado, assunto do módulo 03.',
          formas: ['bancos relacionais'],
        },
      ],
      diff: [
        { op: '-', text: 'Caderno' },
        { op: '+', text: 'Banco relacional' },
      ],
      hud: { perdidas: 0 },
      scene: {
        remove: ['caderno'],
        // Linha 2: a ligação chega ao sólido por cima, não à pílula larga das tabelas (que a encurtava a quase nada).
        add: [{ id: 'db', kind: 'banco', label: 'Banco', col: 4, row: 2, meta: 'encomendas' }],
        addLinks: [{ id: 'site-db', from: 'site', to: 'db', label: 'grava e lê' }],
        trace: [
          { link: 'clientes-site', kind: 'req' },
          { link: 'site-db', kind: 'req', note: 'gravada' },
          { link: 'site-db', kind: 'res', reverse: true },
          { link: 'clientes-site', kind: 'res', reverse: true },
        ],
      },
      objetivo: 0,
    },
    {
      id: 'tabelas',
      kind: 'decisao',
      short: 'Tabelas',
      title: 'Uma tabela ou duas?',
      prompt: 'Dona Lúcia encomenda pão toda semana. Como guardar o nome e o telefone dela?',
      body: [
        'Cada encomenda tem um cliente. Muitos clientes encomendam toda semana. A pergunta é onde ficam os dados de quem encomenda.',
      ],
      conceitos: [
        {
          id: 'chave-primaria',
          termo: 'Chave primária',
          texto: 'A coluna que identifica cada linha sem ambiguidade, como um número de cliente. Outras tabelas apontam para a linha por ela.',
        },
      ],
      options: [
        {
          id: 'repetir',
          label: 'Repetir o nome e o telefone dela em cada encomenda que ela fizer',
          consequence:
            'Funciona, até Dona Lúcia trocar de telefone: as 150 encomendas antigas ficam com o número velho e as novas com o novo. O atendente busca por um número e acha só parte delas.',
          hud: {},
          scene: { update: [{ id: 'db', parts: ['encomendas (com nome e telefone repetidos)'] }] },
        },
        {
          id: 'duas',
          label: 'Pôr clientes numa tabela à parte; a encomenda aponta para o cliente',
          consequence:
            'O telefone mora num lugar só. Dona Lúcia troca de número e todas as encomendas dela continuam ligadas a ela.',
          hud: {},
        },
        {
          id: 'texto',
          label: 'Guardar tudo num campo de texto livre: "Lúcia, 9876-5432, 2 baguetes"',
          consequence:
            'O dono não consegue perguntar "quantas baguetes amanhã?" sem ler encomenda por encomenda. O banco vira um caderno digital.',
          hud: {},
          scene: { update: [{ id: 'db', parts: ['encomendas (texto livre)'] }] },
        },
      ],
      recommended: 'duas',
      explanation: [
        'É daí que vem o "relacional": tabelas separadas, **relacionadas** pela chave. Cada informação fica num lugar só; mudar num lugar muda para todos.',
        'Com as colunas separadas, o banco responde a perguntas como "quantas baguetes para amanhã?" numa consulta só.',
      ],
      diff: [{ op: '+', text: 'Tabelas: clientes e encomendas' }],
      hud: {},
      scene: { update: [{ id: 'db', meta: undefined, parts: ['clientes', 'encomendas → cliente'] }] },
      objetivo: 1,
    },
    {
      id: 'lento',
      kind: 'problema',
      short: 'Lento',
      title: 'Três anos depois, a busca demora',
      body: [
        'São **50 mil encomendas**. Na retirada, o atendente digita o telefone e espera. O banco faz dois trabalhos: acha o cliente pelo telefone e depois as encomendas que apontam para ele. Para isso, lê as tabelas inteiras, linha por linha, como quem procura um nome num caderno sem ordem.',
        'Cada busca leva **400 ms** neste banco barato, e isso cresce junto com as tabelas. Na fila da manhã de sábado, o atendente espera mais do que o cliente.',
      ],
      diff: [{ op: '~', text: 'Busca: 400 ms (lê as tabelas inteiras)' }],
      calculo: {
        titulo: 'Busca sem índice',
        icone: 'atividade',
        linhas: ['50.000 encomendas', 'lidas linha por linha'],
        destaque: '≈ 400 ms por busca',
        tom: 'alerta',
      },
      hud: { busca: 400 },
      scene: {
        update: [{ id: 'db', meta: 'lê as tabelas inteiras' }],
        trace: [
          { link: 'site-db', kind: 'req', note: 'telefone?' },
          { link: 'site-db', kind: 'res', reverse: true, note: '400 ms' },
        ],
      },
    },
    {
      id: 'indice',
      kind: 'decisao',
      short: 'Índice',
      title: 'Onde pôr os índices?',
      prompt: 'Um índice deixa o banco achar linhas sem ler a tabela toda. Em quais colunas?',
      body: [
        'Um índice funciona como o índice remissivo de um livro: uma lista ordenada que diz em que página está cada assunto. O banco consulta a lista e vai direto à linha.',
        'Mas o índice também precisa ser atualizado a cada encomenda gravada, e ocupa espaço.',
      ],
      conceitos: [
        {
          id: 'indice-unico',
          termo: 'Índice único',
          texto: '**Índice** é a estrutura que deixa o banco achar uma linha sem varrer a tabela inteira. **Único** = o banco também recusa duas linhas com o mesmo valor naquela coluna (por exemplo, dois clientes com o mesmo telefone).',
          formas: ['índice', 'índices'],
        },
      ],
      options: [
        {
          id: 'todas',
          label: 'Em todas as colunas, por garantia',
          consequence:
            'A busca fica rápida, mas cada encomenda gravada atualiza um índice por coluna, e eles ocupam mais espaço que os próprios dados. Quase todos nunca são usados.',
          hud: { busca: 2 },
          scene: { update: [{ id: 'db', meta: 'um índice por coluna · gravar fica mais lento' }] },
        },
        {
          id: 'telefone',
          label: 'Só onde a busca passa: telefone do cliente e cliente da encomenda',
          consequence:
            'A busca cai para 2 ms e continua assim com 500 mil encomendas. Com o índice do telefone marcado como único, o banco ainda recusa um cadastro duplicado de Dona Lúcia.',
          hud: { busca: 2 },
        },
        {
          id: 'nenhum',
          label: 'Em nenhuma: trocar por uma máquina de banco duas vezes mais rápida',
          consequence:
            'Ler 50 mil linhas numa máquina duas vezes mais rápida leva 200 ms em vez de 400, pelo dobro do preço. E volta a piorar com 100 mil.',
          hud: { busca: 200 },
        },
      ],
      recommended: 'telefone',
      explanation: [
        'Índice se cria para as buscas que **de fato acontecem**. Aqui, a busca percorre dois caminhos: telefone → cliente e cliente → encomendas. Um índice em cada um resolve. O do telefone ainda pode ser **único**, para impedir o mesmo cliente cadastrado duas vezes.',
        'Cuidado: muitos bancos não criam sozinhos o índice da coluna que aponta para outra tabela (aqui, o cliente da encomenda). Esquecê-lo é uma das causas mais comuns de busca lenta.',
        'Máquina maior deixa a busca um pouco mais rápida; índice muda o tipo de trabalho, de "ler tudo" para "ir direto".',
      ],
      diff: [
        { op: '+', text: 'Índice único em clientes.telefone' },
        { op: '+', text: 'Índice em encomendas.cliente' },
      ],
      calculo: {
        titulo: 'Busca com índice',
        linhas: ['sem índice  400 ms', 'com índice    2 ms'],
        destaque: '200× mais rápido',
      },
      hud: { busca: 2 },
      scene: {
        update: [{ id: 'db', meta: 'índices: telefone, cliente', parts: ['clientes', 'encomendas → cliente'] }],
        trace: [
          { link: 'site-db', kind: 'req', note: 'telefone?' },
          { link: 'site-db', kind: 'res', reverse: true, note: '2 ms' },
        ],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: "O balcão da biblioteca",
      prompt: "Uma biblioteca guarda leitores e empréstimos em duas tabelas. O balcão sempre busca \"os empréstimos do leitor de carteirinha 1234\". Onde vão os índices?",
      body: [
        "Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.",
      ],
      options: [
        {
          id: 'caminho',
          label: "Na carteirinha do leitor e no leitor de cada empréstimo",
          consequence:
            "É o caminho da busca: carteirinha → leitor → empréstimos. O da carteirinha ainda pode ser único.",
          hud: {},
        },
        {
          id: 'titulo',
          label: "No título do livro, que é o que as pessoas mais procuram",
          consequence:
            "Ajudaria uma busca por título, mas não é a que o balcão faz. Índice vai onde a busca acontece.",
          hud: {},
        },
        {
          id: 'nenhum',
          label: "Em nenhuma: a biblioteca é pequena e a busca é rara",
          consequence:
            "O balcão busca a cada empréstimo, o dia inteiro; com os anos, as tabelas crescem e a busca fica lenta.",
          hud: {},
        },
      ],
      recommended: 'caminho',
      explanation: [
        "Igual à padaria: siga a busca que de fato acontece e ponha um **índice** em cada coluna por onde ela passa.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Guardado e fácil de achar',
      body: [
        'As encomendas saíram do caderno para um **banco relacional**: o que foi gravado não se perde, cada informação mora num lugar só e as tabelas se ligam pela **chave primária**. Dois **índices**, no telefone do cliente e no cliente da encomenda, fazem a busca levar 2 ms em vez de 400.',
        'Falta uma coisa: o cardápio é lido milhares de vezes por dia e quase nunca muda. Perguntar ao banco toda vez é necessário? É a próxima lição.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Dado importante mora num banco. Índice vai onde a busca acontece, não em todo lugar.',
      },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const guardarAResposta = {
  id: 'guardar-a-resposta',
  locale: 'pt-br',
  title: 'Guardar a resposta',
  summary: 'Cache: ler rápido o que não muda.',
  minutes: 10,
  formato: 'licao',
  modulo: '01-fundamentos',
  objetivos: [
    'Reconhecer quando a mesma resposta é montada à toa',
    'Usar um cache e medir quanto ele acerta',
    'Decidir quanto tempo uma cópia pode ficar velha',
  ],
  premises: [
    { id: 'P1', text: 'O cardápio é aberto ~2 mil vezes por dia; na hora do almoço, ~25 vezes por minuto.' },
    { id: 'P2', text: 'Buscar no banco e montar o cardápio leva 300 ms; lê-lo do cache, 5 ms.' },
    { id: 'P3', text: 'O dono muda o cardápio uma ou duas vezes por dia.' },
  ],
  metrics: [
    { id: 'tempo', curto: 'Servidor', label: 'Tempo do servidor para entregar o cardápio (p99, sem a rede)', unit: 'ms', origem: 'calculado', better: 'down', format: 'int', icon: 'cronometro' },
    { id: 'consultas', curto: 'Banco', label: 'Consultas ao banco na hora do almoço', unit: 'por hora', origem: 'calculado', better: 'down', format: 'int', icon: 'atividade' },
    { id: 'acerto', curto: 'Acerto', label: 'Taxa de acerto do cache no almoço', unit: '%', origem: 'calculado', better: 'up', format: 'dec2', icon: 'alvo' },
  ],
  steps: [
    {
      id: 'repetida',
      kind: 'problema',
      short: 'Repetição',
      title: 'A mesma pergunta, 2 mil vezes',
      body: [
        'Cada vez que alguém abre o cardápio da Bom Grão, o site pergunta ao banco: quais pães, que preços, quais fotos. Juntar as três tabelas e montar a página leva **300 ms**.',
        'São 2 mil aberturas por dia, e o cardápio muda uma ou duas vezes. O site monta **a mesma resposta** 2 mil vezes. No almoço, são 25 consultas por minuto, 1.500 numa hora, todas iguais.',
      ],
      diff: [{ op: '+', text: 'Clientes, site e banco' }],
      hud: { tempo: 300, consultas: 1500 },
      scene: {
        add: [
          { id: 'clientes', kind: 'pessoas', label: 'Clientes', col: 0, row: 1 },
          { id: 'site', kind: 'servico', label: 'Site', col: 2, row: 1 },
          { id: 'db', kind: 'banco', label: 'Banco', col: 4, row: 1, meta: 'pães, preços, fotos · 300 ms' },
        ],
        addLinks: [
          { id: 'clientes-site', from: 'clientes', to: 'site', label: 'cardápio' },
          { id: 'site-db', from: 'site', to: 'db', label: 'consulta' },
        ],
        trace: [
          { link: 'clientes-site', kind: 'req' },
          { link: 'site-db', kind: 'req' },
          { link: 'site-db', kind: 'res', reverse: true },
          { link: 'clientes-site', kind: 'res', reverse: true },
        ],
      },
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: "Lembra da lição anterior?",
      prompt: "Montar o cardápio leva 300 ms, e as consultas ao banco já usam índice. Um índice a mais resolveria?",
      body: [
        "Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.",
      ],
      options: [
        {
          id: 'sim',
          label: "Sim: um índice a mais sempre deixa a consulta do banco mais rápida",
          consequence:
            "Índice ajuda a achar linhas sem ler a tabela toda. Aqui as linhas já são achadas rápido; o trabalho é outro.",
          hud: {},
        },
        {
          id: 'nao',
          label: "Não: o que pesa é refazer consulta e página iguais a cada abertura",
          consequence:
            "Isso: as linhas já são achadas rápido, o índice já fez a parte dele. O que sobra é repetir 2 mil vezes por dia um trabalho que dá sempre o mesmo resultado.",
          hud: {},
        },
        {
          id: 'unico',
          label: "Sim, desde que seja índice único, que é mais rápido",
          consequence:
            "\"Único\" só proíbe valores repetidos; não acelera nada além de um índice comum.",
          hud: {},
        },
      ],
      recommended: 'nao',
      explanation: [
        "Antes de pôr uma peça nova, ache onde o tempo vai. Aqui ele vai em refazer a mesma resposta, que é o problema desta lição.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'cache',
      kind: 'solucao',
      short: 'Cache',
      title: 'Guardar a resposta pronta',
      body: [
        'Em vez de perguntar ao banco toda vez, o site guarda o cardápio montado num **cache**, um espaço na memória que devolve a resposta em **5 ms**. Só quando o cache não tem o cardápio o site vai ao banco, e guarda o resultado para os próximos.',
        'É como o atendente que decora o preço do pão francês em vez de olhar a tabela a cada cliente.',
      ],
      conceitos: [
        {
          id: 'cache',
          termo: 'Cache',
          texto: 'Cópia de respostas prontas, guardada em memória para não repetir a consulta ao banco. É rápido, mas pode servir um dado desatualizado.',
        },
      ],
      diff: [{ op: '+', text: 'Cache entre o site e o banco' }],
      hud: { tempo: 5, consultas: null },
      scene: {
        add: [{ id: 'cache', kind: 'cache', label: 'Cache', col: 3, row: 2, meta: 'cardápio pronto' }],
        addLinks: [{ id: 'site-cache', from: 'site', to: 'cache', label: 'tem pronto?' }],
        trace: [
          { link: 'clientes-site', kind: 'req' },
          { link: 'site-cache', kind: 'hit' },
          { link: 'clientes-site', kind: 'res', reverse: true },
        ],
      },
      objetivo: 1,
    },
    {
      id: 'acerto',
      kind: 'solucao',
      short: 'Acerto',
      title: 'Quanto o cache acerta',
      body: [
        'Quando o cache tem a resposta, é um **acerto**: 5 ms, banco em paz. Quando não tem, é uma **falta**: o site vai ao banco (300 ms) e guarda o resultado.',
        'Só vai ao banco a abertura que encontra o cache vazio: a primeira, e depois cada vez que a cópia é renovada (daqui a dois passos você escolhe de quanto em quanto tempo). No almoço, 25 por minuto durante uma hora dão 1.500 aberturas. Se a cópia durar a hora toda, só a primeira vai ao banco: **99,93% de acerto**.',
      ],
      conceitos: [
        {
          id: 'acerto-e-falta',
          termo: 'Acerto e falta',
          texto: '**Acerto** (hit): o cache tinha a resposta. **Falta** (miss): não tinha, e foi preciso perguntar ao banco. A **taxa de acerto** diz quanto o cache de fato ajuda.',
          formas: ['taxa de acerto'],
        },
      ],
      diff: [{ op: '~', text: 'Acerto: 99,93% · banco quase parado' }],
      calculo: {
        titulo: 'p99 no almoço',
        linhas: ['1.500 aberturas no almoço', '1.499 acertos  →    5 ms', '    1 falta    →  300 ms'],
        destaque: 'a 99ª de cada 100 é acerto: p99 = 5 ms',
      },
      hud: { acerto: 99.93, consultas: 1 },
      scene: {
        trace: [
          { link: 'clientes-site', kind: 'req' },
          { link: 'site-cache', kind: 'req', note: 'falta' },
          { link: 'site-db', kind: 'req' },
          { link: 'site-db', kind: 'res', reverse: true },
          { link: 'clientes-site', kind: 'res', reverse: true },
          { link: 'clientes-site', kind: 'req' },
          { link: 'site-cache', kind: 'hit' },
          { link: 'clientes-site', kind: 'res', reverse: true },
        ],
      },
      objetivo: 1,
    },
    {
      id: 'velho',
      kind: 'problema',
      short: 'Cópia velha',
      title: 'O preço mudou, o cardápio não',
      body: [
        'O preço da farinha subiu e o dono muda o pão de queijo de R$ 3 para R$ 3,50. Salva no banco. Mas os clientes continuam vendo **R$ 3**: o cache ainda guarda a cópia antiga, e ninguém mandou ele esquecer.',
        'É o preço do cache: a cópia é rápida porque não confere com o banco. E se não confere, pode estar velha.',
      ],
      callout: {
        tone: 'cuidado',
        text: 'Todo cache responde à pergunta "por quanto tempo aceito mostrar algo desatualizado?", mesmo quando ninguém a fez.',
      },
      diff: [{ op: '~', text: 'Cache mostra R$ 3 · banco diz R$ 3,50' }],
      hud: {},
      scene: {
        update: [
          { id: 'cache', meta: 'cópia velha: R$ 3' },
          { id: 'db', meta: 'pão de queijo R$ 3,50' },
        ],
        trace: [
          { link: 'clientes-site', kind: 'req' },
          { link: 'site-cache', kind: 'hit', note: 'R$ 3' },
          { link: 'clientes-site', kind: 'res', reverse: true },
        ],
      },
    },
    {
      id: 'validade',
      kind: 'decisao',
      short: 'Validade',
      title: 'Quanto tempo a cópia vale?',
      prompt: 'Por quanto tempo o cache pode servir o cardápio sem conferir com o banco?',
      body: [
        'Validade longa: quase tudo vem do cache, mas a mudança demora a aparecer. Validade curta: a mudança aparece logo, mas o banco trabalha mais.',
      ],
      conceitos: [
        {
          id: 'ttl',
          termo: 'TTL',
          texto: 'Sigla de *time to live*, "tempo de vida": por quanto tempo uma cópia no cache vale. Vencido o prazo, a próxima leitura vai ao banco e renova a cópia.',
        },
        {
          id: 'invalidar',
          termo: 'Invalidar',
          texto: 'Apagar uma cópia do cache de propósito, no momento em que o dado muda, em vez de esperar o TTL vencer.',
          formas: ['invalidação', 'invalida'],
        },
      ],
      options: [
        {
          id: 'dia',
          label: 'Um dia inteiro: o banco quase não trabalha',
          consequence:
            'A cópia feita de manhã serve o almoço inteiro: nenhuma consulta ao banco. Mas o pão de queijo fica a R$ 3 até amanhã, e na retirada o cliente reclama da diferença.',
          hud: { acerto: 100, consultas: 0 },
          scene: { update: [{ id: 'cache', meta: 'vale 1 dia · R$ 3 até amanhã' }] },
        },
        {
          id: 'cinco-min',
          label: '5 minutos: depois disso, a cópia se renova',
          consequence:
            'O preço novo aparece em até 5 minutos. No almoço, o banco responde 1 consulta a cada 5 minutos, 12 na hora, em vez de 1.500. O acerto cai para 99,2% (1 falta em 125 aberturas), e o p99 continua em 5 ms.',
          hud: { acerto: 99.2, consultas: 12 },
        },
        {
          id: 'sem-cache',
          label: 'Nenhum: tirar o cache e sempre perguntar ao banco',
          consequence:
            'O preço está sempre certo e o cardápio volta a levar 300 ms. O banco volta a montar a mesma resposta milhares de vezes.',
          hud: { tempo: 300, consultas: 1500, acerto: null },
          scene: { remove: ['cache'] },
        },
      ],
      recommended: 'cinco-min',
      explanation: [
        'Cinco minutos de preço velho, uma ou duas vezes por dia, é um preço pequeno por um cardápio que abre em 5 ms. Para um cardápio, essa troca vale; para o saldo de uma conta bancária, não valeria.',
        'Dá para ir além: apagar a cópia no momento em que o dono salva (**invalidar**). Mas o TTL continua como rede de segurança, caso a invalidação falhe.',
        'E o preço que vale na encomenda é o que fica gravado nela, lido do banco na hora de confirmar. O cache só serve a vitrine; ele nunca decide quanto o cliente paga.',
      ],
      diff: [{ op: '+', text: 'TTL de 5 minutos' }],
      hud: { acerto: 99.2, consultas: 12 },
      scene: {
        update: [
          { id: 'cache', meta: 'vale 5 min' },
          { id: 'db', meta: 'pães, preços, fotos · 300 ms' },
        ],
        trace: [
          { link: 'clientes-site', kind: 'req' },
          { link: 'site-cache', kind: 'hit', note: 'R$ 3,50' },
          { link: 'clientes-site', kind: 'res', reverse: true },
        ],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: "O saldo da conta",
      prompt: "O app usa o saldo da tela para aprovar a transferência. Por quanto tempo essa cópia pode valer?",
      body: [
        "Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.",
      ],
      options: [
        {
          id: 'minuto',
          label: "1 minuto, para aliviar o banco de dados nas horas de mais movimento",
          consequence:
            "Quem acabou de pagar no cartão tem a transferência aprovada com o saldo antigo e gasta um dinheiro que já não tem.",
          hud: {},
        },
        {
          id: 'segundos',
          label: "~5 segundos: quase ninguém percebe uma diferença tão curta",
          consequence:
            "Cinco segundos bastam para uma compra no cartão e uma transferência serem aprovadas com o mesmo saldo. Para aprovar, saldo velho não é incômodo, é erro.",
          hud: {},
        },
        {
          id: 'nenhum',
          label: "Nenhum: aprovar sempre com o saldo lido do banco de dados na hora",
          consequence:
            "Cada aprovação vai ao banco de dados, mais lenta e mais cara, e nunca usa saldo velho. Aqui é essa a troca que vale.",
          hud: {},
        },
      ],
      recommended: 'nenhum',
      explanation: [
        "O **TTL** acompanha o ritmo da mudança e o estrago do dado velho. Cardápio: 5 minutos. Cotação do dólar numa página de notícias: segundos. Saldo que aprova uma transferência: nenhum cache. A decisão lê do banco de dados, como o preço da encomenda na padaria.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Rápido, com prazo de validade',
      body: [
        'O **cache** guarda o cardápio pronto: o servidor entrega em 5 ms em vez de 300, e o banco descansa. A **taxa de acerto** mostra quanto ele ajuda, e o **TTL** de 5 minutos limita quanto tempo uma cópia pode ficar velha.',
        'Cache resolve leituras repetidas de algo que muda pouco. Quando nada se repete muito, ele só acrescenta uma peça e um defeito novo. O primeiro caso do módulo, o **mural de avisos**, mostra justamente essa decisão.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Antes de pôr um cache, responda: a mesma resposta se repete muito? E quanto tempo ela pode ficar velha?',
      },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const licoesFundamentos = [abrirUmLink, oQuePrecisaSerBom, contaDeGuardanapo, ondeGuardar, guardarAResposta];
