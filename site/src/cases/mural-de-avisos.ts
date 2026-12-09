import type { Case } from './types';

// Primeiro caso da trilha: o menor sistema que ainda usa tudo do módulo 01.
// Pico e volume são calculados a partir das premissas; tempo de resposta, disponibilidade e custo são ilustrativos.

export const mural = {
  id: 'mural-de-avisos',
  locale: 'pt-br',
  title: 'Mural de avisos do condomínio',
  summary: 'O síndico quer trocar o papel do elevador por um mural na internet. O menor sistema possível, decidido com números.',
  minutes: 15,
  formato: 'caso',
  modulo: '01-fundamentos',
  objetivos: [
    'Transformar o pedido do síndico em metas com número',
    'Estimar o pico antes de escolher peças',
    'Escolher onde o mural roda e onde os avisos ficam',
    'Deixar de fora o que o número não pede',
  ],
  premises: [
    { id: 'P1', text: '120 apartamentos, 2,5 moradores cada: 300 pessoas.' },
    { id: 'P2', text: 'Dia comum: cada pessoa abre o mural 2 vezes. Pico: falta d’água, todos abrem em 5 minutos.' },
    { id: 'P3', text: 'Um aviso tem ~1 KB de texto; 5 avisos por semana.' },
    { id: 'P4', text: 'O menor plano de hospedagem atende ~50 requisições por segundo.' },
    { id: 'P5', text: 'Abrir o mural = ~3 requisições (página, estilo e ícone; só texto, sem fotos).' },
  ],
  metrics: [
    { id: 'pico', curto: 'Pico', label: 'Pico de acessos', unit: 'por s', origem: 'calculado', better: 'neutral', format: 'dec1', icon: 'atividade' },
    { id: 'tempo', curto: 'Abre em', label: 'Tempo para abrir o mural (p99)', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
    { id: 'disp', curto: 'No ar', label: 'Disponibilidade', unit: '%', origem: 'ilustrativo', better: 'up', format: 'dec1', icon: 'escudo' },
    { id: 'custo', curto: 'Custo', label: 'Custo', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  ],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'O síndico quer um mural na internet',
      body: [
        'Num prédio de **120 apartamentos**, os avisos ficam num papel colado no elevador: falta d’água, assembleia, obra na garagem. Metade dos moradores não vê a tempo. O síndico pede: "um site onde eu publico o aviso e todo mundo lê no celular".',
        'É o sistema mais simples que existe: alguém escreve, muita gente lê. Mesmo assim, há escolhas: onde ele roda, onde os avisos ficam guardados, quanto custa por mês. No diagrama, o **?** é o sistema que ainda não existe.',
        'No **painel**: o **pico de acessos** (quantas pessoas abrem o mural por segundo no momento mais movimentado), quanto tempo ele leva para **abrir**, quanto tempo fica **no ar** e quanto **custa** por mês. Cada "?" vira número nos próximos passos.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Até o menor sistema começa com a mesma pergunta: o que ele precisa fazer bem, e quanto?',
      },
      diff: [{ op: '+', text: 'Síndico, moradores e um "?"' }],
      hud: { pico: null, tempo: null, disp: null, custo: null },
      scene: {
        add: [
          { id: 'sindico', kind: 'ator', label: 'Síndico', col: 0, row: 0 },
          { id: 'moradores', kind: 'pessoas', label: 'Moradores', col: 0, row: 2 },
          { id: 'q', kind: 'nota', label: '?', col: 2, row: 1 },
        ],
        addLinks: [
          { id: 'sindico-q', from: 'sindico', to: 'q', label: 'publica' },
          { id: 'moradores-q', from: 'moradores', to: 'q', label: 'lê' },
        ],
        trace: [
          { link: 'sindico-q', kind: 'req' },
          { link: 'moradores-q', kind: 'req' },
          { link: 'moradores-q', kind: 'res', reverse: true },
        ],
      },
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: "Lembra das lições?",
      prompt: "O síndico manda o endereço do mural no grupo do prédio. Um morador toca no link. O que acontece primeiro?",
      body: [
        "Uma pergunta das lições, antes de começar. Responda de cabeça.",
      ],
      options: [
        {
          id: 'dns',
          label: "O celular pergunta ao DNS o número do endereço",
          consequence:
            "Isso: o nome vira número, e só então vai a requisição GET ao servidor do mural.",
          hud: {},
        },
        {
          id: 'grupo',
          label: "O celular baixa o mural direto do aplicativo do grupo",
          consequence:
            "O grupo só passa o link; o mural mora num servidor, e o celular precisa ir até ele.",
          hud: {},
        },
        {
          id: 'aviso',
          label: "O computador do síndico avisa que alguém abriu",
          consequence:
            "Ninguém é avisado: o celular conversa com o servidor do mural, não com o síndico.",
          hud: {},
        },
      ],
      recommended: 'dns',
      explanation: [
        "Todo sistema da trilha começa assim: DNS, requisição, resposta. O resto do caso decide onde fica o servidor que responde.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'requisitos',
      kind: 'decisao',
      short: 'Requisitos',
      title: 'O que precisa ser bom?',
      prompt: 'Antes de começar, você conversa com o síndico. O que vocês combinam?',
      body: [
        'Além do que o mural **faz** (publicar e mostrar avisos), importa **quão bem** ele faz: quão rápido abre, quanto tempo fica no ar, quanto custa. Cada uma dessas qualidades é um **atributo de qualidade**. São eles que decidem as peças do sistema, mais do que a lista de funções.',
        'O que o sistema faz e quão bem, juntos, são os **requisitos**. Escolha o que levar da conversa.',
      ],
      options: [
        {
          id: 'tudo',
          label: 'Pedir tudo no máximo: abrir na hora e nunca sair do ar (99,99%)',
          consequence:
            'O síndico concorda, mas "nunca sair do ar" pede máquinas de reserva e alguém de plantão. O orçamento passa de R$ 2 mil por mês — para avisar falta d’água.',
          hud: { custo: 2000 },
        },
        {
          id: 'medidos',
          label: 'Fechar três metas com número: p99 de 2 s, 99% no ar, R$ 50 por mês',
          consequence:
            'As metas viram linhas no painel. Sair do ar uma noite por mês é aceitável: o papel do elevador continua lá como reserva.',
          hud: {},
        },
        {
          id: 'depois',
          label: 'Combinar só as funções (publicar e ler) e deixar rapidez e custo para depois',
          consequence:
            'Você começa rápido, mas qualquer escolha parece boa porque não há com o que comparar. O custo só aparece na primeira fatura.',
          hud: {},
          scene: { update: [{ id: 'q', meta: 'sem metas: nada para comparar' }] },
        },
      ],
      recommended: 'medidos',
      explanation: [
        'Atributo de qualidade só ajuda a decidir quando tem **número**: "99 de cada 100 aberturas em até 2 segundos no celular" (o p99), não "rápido". Sem número, toda opção parece igualmente boa — ou igualmente ruim.',
        'E o número depende do contexto. Um mural de condomínio que cai uma noite não prejudica ninguém; um sistema de pagamento que cai uma noite perde dinheiro. Por isso 99% aqui é uma meta boa, não preguiça.',
      ],
      diff: [{ op: '+', text: 'Metas no painel (linhas-alvo)' }],
      hud: {},
      hudTargets: { tempo: 2000, disp: 99, custo: 50 },
      scene: {},
      objetivo: 0,
    },
    {
      id: 'guardanapo',
      kind: 'solucao',
      short: 'Estimativa',
      title: 'Conta de guardanapo',
      body: [
        'Antes de escolher qualquer peça, faça a conta. 120 apartamentos com 2,5 moradores são **300 pessoas**. Num dia comum, cada uma abre o mural 2 vezes: 600 acessos por dia. Um dia tem 86.400 segundos, então a média é **menos de 1 acesso a cada 2 minutos**.',
        'O momento que importa é o **pico**: falta d’água, todo mundo abre o mural nos mesmos 5 minutos. São 300 acessos em 300 segundos: **1 acesso por segundo**. E o espaço? Um aviso tem ~1 KB; 5 por semana, por 10 anos, dão menos de 3 MB — cabe numa foto de celular.',
      ],
      callout: {
        tone: 'ideia',
        text: '1 acesso por segundo no pior momento. Qualquer computador atende isso com folga — o desafio aqui não é volume.',
      },
      diff: [{ op: '~', text: 'Pico: ? → 1 por s' }],
      calculo: {
        titulo: 'Pico do mural',
        icone: 'atividade',
        linhas: ['120 apt × 2,5 = 300 pessoas', '300 acessos em 300 s'],
        destaque: '1 acesso por segundo',
      },
      hud: { pico: 1 },
      scene: { update: [{ id: 'q', meta: 'pico 1 por s · 3 MB em 10 anos' }] },
      objetivo: 1,
    },
    {
      id: 'onde-roda',
      kind: 'decisao',
      short: 'Onde roda',
      title: 'Onde o mural vai rodar?',
      prompt: 'O mural precisa ficar ligado dia e noite em algum computador. Onde você o coloca?',
      body: [
        'Um site é um programa rodando num computador ligado à internet, esperando requisições. Esse computador é o **servidor**. Ele pode estar em qualquer lugar: na sua casa, numa empresa que aluga máquinas, num serviço que cuida de tudo por você.',
        'O que muda entre as opções não é a velocidade — 1 acesso por segundo qualquer um aguenta. Muda **quem cuida** quando algo dá errado: falta luz, o disco enche, sai uma atualização de segurança.',
      ],
      options: [
        {
          id: 'pc',
          label: 'Rodar no computador do síndico, que fica ligado na sala dele dia e noite',
          consequence:
            'Custa zero, mas o mural cai quando falta luz, quando a internet de casa oscila e quando o computador reinicia para atualizar. Na falta d’água — justamente quando mais precisam — pode estar fora.',
          hud: { tempo: 300, disp: 90, custo: 0 },
          scene: {
            remove: ['q'],
            add: [{ id: 'app', kind: 'servico', label: 'PC do síndico', col: 2, row: 1, state: 'sobrecarga', meta: 'cai quando falta luz' }],
            addLinks: [
              { id: 'sindico-app', from: 'sindico', to: 'app', label: 'publica' },
              { id: 'moradores-app', from: 'moradores', to: 'app', label: 'lê' },
            ],
            trace: [
              { link: 'moradores-app', kind: 'req' },
              { link: 'moradores-app', kind: 'falha', reverse: true, note: 'sem luz' },
            ],
          },
        },
        {
          id: 'gerenciada',
          label: 'Pagar um serviço que roda o código e cuida da máquina por você',
          consequence:
            'Cerca de R$ 25 por mês. Se a máquina trava, a empresa reinicia; atualização de segurança é com ela. O síndico não precisa saber o que é um servidor.',
          hud: { tempo: 150, disp: 99.9, custo: 25 },
        },
        {
          id: 'vm',
          label: 'Alugar uma máquina na nuvem e cuidar dela você mesmo',
          consequence:
            'Cerca de R$ 40 por mês e controle total. Mas atualizar o sistema, renovar o certificado de segurança do endereço (o que faz aparecer o cadeado no navegador) e reiniciar quando trava viram tarefa sua — para sempre, por um mural.',
          hud: { tempo: 150, disp: 99.5, custo: 40 },
          scene: {
            remove: ['q'],
            add: [{ id: 'app', kind: 'servico', label: 'Máquina alugada', col: 2, row: 1, meta: 'manutenção é sua' }],
            addLinks: [
              { id: 'sindico-app', from: 'sindico', to: 'app', label: 'publica' },
              { id: 'moradores-app', from: 'moradores', to: 'app', label: 'lê' },
            ],
            trace: [
              { link: 'moradores-app', kind: 'req' },
              { link: 'moradores-app', kind: 'res', reverse: true },
            ],
          },
        },
      ],
      recommended: 'gerenciada',
      explanation: [
        'Com 1 acesso por segundo, desempenho não decide nada. O que decide é **quem acorda quando quebra**. Para um mural sem equipe técnica, a resposta certa é "a empresa de hospedagem".',
        'A máquina alugada não é errada: é a escolha de quem precisa de algo que a hospedagem não oferece. Aqui não há nada assim — você pagaria mais para ter mais trabalho.',
      ],
      diff: [
        { op: '-', text: '"?"' },
        { op: '+', text: 'Mural (hospedagem gerenciada)' },
      ],
      hud: { tempo: 150, disp: 99.9, custo: 25 },
      scene: {
        remove: ['q'],
        add: [{ id: 'app', kind: 'servico', label: 'Mural', col: 2, row: 1, meta: 'hospedagem gerenciada' }],
        addLinks: [
          { id: 'sindico-app', from: 'sindico', to: 'app', label: 'publica' },
          { id: 'moradores-app', from: 'moradores', to: 'app', label: 'lê' },
        ],
        trace: [
          { link: 'moradores-app', kind: 'req' },
          { link: 'moradores-app', kind: 'res', reverse: true },
        ],
      },
      objetivo: 2,
    },
    {
      id: 'onde-guardar',
      kind: 'decisao',
      short: 'Dados',
      title: 'Onde os avisos ficam guardados?',
      prompt: 'O síndico publica um aviso e os moradores leem depois. Onde você guarda o aviso?',
      body: [
        'O programa do mural esquece tudo quando reinicia — e a hospedagem reinicia sempre que você publica uma versão nova. Os avisos precisam ficar num lugar que sobreviva a isso.',
        'São poucos dados (3 MB em 10 anos), mas há duas pessoas escrevendo — o síndico e o zelador — e os avisos não podem sumir.',
      ],
      options: [
        {
          id: 'arquivo',
          label: 'Gravar num arquivo de texto no próprio servidor do mural',
          consequence:
            'Simples, até a primeira atualização: a hospedagem recria o servidor do zero e o arquivo some com todos os avisos. E se síndico e zelador salvarem juntos, um apaga o do outro.',
          hud: { custo: 25 },
          scene: {
            update: [{ id: 'app', meta: 'avisos.txt · some ao atualizar', state: 'sobrecarga' }],
          },
        },
        {
          id: 'planilha',
          label: 'Gravar numa planilha on-line',
          consequence:
            'Funciona e o síndico até edita direto na planilha. Mas cada acesso ao mural vira uma consulta à planilha, que tem limite de consultas por minuto; na falta d’água, o mural para de abrir.',
          hud: { tempo: 900, disp: 99, custo: 25 },
          scene: {
            add: [{ id: 'planilha', kind: 'externo', label: 'Planilha on-line', col: 4, row: 1 }],
            addLinks: [{ id: 'app-planilha', from: 'app', to: 'planilha', label: 'lê a cada acesso' }],
            trace: [
              { link: 'moradores-app', kind: 'req' },
              { link: 'app-planilha', kind: 'req' },
              { link: 'app-planilha', kind: 'res', reverse: true },
              { link: 'moradores-app', kind: 'res', reverse: true },
            ],
          },
        },
        {
          id: 'banco',
          label: 'Gravar no banco relacional que a hospedagem oferece',
          consequence:
            'O plano gratuito ou de R$ 15 por mês já basta. Avisos sobrevivem a atualizações, duas gravações ao mesmo tempo não se atropelam, e a hospedagem faz cópia de segurança diária.',
          hud: { custo: 40 },
        },
      ],
      recommended: 'banco',
      explanation: [
        'Um banco relacional parece exagero para 3 MB, mas o tamanho não é o ponto: o ponto é **não perder** e **não atropelar**. Banco faz isso há 50 anos; arquivo e planilha fazem por acaso.',
        'Repare que a escolha "maior" é a mais simples de operar: a hospedagem cuida do banco como cuida do servidor.',
      ],
      diff: [{ op: '+', text: 'Banco relacional (da hospedagem)' }],
      hud: { custo: 40 },
      scene: {
        add: [{ id: 'db', kind: 'banco', label: 'Banco', col: 4, row: 1, meta: 'avisos' }],
        addLinks: [{ id: 'app-db', from: 'app', to: 'db', label: 'avisos' }],
        trace: [
          { link: 'sindico-app', kind: 'req' },
          { link: 'app-db', kind: 'req', note: 'grava' },
          { link: 'moradores-app', kind: 'req' },
          { link: 'app-db', kind: 'req' },
          { link: 'app-db', kind: 'res', reverse: true },
          { link: 'moradores-app', kind: 'res', reverse: true },
        ],
      },
      objetivo: 2,
    },
    {
      id: 'no-ar',
      kind: 'solucao',
      short: 'No ar',
      title: 'Colocando no ar',
      body: [
        'Você escreve o programa, liga ao banco e manda para a hospedagem. Esse envio de uma versão para onde os usuários acessam é o **deploy**. Na hospedagem gerenciada, é um botão (ou um comando): ela monta a máquina, instala, liga.',
        'A página de publicar pede senha: só o síndico e o zelador entram. Como fazer isso direito, e guardar a senha com segurança, é assunto do módulo 02.',
        'O síndico publica "Assembleia na quinta, 19h" e manda o endereço no grupo do prédio. O mural abre em ~150 ms no celular, bem abaixo da meta de 2 s. Duas peças, R$ 40 por mês.',
      ],
      conceitos: [
        {
          id: 'deploy',
          termo: 'Deploy',
          texto: 'Publicar uma nova versão do sistema no lugar onde os usuários acessam. "Fazer deploy" = mandar a versão nova para o ar.',
        },
      ],
      callout: {
        tone: 'ideia',
        text: 'Pôr no ar cedo, com o mínimo, revela problemas que nenhuma conversa revela.',
      },
      diff: [
        { op: '~', text: 'Mural publicado' },
        { op: '+', text: 'Senha para publicar' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: 'no ar · publicar pede senha' }],
        trace: [
          { link: 'moradores-app', kind: 'req' },
          { link: 'app-db', kind: 'req' },
          { link: 'app-db', kind: 'res', reverse: true },
          { link: 'moradores-app', kind: 'res', reverse: true },
        ],
      },
    },
    {
      id: 'falta-dagua',
      kind: 'problema',
      short: 'Falta d’água',
      title: 'Falta d’água: todo mundo abre ao mesmo tempo',
      body: [
        'Terça, 7h: a caixa d’água esvazia. O síndico publica o aviso e, em 5 minutos, quase o prédio inteiro abre o mural. Um morador manda no grupo: "vai aguentar?".',
        'Volte à conta do passo 3: **1 acesso por segundo**. Mas a máquina conta requisições, não acessos: cada abertura pede ~3 coisas (a página, o estilo, o ícone). São **3 requisições por segundo**. O menor plano da hospedagem atende ~50. O mural usa 6% do que aguenta; o tempo para abrir nem muda.',
        'A sensação de "todo mundo ao mesmo tempo" engana. É por isso que a conta vem antes do medo.',
      ],
      callout: {
        tone: 'cuidado',
        text: '"Muita gente" é uma impressão; "1 por segundo" é um número. Decida pelo número.',
      },
      diff: [{ op: '~', text: 'Pico de verdade: 3 req/s (6% do limite)' }],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: '6% do limite' }],
        trace: [
          { link: 'moradores-app', kind: 'req' },
          { link: 'moradores-app', kind: 'req' },
          { link: 'moradores-app', kind: 'req' },
          { link: 'app-db', kind: 'req' },
          { link: 'app-db', kind: 'res', reverse: true },
          { link: 'moradores-app', kind: 'res', reverse: true },
        ],
      },
    },
    {
      id: 'cache',
      kind: 'decisao',
      short: 'Cache?',
      title: 'Precisa de cache?',
      prompt: 'Um morador que trabalha com tecnologia sugere "pôr um cache por garantia". Veja no painel quanto o mural leva para abrir hoje. O que você faz?',
      body: [
        'Cada vez que um morador abre o mural, o programa pergunta ao banco quais são os avisos. Como os avisos mudam pouco, dá para guardar a resposta pronta e não perguntar de novo — isso é um **cache**.',
        'Cache é uma das peças mais úteis que existem. A pergunta é se ela resolve algum problema **deste** sistema.',
      ],
      conceitos: [
        {
          id: 'gatilho',
          termo: 'Gatilho',
          texto: 'O número que, se aparecer, faz você voltar a uma decisão adiada. Transforma "depois a gente vê" em "quando o tempo passar de 1 s, pomos cache".',
          formas: ['gatilhos'],
        },
        {
          id: 'estacionamento',
          termo: 'Estacionamento',
          texto: 'A lista de decisões adiadas, cada uma com o seu gatilho. Fica no canto do diagrama para ninguém esquecer.',
        },
      ],
      options: [
        {
          id: 'por-cache',
          label: 'Pôr o cache agora, por garantia, antes que alguém reclame',
          consequence:
            'O mural abre em 60 ms em vez de 150 — ninguém percebe a diferença. Em troca, mais uma peça para pagar (R$ 20) e um defeito novo: o síndico corrige um aviso e, por alguns minutos, os moradores ainda veem o antigo.',
          hud: { tempo: 60, custo: 60 },
          scene: {
            add: [{ id: 'cache', kind: 'cache', label: 'Cache', col: 3, row: 2 }],
            addLinks: [{ id: 'app-cache', from: 'app', to: 'cache', label: 'avisos prontos' }],
            trace: [
              { link: 'moradores-app', kind: 'req' },
              { link: 'app-cache', kind: 'hit', note: 'aviso antigo' },
              { link: 'moradores-app', kind: 'res', reverse: true },
            ],
          },
        },
        {
          id: 'nao',
          label: 'Não pôr agora; voltar aqui se abrir passar de 1 s no pico',
          consequence:
            'Nenhuma peça nova, nenhum defeito novo. A decisão não some: fica no estacionamento, no canto do diagrama, com o número que a traz de volta.',
          hud: {},
        },
        {
          id: 'maquina-maior',
          label: 'Contratar o plano maior da hospedagem, para sobrar ainda mais',
          consequence:
            'O custo vai para R$ 80 por mês e estoura a meta. O mural já usava 6% do plano menor; agora usa 1,5% de um plano mais caro.',
          hud: { custo: 80 },
          scene: { update: [{ id: 'app', meta: 'plano maior · 1,5% do limite' }] },
        },
      ],
      recommended: 'nao',
      explanation: [
        'O cache resolveria um problema que o número diz que **não existe**. Cada peça a mais custa dinheiro, pede cuidado e traz defeitos próprios — aqui, mostrar aviso velho.',
        'Não pôr não é esquecer: o **gatilho** diz exatamente quando a resposta muda. Se o prédio virar um bairro inteiro, você volta aqui com um número na mão.',
      ],
      diff: [{ op: '+', text: 'Estacionamento: cache, se abrir passar de 1 s no pico' }],
      hud: {},
      scene: {
        add: [
          {
            id: 'park',
            kind: 'nota',
            label: 'Estacionamento',
            col: 0,
            row: 1,
            state: 'adiado',
            parts: ['cache · se abrir passar de 1 s no pico'],
          },
        ],
      },
      objetivo: 3,
    },
    {
      id: 'ganhos-e-custos',
      kind: 'tradeoff',
      short: 'Balanço',
      title: 'O que você ganhou e do que abriu mão',
      body: [
        'Toda escolha deste caso trocou uma coisa por outra — isso é um **trade-off**. A hospedagem gerenciada trocou controle por sossego: se ela subir o preço ou sair do ar, você depende dela. O banco trocou simplicidade aparente (um arquivo) por garantia de não perder aviso.',
        'E a meta de 99% trocou "nunca cair" por "custar R$ 40": se o mural cair uma noite, o papel do elevador continua lá. Escrever essa troca é o que permite revê-la quando o contexto mudar.',
      ],
      diff: [{ op: '~', text: 'Trocas anotadas' }],
      hud: {},
      scene: {
        update: [{ id: 'park', parts: ['cache · se abrir passar de 1 s no pico', 'outra hospedagem · se o preço passar de R$ 50'] }],
      },
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: "O mural do clube",
      prompt: "Um clube com 2 mil sócios quer o mesmo mural. Em dia de jogo, todos abrem nos mesmos 2 minutos. As decisões do condomínio continuam valendo?",
      body: [
        "Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.",
      ],
      options: [
        {
          id: 'igual',
          label: "Sim: um mural é simples, e o resto foi decidido",
          consequence:
            "2 mil sócios em 2 minutos são ~17 acessos por segundo, ~50 requisições: o plano menor no limite. O jogo chega e o mural trava.",
          hud: {},
        },
        {
          id: 'conta',
          label: "Refazer a conta antes: dá ~50 por segundo",
          consequence:
            "2 mil em 120 s, 3 requisições cada: ~50 por segundo, 100% do plano menor. Agora o gatilho dispara: plano maior ou cache, com o número na mão.",
          hud: {},
        },
        {
          id: 'banco',
          label: "Pôr um segundo banco, para dividir o peso dos avisos",
          consequence:
            "O banco não é o problema: os avisos são poucos e iguais para todos. A conta diz onde está o peso.",
          hud: {},
        },
      ],
      recommended: 'conta',
      explanation: [
        "As decisões do mural valiam para 1 acesso por segundo. Mudou o número, refaça a conta: as mesmas perguntas, outra resposta.",
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'O mural pronto',
      body: [
        'Duas peças — o programa e o banco, ambos cuidados pela hospedagem — atendem 300 moradores por R$ 40 por mês, abrindo em 150 ms. Tudo saiu de três números: **1 acesso por segundo** no pico, **3 MB** em 10 anos, **99%** no ar é suficiente.',
        'O que fica para o próximo caso: quando o volume é 1.000 vezes maior, as mesmas perguntas têm respostas diferentes. É o que o **encurtador de URL** mostra.',
      ],
      callout: {
        tone: 'ideia',
        text: 'Comece pela conta, escolha o mínimo que cumpre as metas e anote o número que faria você mudar de ideia.',
      },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
