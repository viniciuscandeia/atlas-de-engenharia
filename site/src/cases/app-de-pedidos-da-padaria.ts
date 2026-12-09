import type { Case, MetricDef } from './types';
import { metricasUsuario } from './licoes-usuario';

// Caso que fecha o módulo 09. Roteiro em docs/planejamento/modulos/09-do-lado-do-usuario.md.
// A Padaria Bom Grão (a do módulo 1 e do módulo 4) recebe 300 encomendas por dia, metade pelo app, que 2.400 clientes instalaram.
// 40% das encomendas do app chegam entre 6h30 e 8h: 60 em 90 min; com ≈25 requisições cada, 60 × 25 ÷ 5.400 s ≈ 0,3 por segundo.
// Versões em campo: 2.3 (70%), 2.1 (15%) e 1.6 (15%, de um ano atrás): 15% de 2.400 = 360 clientes.
// Abrir o app do zero: 1,0 s (sistema) + 2,4 s (três programas de terceiros) + 2,0 s (catálogo de 80 itens) + 0,6 s (desenhar) = 6 s;
// só com o cardápio do dia: 1,0 + ≈1,0 (conexão e o cardápio do dia em texto, ≈20 KB) + 0,6 ≈ 2,6 s.
// A 2.4 sai para 5% (120 clientes); o modelo de celular que fecha é 5% deles: 6 clientes (120 se fosse para todos).
// Ligações por semana: 6 de quem não consegue usar o app por acessibilidade + 15 dos vizinhos que falam espanhol = 21.
// As contagens por dia, semana e mês são estimativas para comparar opções.

const M = {
  esgotado: { id: 'esgotado', curto: 'Esgotado', label: 'Pedidos que só descobrem no balcão que o item acabou, por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  abrir: { id: 'abrir', curto: 'Abrir', label: 'Tempo para o app abrir num celular de entrada', unit: 's', origem: 'calculado', better: 'down', format: 'dec1', icon: 'cronometro' },
  desistem: { id: 'desistem', curto: 'Desistem', label: 'Pedidos abandonados no ônibus, por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'alvo' },
  dobro: { id: 'dobro', curto: 'Em dobro', label: 'Pedidos cobrados em dobro por mês', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'moedas' },
  antiga: { id: 'antiga', curto: 'Versão 1.6', label: 'Clientes da versão de um ano atrás sem conseguir pedir', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'pecas' },
  fecha: { id: 'fecha', curto: 'Fecha', label: 'Clientes com o app fechando sozinho', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
} satisfies Record<string, MetricDef>;

export const appDePedidosDaPadaria = {
  id: 'app-de-pedidos-da-padaria',
  locale: 'pt-br',
  title: 'App de pedidos da padaria',
  summary: 'A padaria no celular, com rede ruim e versões antigas.',
  minutes: 30,
  formato: 'caso',
  modulo: '09-do-lado-do-usuario',
  objetivos: [
    'Fazer o link e o app abrirem rápido num celular de entrada',
    'Mostrar o que é verdade, mesmo com rede ruim',
    'Conviver com as versões antigas e lançar a nova com cuidado',
    'Atender quem usa leitor de tela, letra grande ou outra língua',
  ],
  premises: [
    { id: 'P1', text: 'A Padaria Bom Grão recebe 300 encomendas por dia; metade vem pelo app, que 2.400 clientes instalaram.' },
    { id: 'P2', text: '40% das encomendas do app chegam entre 6h30 e 8h: 60 em 90 minutos, muitas de dentro do ônibus.' },
    { id: 'P3', text: 'Três versões do app estão em uso: 2.3 (70%), 2.1 (15%) e 1.6 (15%), de um ano atrás. Desde a 2.0, o app manda a versão em todo pedido.' },
    { id: 'P4', text: 'As fotos do cardápio já saem pela CDN, como no módulo 4. O pagamento passa por um provedor de pagamento.' },
  ],
  metrics: [metricasUsuario.previa, metricasUsuario.vazamento, M.esgotado, M.abrir, M.desistem, M.dobro, M.antiga, M.fecha, metricasUsuario.leitor, metricasUsuario.telefone],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'O app de que todo mundo reclama',
      body: [
        'O dono da Bom Grão pede: "Das 300 encomendas por dia, metade já vem pelo app, que 2.400 clientes instalaram. E vêm as reclamações: o app demora para abrir, no ônibus fica tela branca, quem não atualiza há um ano não consegue pedir desde segunda, um cliente cego não consegue montar o pedido, e os vizinhos que falam espanhol continuam ligando. E o link do cardápio que mandamos no grupo do bairro chega sem foto nem nada."',
        '40% das encomendas do app chegam entre 6h30 e 8h: 60 em 90 minutos. Cada uma faz ≈25 requisições: 60 × 25 ÷ 5.400 s ≈ 0,3 por segundo. A carga é pequena de propósito; o difícil aqui está no celular de cada cliente.',
      ],
      diff: [
        { op: '+', text: 'App com 2.400 clientes, em três versões' },
        { op: '+', text: 'API da padaria, banco e CDN das fotos' },
      ],
      hud: { previa: 2, vazamento: 0, esgotado: 12, abrir: 6, desistem: 9, dobro: 4, antiga: 360, fecha: 0, 'leitor-de-tela-compra': 2, telefone: 21 },
      hudTargets: { previa: 0, vazamento: 0, abrir: 3, dobro: 0, antiga: 0, fecha: 0, 'leitor-de-tela-compra': 0, telefone: 5 },
      scene: {
        add: [
          { id: 'clientes', kind: 'pessoas', label: 'Clientes', col: 0, row: 1, meta: '2.400' },
          { id: 'app', kind: 'cliente', label: 'App', col: 1, row: 1, meta: '2.3 · 2.1 · 1.6', parts: ['3 de terceiros', 'catálogo: 80 itens'] },
          { id: 'cdn', kind: 'cache', label: 'CDN', col: 2, row: 0, meta: 'fotos' },
          { id: 'api', kind: 'servico', label: 'API da padaria', col: 3, row: 1, meta: '≈0,3 por segundo' },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 4, row: 1, parts: ['cardápio', 'encomendas'] },
        ],
        addLinks: [
          { id: 'clientes-app', from: 'clientes', to: 'app' },
          { id: 'app-api', from: 'app', to: 'api', label: 'pedido' },
          { id: 'app-cdn', from: 'app', to: 'cdn', label: 'fotos' },
          { id: 'api-banco', from: 'api', to: 'banco' },
        ],
        trace: [
          { link: 'clientes-app', kind: 'req', note: '6h45' },
          { link: 'app-cdn', kind: 'hit', note: 'fotos' },
          { link: 'app-api', kind: 'req', note: 'encomenda' },
          { link: 'api-banco', kind: 'req' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/01-fundamentos-de-arquitetura-de-clientes', 'arquitetura-de-clientes/21-arquiteturas-de-clientes-moveis'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Versionar sem quebrar?',
      prompt: 'A API da padaria vai mandar um estado novo de encomenda, "no forno", que o app de um ano atrás não conhece. Como esse app deveria ter sido escrito?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'erro',
          label: 'Dando erro em qualquer valor que não conhece',
          consequence: 'Um estado novo derruba a tela de quem não atualizou.',
          hud: {},
        },
        {
          id: 'tolerante',
          label: 'Ignorando o que não conhece, com texto genérico',
          consequence: 'Isso: é o leitor tolerante. A 1.6 mostra "em preparo" e segue.',
          hud: {},
        },
        {
          id: 'fechar',
          label: 'Fechando, para obrigar a pessoa a atualizar o app',
          consequence: 'Quem não pode atualizar perde o app por causa de uma palavra nova.',
          hud: {},
        },
      ],
      recommended: 'tolerante',
      explanation: ['O leitor tolerante do módulo 8 vale também para o app: é ele que deixa a padaria mudar a API com versões antigas em campo.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'link',
      kind: 'decisao',
      short: 'Link',
      title: 'O link no grupo do bairro',
      prompt: 'Como montar a página do cardápio do dia, a que vai no link do grupo?',
      body: [
        'A padaria manda o link do cardápio do dia no grupo do bairro. O cardápio do site antigo não aceita encomenda; desde o ano passado, o link vai para a versão web do app de pedidos, feita como um programa que monta tudo no navegador: a prévia chega só com o nome da padaria, sem foto nem pão, e num celular de entrada a página leva ≈5 s.',
        'O cardápio do dia muda duas vezes: às 5h30, com os pães da manhã, e às 15h, com os da tarde. No topo, a versão web cumprimenta quem já tem conta: "Olá, Ana".',
      ],
      options: [
        {
          id: 'quando-muda',
          label: 'Montar o cardápio quando ele muda e entregar pela CDN',
          consequence: 'O cardápio é montado às 5h30 e às 15h, e a CDN entrega a mesma cópia a todos: a prévia mostra o pão de queijo e o preço, e a página abre em ≈1,3 s. O "Olá, Ana" é preenchido depois, no celular.',
          hud: { previa: 0 },
        },
        {
          id: 'servidor-cdn',
          label: 'Montar no servidor a cada visita, com "Olá, Ana" no topo, e guardar na CDN',
          consequence: 'A prévia funciona, até a CDN guardar a página da Ana e entregá-la ao vizinho seguinte, com o nome e o último pedido dela: o dado de um cliente aparece para outro.',
          hud: { previa: 0, vazamento: 2 },
          scene: { update: [{ id: 'cdn', state: 'falha', meta: 'guardou a da Ana' }] },
        },
        {
          id: 'foto-fixa',
          label: 'Continuar no navegador, com uma foto fixa da fachada na prévia',
          consequence: 'O link passa a mostrar a fachada, nunca o pão do dia, e a página continua levando ≈5 s.',
          hud: { previa: 1 },
        },
      ],
      recommended: 'quando-muda',
      explanation: [
        'É a página da rota da Serra Azul de novo: igual para todos e muda duas vezes por dia, então é **montada antes de alguém pedir**, com um **frescor tolerado** de minutos, porque o preço final é conferido ao fechar o pedido. O que é de uma pessoa ("Olá, Ana") fica fora da cópia guardada.',
      ],
      diff: [{ op: '+', text: 'Cardápio do dia montado às 5h30 e às 15h, entregue pela CDN' }],
      hud: { previa: 0 },
      scene: {
        update: [{ id: 'cdn', meta: 'fotos e cardápio' }],
        addLinks: [{ id: 'api-cdn', from: 'api', to: 'cdn', label: '5h30 e 15h' }],
        trace: [
          { link: 'api-cdn', kind: 'req', note: 'cardápio montado' },
          { link: 'app-cdn', kind: 'hit', note: 'prévia com foto' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/10-estrategias-de-renderizacao'],
      objetivo: 0,
    },
    {
      id: 'pao-de-queijo',
      kind: 'decisao',
      short: 'Esgotou',
      title: 'O pão de queijo das 7h',
      prompt: 'O que o app faz com o cardápio, para ninguém descobrir no balcão que o pão acabou?',
      body: [
        'O pão de queijo esgota todo dia por volta das 7h. O app baixa o cardápio quando abre e o guarda até fechar: quem abriu às 6h40 ainda vê o pão de queijo às 7h10, encomenda, paga e só descobre no balcão. São ≈12 pedidos por dia.',
      ],
      options: [
        {
          id: 'pedido-feito',
          label: 'Mostrar "pedido feito" na hora e conferir o estoque depois',
          consequence: 'O cliente vê "pedido feito" e entra no ônibus. Minutos depois o servidor recusa, e o aviso chega quando ele já está no balcão: os 12 por dia continuam, agora com uma promessa quebrada.',
          hud: { esgotado: 12 },
          scene: { update: [{ id: 'app', meta: '"pedido feito"', state: 'falha' }] },
        },
        {
          id: 'prazo-curto',
          label: 'Cardápio com prazo curto; o servidor confere ao fechar',
          consequence: 'O cardápio vale 1 minuto e é buscado de novo quando a tela volta a aparecer. Ao fechar o pedido, o servidor confere o estoque: se dois pegam o último pão no mesmo segundo, o segundo lê "O pão de queijo acabou agora; troque ou tire do pedido", antes de pagar.',
          hud: { esgotado: 0 },
        },
        {
          id: 'dez-minutos',
          label: 'Buscar o cardápio de novo a cada 10 minutos',
          consequence: 'Melhora, mas quem pede até 10 minutos depois de o pão acabar ainda o vê, encomenda e paga, e o servidor não confere: ≈3 por dia descobrem no balcão.',
          hud: { esgotado: 3 },
        },
      ],
      recommended: 'prazo-curto',
      explanation: [
        'O cardápio é **estado de servidor**: o estoque mora na padaria, e o app tem uma cópia com prazo. A cópia serve para escolher; quem decide é o servidor, ao fechar o pedido. A **atualização otimista** não serve aqui, porque seria prometer um pão que talvez não exista.',
      ],
      diff: [
        { op: '~', text: 'Cardápio no app: cópia que vale 1 minuto' },
        { op: '+', text: 'Servidor confere o estoque ao fechar o pedido' },
      ],
      hud: { esgotado: 0 },
      scene: {
        update: [{ id: 'app', meta: 'cópia de 1 min' }],
        trace: [
          { link: 'app-api', kind: 'req', note: 'fechar pedido' },
          { link: 'api-banco', kind: 'req', note: 'ainda tem?' },
          { link: 'app-api', kind: 'res', reverse: true, note: 'acabou agora' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/07-estado-de-servidor-e-busca-de-dados-no-cliente'],
      objetivo: 1,
    },
    {
      id: 'abrir',
      kind: 'problema',
      short: 'Abertura',
      title: 'Seis segundos para abrir',
      body: [
        'Num celular de entrada, o app leva 6 s do toque no ícone até o cardápio. Ao abrir do zero, ele inicia três programas de terceiros (análise, anúncios e chat) e carrega o catálogo inteiro, os 80 itens que a padaria já vendeu, com as fotos de todos, antes de desenhar a primeira tela.',
        'Quebrado em pedaços, como na lição O que deixa a página lenta: ≈1,0 s até o sistema criar o app, ≈2,4 s dos três programas, ≈2,0 s do catálogo inteiro e ≈0,6 s para desenhar.',
      ],
      conceitos: [
        {
          id: 'partida-fria',
          termo: 'Abertura do app do zero',
          texto: 'Abrir o app quando ele não estava rodando: o sistema cria o app, ele se inicia e desenha a primeira tela. É o pior caso, e o que se mede no aparelho de referência. Tudo o que roda antes da primeira tela entra na conta.',
          formas: ['partida fria', 'abre do zero', 'abrir do zero'],
        },
      ],
      diff: [{ op: '+', text: '6 s = 1,0 + 2,4 + 2,0 + 0,6' }],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: '6 s para abrir' }],
        trace: [
          { link: 'clientes-app', kind: 'req', note: 'toca no ícone' },
          { link: 'app-cdn', kind: 'req', note: '80 fotos' },
          { link: 'clientes-app', kind: 'res', reverse: true, note: '6 s' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/18-performance-mobile'],
      objetivo: 0,
    },
    {
      id: 'primeira-tela',
      kind: 'decisao',
      short: 'Abrir',
      title: 'O que a primeira tela precisa',
      prompt: 'O app leva 6 s para abrir num celular de entrada. O que mudar?',
      body: ['O painel mostra o tempo para o app abrir num celular de entrada.'],
      options: [
        {
          id: 'logo',
          label: 'Uma tela de abertura com o logo enquanto tudo carrega',
          consequence: 'A pessoa vê o logo mais cedo, mas o cardápio chega depois: a tela a mais custa ≈0,5 s, e o cardápio aparece em ≈6,5 s.',
          hud: { abrir: 6.5 },
        },
        {
          id: 'cardapio',
          label: 'Primeira tela só com o cardápio do dia; o resto depois',
          consequence: 'O app desenha o cardápio do dia (12 itens, fotos do tamanho da tela pela CDN) e só depois inicia os programas de terceiros e o resto do catálogo: 1,0 + ≈1,0 (conexão e o cardápio do dia em texto, ≈20 KB; as fotos chegam depois do primeiro desenho) + 0,6 ≈ 2,6 s.',
          hud: { abrir: 2.6 },
        },
        {
          id: 'leves',
          label: 'Trocar os programas de terceiros por versões mais leves',
          consequence: 'Os 2,4 s dos programas viram 1,6 s, mas o catálogo inteiro continua na frente: ≈5,2 s.',
          hud: { abrir: 5.2 },
        },
      ],
      recommended: 'cardapio',
      explanation: [
        'Na **abertura do app do zero**, tudo o que roda antes da primeira tela entra na conta. A primeira tela precisa só do cardápio do dia; o resto vem depois dela, como o chat e a análise da Serra Azul. A tela de abertura mostra a espera, não a encurta.',
        'O limite vira **orçamento de desempenho**: até 3 s para abrir, no aparelho de referência, conferido no pipeline a cada versão.',
      ],
      diff: [
        { op: '~', text: 'Primeira tela: só o cardápio do dia' },
        { op: '~', text: 'Terceiros e catálogo inteiro depois' },
      ],
      hud: { abrir: 2.6 },
      scene: {
        update: [{ id: 'app', meta: '2,6 s para abrir', parts: ['cardápio: 12 itens', 'terceiros depois'] }],
        trace: [
          { link: 'clientes-app', kind: 'req', note: 'toca no ícone' },
          { link: 'app-cdn', kind: 'hit', note: '12 fotos' },
          { link: 'clientes-app', kind: 'res', reverse: true, note: '2,6 s' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/18-performance-mobile', 'arquitetura-de-clientes/17-performance-web'],
      objetivo: 0,
    },
    {
      id: 'onibus',
      kind: 'decisao',
      short: 'Ônibus',
      title: 'Pedido de dentro do ônibus',
      prompt: 'O que o app faz quando o sinal some no meio do pedido?',
      body: [
        'Muitos pedidos das 6h30 saem de dentro do ônibus, e o sinal some entre um ponto e outro. Hoje o app mostra tela branca enquanto espera: ≈9 clientes por dia desistem do pedido. E quem toca em "pagar" e não vê resposta toca de novo: ≈4 pedidos por mês cobrados em dobro.',
      ],
      options: [
        {
          id: 'sem-conexao',
          label: 'Tela de "sem conexão" até a rede voltar, e "pagar" liberado para tocar de novo',
          consequence: 'O pedido que estava montado some atrás do aviso, e mais gente desiste: ≈12 por dia. O "pagar" tocado duas vezes segue cobrando em dobro.',
          hud: { desistem: 12, dobro: 4 },
        },
        {
          id: 'esqueleto',
          label: 'Esqueleto de conteúdo na tela toda, e "pagar" repete sozinho até dar certo',
          consequence: 'Menos tela branca, mas o pedido montado também vira esqueleto: ≈6 desistem por dia. E cada repetição do pagamento sai com uma chave nova: ≈9 cobrados em dobro por mês.',
          hud: { desistem: 6, dobro: 9 },
        },
        {
          id: 'com-a-hora',
          label: 'O que já tinha, com a hora; "pagar" trava e repete com a mesma chave',
          consequence: 'O cardápio e o pedido montado ficam na tela, com "atualizado às 6h52", e as leituras tentam de novo sozinhas. O "pagar" trava, e o app só repete com a mesma chave de idempotência: o provedor de pagamento cobra uma vez. Desiste ≈1 por dia.',
          hud: { desistem: 1, dobro: 0 },
        },
      ],
      recommended: 'com-a-hora',
      explanation: [
        'O que já está na memória da tela fica, como **dado anterior marcado com a hora**, e as leituras usam **tentar de novo, automático e manual**. O pagamento não repete como as leituras: o botão trava, e o app só o reenvia com a mesma chave de idempotência do módulo 7.',
        'Nada é guardado no aparelho para mandar depois. Pedido que sai sem rede, numa fila no celular, é assunto da lição Funcionar sem rede.',
      ],
      diff: [
        { op: '+', text: 'Pedido montado fica na tela, com a hora' },
        { op: '~', text: '"Pagar" trava e repete com a mesma chave' },
      ],
      hud: { desistem: 1, dobro: 0 },
      scene: {
        add: [{ id: 'provedor', kind: 'externo', label: 'Provedor', col: 4, row: 0, meta: 'pagamento' }],
        addLinks: [{ id: 'api-provedor', from: 'api', to: 'provedor', label: 'cobrar' }],
        trace: [
          { link: 'app-api', kind: 'falha', note: 'pagar · sem sinal' },
          { link: 'app-api', kind: 'req', note: 'mesma chave' },
          { link: 'api-provedor', kind: 'req', note: 'uma cobrança' },
          { link: 'app-api', kind: 'res', reverse: true, note: 'pago' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede'],
      objetivo: 1,
    },
    {
      id: 'segunda',
      kind: 'decisao',
      short: 'Versão 1.6',
      title: 'A versão de um ano atrás',
      prompt: 'Como fazer os clientes da 1.6 voltarem a pedir?',
      body: [
        'Na segunda, a padaria passou a exigir o horário de retirada em cada encomenda. A 1.6, de um ano atrás, não manda esse campo, e desde então toda encomenda dela volta com erro, que ela mostra como "Algo deu errado": 15% dos 2.400 clientes do app, ≈360, não conseguem pedir.',
      ],
      options: [
        {
          id: 'notificar',
          label: 'Mandar a todos os clientes uma notificação pedindo para atualizar o app',
          consequence: 'Parte atualiza. Muitos nem abrem a notificação, e alguns têm celular que não aceita a versão nova: se ≈40% atualizam, 360 × 0,6 ≈ 220 seguem sem pedir.',
          hud: { antiga: 220 },
        },
        {
          id: 'sem-horario',
          label: 'Aceitar sem horário, como "a partir das 7h", e bloquear só depois',
          consequence: 'O servidor reconhece a 1.6 porque ela não manda versão, e aceita a encomenda sem horário, marcada "a partir das 7h". Quando a 1.6 cair abaixo de 3%, a versão mínima sobe, e da 2.1 em diante o bloqueio tem tela com saída.',
          hud: { antiga: 0 },
        },
        {
          id: 'bloquear',
          label: 'Bloquear a 1.6 de vez, com a tela de atualização obrigatória',
          consequence: 'A 1.6 nasceu antes da tela de atualização: só recebe mais um erro. Nada muda para os 360.',
          hud: { antiga: 360 },
          scene: { update: [{ id: 'app', state: 'falha', meta: '1.6: só erro' }] },
        },
      ],
      recommended: 'sem-horario',
      explanation: [
        'A **cauda de versões antigas** não some, e a mudança de segunda era uma mudança que quebra para ela. Com a **versão do app em todo pedido**, o servidor reconhece a 1.6 pela falta e aceita o formato antigo. A **versão mínima** vem depois, quando a cauda encolher.',
      ],
      diff: [
        { op: '~', text: 'Encomenda sem horário: "a partir das 7h"' },
        { op: '+', text: 'Bloqueio da 1.6 só abaixo de 3%' },
      ],
      hud: { antiga: 0 },
      scene: {
        update: [{ id: 'api', meta: 'aceita sem horário' }],
        trace: [
          { link: 'app-api', kind: 'req', note: '1.6 · sem horário' },
          { link: 'app-api', kind: 'res', reverse: true, note: 'a partir das 7h' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo'],
      objetivo: 2,
    },
    {
      id: 'pedir-de-novo',
      kind: 'solucao',
      short: 'De novo',
      title: '"Pedir de novo o de sempre?"',
      body: [
        'Toda sexta, a padaria manda uma mensagem: "Pedir de novo o de sempre?". O link abre o app direto na tela de repetir o pedido, que só existe da 2.1 em diante. Na 1.6, abria o app numa tela em branco.',
        'A 1.6 não muda mais, então a mudança é de quem manda: a API sabe a versão de cada cliente pelo último pedido. Quem tem a 2.1 em diante recebe o link para a tela; quem está na 1.6, ou não tem o app, recebe o link da versão web, já com o pedido de sempre.',
      ],
      conceitos: [
        {
          id: 'link-para-tela',
          termo: 'Link que abre uma tela do app',
          texto: 'Um endereço que, tocado no celular, abre o app direto numa tela (o pedido de sempre, um item do cardápio). Precisa de saída para quem não tem o app ou tem uma versão sem aquela tela: a versão web, ou a tela inicial com um aviso.',
          formas: ['links que abrem uma tela do app'],
        },
      ],
      diff: [
        { op: '+', text: '2.1 em diante: link para a tela de repetir' },
        { op: '+', text: '1.6 e sem app: link da versão web' },
      ],
      hud: {},
      scene: {
        trace: [
          { link: 'app-api', kind: 'res', reverse: true, note: '2.1: abre a tela' },
          { link: 'app-api', kind: 'res', reverse: true, note: '1.6: versão web' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/08-roteamento-e-navegacao-no-cliente', 'arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo'],
      objetivo: 2,
    },
    {
      id: 'versao-nova',
      kind: 'problema',
      short: 'A 2.4',
      title: 'A 2.4 sai para 5%',
      body: [
        'A 2.4 traz o cardápio com vídeo dos pães saindo do forno. Ela sai para 5% dos clientes, pela liberação gradual do módulo 6: 120 pessoas. Em uma hora, os relatórios de falhas mostram que ela fecha sozinha ao abrir o cardápio, só num modelo de celular com sistema antigo. Comparada com a 2.3 no mesmo período, a 2.4 fecha 30 vezes mais a cada mil aberturas.',
        'O app fecha no celular de 6 dos 120 clientes. E o app instalado não volta atrás: quem já tem a 2.4 continua com ela.',
      ],
      conceitos: [
        {
          id: 'relatorio-de-falhas',
          termo: 'Relatório de falhas do app',
          texto: 'O registro que o app manda quando fecha sozinho ou trava: onde no código, em que versão, em que modelo de celular e sistema. É o log de um programa que roda no celular dos outros.',
          formas: ['relatórios de falhas'],
        },
        {
          id: 'saude-por-versao',
          termo: 'Saúde por versão',
          texto: 'É o canário do módulo 6 no app: a versão anterior é o grupo de controle, e os números (fechamentos a cada mil aberturas, pedidos concluídos) são separados por versão, para comparar a nova com a anterior enquanto ela sai para poucos. Versão nova pior que a anterior pausa a liberação.',
        },
      ],
      diff: [
        { op: '+', text: 'A 2.4 para 5%: 120 clientes' },
        { op: '+', text: 'Fecha 30 vezes mais que a 2.3, num modelo só' },
      ],
      hud: { fecha: 6 },
      scene: {
        add: [
          { id: 'nova', kind: 'cliente', label: 'App 2.4', col: 1, row: 2, state: 'falha', meta: '5% · 120' },
          { id: 'falhas', kind: 'externo', label: 'Relatórios de falhas', col: 0, row: 2, meta: 'por versão' },
        ],
        addLinks: [
          { id: 'nova-api', from: 'nova', to: 'api' },
          { id: 'nova-falhas', from: 'nova', to: 'falhas', label: 'relatório' },
        ],
        trace: [{ link: 'nova-falhas', kind: 'falha', note: 'fechou' }],
      },
      aprofundar: ['arquitetura-de-clientes/24-observabilidade-no-cliente', 'arquitetura-de-clientes/22-distribuicao-de-clientes-moveis'],
      objetivo: 2,
    },
    {
      id: 'pausar',
      kind: 'decisao',
      short: 'Pausar?',
      title: 'Seguir, voltar ou pausar',
      prompt: 'A 2.4 fecha sozinha num modelo de celular, em 6 dos 120 clientes que já a têm. O que fazer?',
      body: ['O painel mostra os clientes com o app fechando sozinho.'],
      options: [
        {
          id: 'voltar',
          label: 'Voltar à versão anterior em todos os 120 celulares que já têm a 2.4',
          consequence: 'Não há como: o app instalado não volta atrás. Enquanto o time procura um jeito, os 6 seguem com o app fechando.',
          hud: { fecha: 6 },
          scene: { update: [{ id: 'nova', meta: 'não volta atrás' }] },
        },
        {
          id: 'pausar',
          label: 'Pausar em 5%, desligar o vídeo na 2.4 e corrigir para frente',
          consequence: 'A liberação para em 5%. A chave de desligamento do módulo 6 tira o vídeo do cardápio na 2.4, só naquele modelo, e o app para de fechar. A 2.4.1 corrige o vídeo, e a liberação recomeça olhando a saúde por versão.',
          hud: { fecha: 0 },
        },
        {
          id: 'seguir',
          label: 'Seguir para 100%: o problema é de um modelo só',
          consequence: 'O modelo é 5% dos celulares dos clientes: com a 2.4 para todos, ≈120 clientes ficam com o app fechando ao abrir o cardápio.',
          hud: { fecha: 120 },
        },
      ],
      recommended: 'pausar',
      explanation: [
        'A **saúde por versão** compara a 2.4 com a 2.3 enquanto ela está em poucos, e o **relatório de falhas do app** diz onde: um modelo, um sistema, o vídeo. No app instalado não se volta atrás; corrige-se para frente, e a chave de desligamento do módulo 6 apaga a função quebrada enquanto a correção não chega.',
      ],
      diff: [
        { op: '~', text: 'Liberação da 2.4 pausada em 5%' },
        { op: '-', text: 'Vídeo desligado na 2.4, naquele modelo' },
      ],
      hud: { fecha: 0 },
      scene: {
        update: [{ id: 'nova', state: 'ok', meta: 'vídeo desligado' }],
        trace: [
          { link: 'nova-api', kind: 'req', note: 'chaves?' },
          { link: 'nova-api', kind: 'res', reverse: true, note: 'vídeo: desligado' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/22-distribuicao-de-clientes-moveis', 'arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo'],
      objetivo: 2,
    },
    {
      id: 'todos',
      kind: 'decisao',
      short: 'Todos',
      title: 'Seu Joaquim e Dona Cida',
      prompt: 'Como fazer os dois pedirem pelo app?',
      body: [
        'Seu Joaquim é cego e usa leitor de tela: o botão de pôr cada pão no pedido é um "+" sem nome, e ele ouve "botão, botão, botão". Dona Cida usa a letra grande do celular, e o botão "pagar" fica cortado para fora da tela. Os dois ligam para encomendar, com ≈6 ligações por semana de quem o app não atende.',
      ],
      options: [
        {
          id: 'travar',
          label: 'Nome em cada botão, e a letra do app travada no tamanho padrão',
          consequence: 'Seu Joaquim pede sozinho. Dona Cida passa a ver o "pagar", mas não consegue ler o cardápio com a letra pequena, e segue ligando, com outros como ela: ≈3 ligações por semana desse grupo.',
          hud: { 'leitor-de-tela-compra': 0, telefone: 18 },
        },
        {
          id: 'nome-e-letra',
          label: 'Nome em cada botão, e a tela que cresce com a letra',
          consequence: 'O leitor diz "Pôr pão de queijo no pedido, botão". A tela cresce com a letra escolhida no celular, quebra linha e rola, e o "pagar" fica sempre ao alcance. As ligações desse grupo caem de 6 para ≈1 por semana.',
          hud: { 'leitor-de-tela-compra': 0, telefone: 16 },
        },
        {
          id: 'mais',
          label: 'Um "+" maior e com mais contraste em cada pão',
          consequence: 'Quem enxerga pouco acha o "+" mais fácil, mas o leitor segue dizendo "botão", e o "pagar" segue cortado: ≈4 ligações por semana desse grupo.',
          hud: { 'leitor-de-tela-compra': 2, telefone: 19 },
        },
      ],
      recommended: 'nome-e-letra',
      explanation: [
        'O "+" já é um **elemento nativo**; falta o **nome acessível**: "Pôr pão de queijo no pedido". E a letra grande é escolha da pessoa no celular: a tela cresce com ela, em vez de cortar o botão. Travar a letra troca um problema pelo outro.',
      ],
      diff: [
        { op: '+', text: 'Nome em cada "+": "Pôr pão de queijo no pedido"' },
        { op: '~', text: 'Tela cresce com a letra do celular' },
      ],
      hud: { 'leitor-de-tela-compra': 0, telefone: 16 },
      scene: {
        trace: [
          { link: 'clientes-app', kind: 'req', note: 'próximo' },
          { link: 'clientes-app', kind: 'res', reverse: true, note: '"Pôr pão"' },
        ],
      },
      aprofundar: ['arquitetura-de-clientes/19-acessibilidade'],
      objetivo: 3,
    },
    {
      id: 'espanhol',
      kind: 'decisao',
      short: 'Espanhol',
      title: 'O cardápio em espanhol',
      prompt: 'Como pôr o app em espanhol?',
      body: [
        'Na rua da padaria moram famílias que falam espanhol, e elas ligam ≈15 vezes por semana para encomendar. O app vai ganhar espanhol. Na primeira tentativa, alguém juntou pedaços no código: "Pediste " + n + " panes de queso" mostra "Pediste 1 panes de queso".',
      ],
      options: [
        {
          id: 'pedacos',
          label: 'Traduzir palavra por palavra e juntar os pedaços no código',
          consequence: 'Sai "1 panes de queso", o horário de retirada aparece no jeito brasileiro e metade das famílias continua ligando para confirmar: ≈9 por semana.',
          hud: { telefone: 10 },
        },
        {
          id: 'catalogo',
          label: 'Frases inteiras no catálogo; preço e horário pelo locale',
          consequence: 'Sai "Pediste 1 pan de queso", com o preço e o horário de retirada escritos para o locale de quem lê. O pedido segue para a padaria em centavos e com o horário em formato de máquina. As ligações caem para ≈2 por semana.',
          hud: { telefone: 3 },
        },
        {
          id: 'pesos',
          label: 'Mostrar os preços em pesos para quem lê em espanhol',
          consequence: 'As famílias pagam em reais; ver pesos confunde, e elas ligam para confirmar o valor: ≈11 por semana.',
          hud: { telefone: 12 },
        },
      ],
      recommended: 'catalogo',
      explanation: [
        'É a **mensagem inteira com lacunas**, no **catálogo de mensagens**, com uma forma para 1 e outra para vários. O **locale** escreve o preço e o horário na tela; dentro do sistema, tudo segue em **formato de máquina**, e a moeda continua a de quem vende: reais.',
      ],
      diff: [
        { op: '+', text: 'Catálogo em espanhol, frases inteiras' },
        { op: '~', text: 'Preço e horário formatados pelo locale' },
      ],
      hud: { telefone: 3 },
      scene: {
        update: [{ id: 'app', meta: 'pt · es' }],
        trace: [{ link: 'app-api', kind: 'req', note: '350 centavos' }],
      },
      aprofundar: ['arquitetura-de-clientes/20-internacionalizacao-de-texto', 'tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale'],
      objetivo: 3,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'O app de um banco pequeno leva 7 s para abrir: carrega o extrato de 12 meses, as ofertas e dois programas de análise antes de mostrar o saldo. O que vai primeiro?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'logo',
          label: 'Uma tela de abertura com o logo do banco, enquanto carrega',
          consequence: 'A espera continua de 7 s, agora com logo.',
          hud: {},
        },
        {
          id: 'saldo',
          label: 'O saldo primeiro; extrato, ofertas e análise depois',
          consequence: 'Isso: a primeira tela só precisa do saldo, com a hora em que foi lido; o resto vem depois dela.',
          hud: {},
        },
        {
          id: 'junto',
          label: 'Tudo junto, em um só pedido maior ao servidor',
          consequence: 'Um pedido maior ainda espera o extrato inteiro antes do saldo.',
          hud: {},
        },
      ],
      recommended: 'saldo',
      explanation: ['A abertura do app do zero se mede no aparelho de referência, e a primeira tela leva só o que ela mostra.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'A padaria no celular de todo mundo',
      body: [
        'O link do grupo mostra o pão do dia, e o app abre em ≈2,6 s, só com o cardápio do dia (**abertura do app do zero**). O cardápio é uma cópia com prazo, e o servidor confere ao fechar. No ônibus, a tela guarda o que tinha e o "pagar" cobra uma vez. A 1.6 voltou a pedir, o **link que abre uma tela do app** tem saída, e a 2.4 parou em 5% pelo **relatório de falhas do app** e pela **saúde por versão**. Seu Joaquim, Dona Cida e os vizinhos que falam espanhol pedem pelo app.',
        'O módulo seguinte sai do celular e volta para o servidor: quando separar um serviço, e como os serviços conversam por mensagens.',
      ],
      callout: { tone: 'ideia', text: 'Do lado do usuário, o servidor é a parte fácil: o difícil é o celular fraco, a rede que cai, a versão velha e a pessoa que não é você.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
