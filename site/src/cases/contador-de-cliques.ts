import type { Case } from './types';
import { metricasDados as md } from './licoes-dados-para-decidir';

// Caso que fecha o módulo 22. Roteiro em docs/planejamento/modulos/22-dados-para-decidir.md; fontes:
// entrevistas/system-design/26-agregador-de-cliques-em-anuncios.md (duas pistas, janela de 1 min pelo tempo do
// evento, atraso permitido de 10 min, total da janela, chave quente com sufixo, lote diário como verdade da cobrança,
// reconciliação) e 16-metricas-e-monitoramento.md (só a ideia de guardar somas por minuto e vigiar o próprio pipeline).
// Contas:
// - 500 milhões de cliques por dia ÷ 86.400 s ≈ 5.800 por s; pico 5× ≈ 29.000 por s. Clique ≈ 200 B: 100 GB por dia.
// - Somas: grão anúncio × minuto × país × aparelho. ≈ 10 cliques por anúncio e minuto (500 milhões ÷ 1 milhão ÷ 50),
//   ≈ 4 combinações de país e aparelho: 1 milhão × 50 × 4 × 100 B = 20 GB por dia; × 365 ≈ 7,3 TB por ano.
// - Painel: 50 mil anunciantes × 1% = 500 abertos, a cada 10 s: 50 consultas por s.
// - Log: 64 partições; um leitor aguenta ≈ 5.000 cliques por s (premissa). Pico normal 29.000 ÷ 64 ≈ 453 (9%).
//   Viral com 30%: 8.700 numa partição + (29.000 − 8.700) ÷ 64 ≈ 317 = 9.017 (180%). Com 256 partições:
//   8.700 + 20.300 ÷ 256 ≈ 79 = 8.779 (176%). Dividido em 8: 8.700 ÷ 8 ≈ 1.088 + 317 = 1.405 (28%).
// - Ids vistos em 24 h: 500 milhões × 16 B = 8 GB.
// - Atrasos medidos: 99% em 1 min, 99,9% em 10 min; o 0,1% depois disso: 500 mil por dia.
// - Robôs e repetidos: ≈ 3%, 15 milhões por dia. Só pelo número do minuto: ≈ 0,5% errado, 2,5 milhões por dia.
// - Pista rápida × lote: ≈ 0,5% de diferença num dia normal; investiga acima de 1%. Campanha 12: 10.000 × 10.050.
// - Regra nova: 0,4% = 2 milhões por dia × 30 dias = 60 milhões cobrados a mais.
// Estados: 0 = ok, 1 = em risco, 2 = violado. Números ilustrativos, contas fechadas.

export const contadorDeCliques = {
  id: 'contador-de-cliques-em-anuncios',
  locale: 'pt-br',
  title: 'Contador de cliques em anúncios',
  summary: 'Contar milhões de cliques por minuto e cobrar o anunciante certo.',
  minutes: 30,
  formato: 'caso',
  modulo: '22-dados-para-decidir',
  objetivos: [
    'Registrar cada clique no servidor, uma vez, antes de redirecionar',
    'Mostrar os cliques por minuto em segundos, aguentando o anúncio viral e o clique atrasado',
    'Cobrar o número exato no dia seguinte, refeito do bruto, e corrigir o passado com aviso',
    'Pausar o anúncio no orçamento e testar uma mudança na página sem se enganar',
  ],
  premises: [
    { id: 'P1', text: 'Plataforma de anúncios: cada clique é cobrado do anunciante. 500 milhões de cliques por dia ÷ 86.400 s ≈ 5.800 por segundo; pico 5× ≈ 29.000 por segundo.' },
    { id: 'P2', text: 'Clique ≈ 200 B: 100 GB por dia de bruto. 1 milhão de anúncios com clique por dia, ≈ 50 minutos com clique cada e ≈ 4 combinações de país e aparelho por minuto: 20 GB por dia de somas.' },
    { id: 'P3', text: '50 mil anunciantes; ≈ 1% com o painel aberto, atualizando a cada 10 s: 50 consultas por segundo. Um anúncio viral pode ter de 10% a 30% dos cliques.' },
    { id: 'P4', text: 'O log de cliques tem 64 partições; um leitor dá conta de ≈ 5.000 cliques por segundo (premissa ilustrativa).' },
  ],
  metrics: [
    { id: 'cliques-perdidos', curto: 'Perdidos', label: 'Cliques perdidos por dia (nem a cobrança vê)', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'voltar' },
    { id: 'cobrados-errado', curto: 'Cobrados', label: 'Cliques cobrados errado por dia (a mais ou a menos)', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'moedas' },
    { id: 'atraso-painel', curto: 'Atraso', label: 'Atraso do painel do anunciante', unit: 's', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
    { id: 'particao-cheia', curto: 'Partição', label: 'Uso da partição mais cheia no pico', unit: '%', origem: 'calculado', better: 'down', format: 'int', icon: 'pecas' },
    { id: 'fora-do-painel', curto: 'Fora', label: 'Cliques fora do painel sem aviso, por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'alvo' },
    { id: 'repetidos-painel', curto: 'Repetidos', label: 'Cliques repetidos contados no painel por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'atividade' },
    { id: 'prova-do-clique', curto: 'Prova', label: 'Dá para mostrar ao anunciante cada clique cobrado ou recusado', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'livro' },
    { id: 'consulta-painel', curto: 'Consulta', label: 'Tempo de uma consulta do painel', unit: 's', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'cronometro' },
    { id: 'credito-devido', curto: 'Crédito', label: 'Cliques cobrados a mais sem crédito (últimos 30 dias)', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'moedas' },
    { id: 'alem-do-orcamento', curto: 'Além', label: 'Cliques além do orçamento, que a plataforma entrega e não cobra', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
    md.decisaoErrada,
  ],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Cada clique é dinheiro',
      body: [
        'O pedido: "Somos uma plataforma de anúncios. Cada clique é cobrado do anunciante: perder clique é perder receita, contar duas vezes é cobrar a mais. O anunciante quer ver os cliques por minuto quase ao vivo, e o serviço de orçamento precisa pausar o anúncio que gastou o combinado."',
        'A conta: **500 milhões de cliques por dia** ÷ 86.400 s ≈ 5.800 por segundo, e o pico de 5× dá **≈ 29.000 por segundo**. Cada clique tem ≈ 200 B: 100 GB por dia. Hoje, o servidor que redireciona soma +1 numa linha por anúncio no banco, e o painel lê dali.',
      ],
      callout: { tone: 'ideia', text: 'Cada lição do módulo vira um passo deste caso, agora com cliques no lugar das viagens.' },
      diff: [{ op: '+', text: '500 milhões de cliques por dia; +1 por anúncio no banco' }],
      hud: {
        'cliques-perdidos': null,
        'cobrados-errado': null,
        'atraso-painel': null,
        'particao-cheia': null,
        'fora-do-painel': null,
        'repetidos-painel': null,
        'prova-do-clique': null,
        'consulta-painel': null,
        'credito-devido': null,
        'alem-do-orcamento': null,
        'decisao-errada': null,
      },
      hudTargets: {
        'cliques-perdidos': 0,
        'cobrados-errado': 0,
        'atraso-painel': 60,
        'particao-cheia': 60,
        'fora-do-painel': 0,
        'repetidos-painel': 0,
        'prova-do-clique': 0,
        'consulta-painel': 1,
        'credito-devido': 0,
        'alem-do-orcamento': 1,
        'decisao-errada': 0,
      },
      scene: {
        add: [
          { id: 'quem', kind: 'pessoas', label: 'Quem clica', col: 0, row: 0, meta: '29.000 por s no pico' },
          { id: 'red', kind: 'servico', label: 'Redirecionador', col: 1, row: 0, meta: 'soma +1' },
          { id: 'site', kind: 'externo', label: 'Site do anunciante', col: 0, row: 1 },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 2, row: 1, parts: ['anúncio 77: +1'], state: 'sobrecarga' },
          { id: 'anunciantes', kind: 'empresa', label: 'Anunciantes', col: 4, row: 2, meta: '50 mil' },
        ],
        addLinks: [
          { id: 'quem-red', from: 'quem', to: 'red', label: 'clique' },
          { id: 'red-site', from: 'red', to: 'site', label: '302' },
          { id: 'red-banco', from: 'red', to: 'banco', label: '+1' },
          { id: 'banco-anunciantes', from: 'banco', to: 'anunciantes', label: 'painel' },
        ],
        trace: [
          { link: 'quem-red', kind: 'req', note: 'clique no anúncio 77' },
          { link: 'red-banco', kind: 'fila', note: '+1 espera a vez' },
          { link: 'red-site', kind: 'res' },
        ],
      },
      aprofundar: ['engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Uma ideia de antes',
      prompt: 'Cada clique faz +1 na linha do anúncio. No pico, um anúncio recebe milhares de cliques por segundo. O que acontece com essas somas?',
      body: ['Uma pergunta do módulo 03, antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'junta',
          label: 'O banco junta as somas sozinho e grava uma vez por segundo',
          consequence: 'O banco não junta escritas por conta própria: cada +1 é uma escrita na mesma linha.',
          hud: {},
        },
        {
          id: 'fila',
          label: 'Cada soma espera a anterior soltar a linha, e elas viram fila',
          consequence: 'Isso: o bloqueio de linha põe as escritas na mesma linha em fila, e o redirecionador espera junto.',
          hud: {},
        },
        {
          id: 'perde',
          label: 'Duas somas leem o mesmo valor ao mesmo tempo, e uma delas se perde',
          consequence: 'O +1 feito pelo banco numa instrução só não perde nada: ele trava a linha. O problema é a espera.',
          hud: {},
        },
      ],
      recommended: 'fila',
      explanation: [
        'Bloqueio de linha: escritas na mesma linha esperam a vez. E dividir a linha em várias não resolveria o pedido: o painel quer cliques por minuto, país e aparelho, e um contador não guarda nada disso.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'clique',
      kind: 'decisao',
      short: 'Clique',
      title: 'Onde o clique vira registro?',
      prompt: 'Como registrar cada clique, de um jeito que dê para cobrar?',
      body: [
        'O link do anúncio leva um token assinado (módulo 02) com a impressão, o anúncio e a validade. O painel mostra os cliques perdidos por dia e se dá para mostrar ao anunciante cada clique cobrado ou recusado.',
      ],
      options: [
        {
          id: 'script',
          label: 'Um script no navegador avisa o clique, e o link vai direto ao site',
          consequence: 'Bloqueadores e rede ruim derrubam o aviso: ≈ 8% dos cliques, 40 milhões por dia, nunca chegam. E qualquer um forja o aviso sem clicar.',
          hud: { 'cliques-perdidos': 40000000, 'prova-do-clique': 2 },
          scene: { update: [{ id: 'red', meta: 'só redireciona' }] },
        },
        {
          id: 'depois',
          label: 'O servidor redireciona primeiro e grava o clique em segundo plano',
          consequence: 'A pessoa chega ao site uns milissegundos antes, mas o clique ainda está na memória do servidor: quando uma instância cai, ≈ 50 mil por dia somem, e ninguém sabe quais.',
          hud: { 'cliques-perdidos': 50000, 'prova-do-clique': 1 },
        },
        {
          id: 'maior',
          label: 'Seguir somando +1 no banco, numa máquina maior',
          consequence: 'A máquina maior adia a fila, mas a soma não guarda cada clique: não há como mostrar ao anunciante o que foi cobrado, nem refazer a conta.',
          hud: { 'cliques-perdidos': 0, 'prova-do-clique': 2 },
          scene: { update: [{ id: 'banco', meta: 'máquina 4× maior' }] },
        },
        {
          id: 'grava',
          label: 'O servidor confere, grava o clique com id e só então redireciona',
          consequence: 'O servidor confere a assinatura e a validade, grava o clique no log com um id tirado da impressão e responde 302. Clicar duas vezes na mesma impressão gera o mesmo id.',
          hud: { 'cliques-perdidos': 0, 'prova-do-clique': 0 },
        },
      ],
      recommended: 'grava',
      explanation: [
        'O clique é um evento de produto que vale dinheiro, então é emitido no servidor, como o "viagem_paga" da lição 2. O servidor que redireciona (o 302 do encurtador) confere o token assinado e grava antes de responder. O custo: cada redirecionamento espera alguns ms pela gravação no log.',
        'O id sai da impressão: o mesmo clique, repetido, tem o mesmo id, e quem conta depois reconhece a repetição. Cada clique vai para o log de eventos e, dele, para o bruto guardado, de onde sai tudo o que vem a seguir.',
      ],
      diff: [
        { op: '+', text: 'Redirecionador confere o token, grava e responde 302' },
        { op: '+', text: 'Log de cliques; bruto: 100 GB por dia' },
        { op: '-', text: '+1 no banco' },
      ],
      hud: { 'cliques-perdidos': 0, 'prova-do-clique': 0 },
      scene: {
        remove: ['banco'],
        removeLinks: ['red-banco', 'banco-anunciantes'],
        add: [
          { id: 'log', kind: 'fila', label: 'Log de cliques', col: 2, row: 0, meta: '64 partições' },
          { id: 'bruto', kind: 'armazem', label: 'Bruto por dia', col: 2, row: 1, meta: '100 GB por dia' },
        ],
        update: [{ id: 'red', meta: 'confere e grava' }],
        addLinks: [
          { id: 'red-log', from: 'red', to: 'log', label: 'clique + id' },
          { id: 'log-bruto', from: 'log', to: 'bruto', label: 'guarda' },
        ],
        trace: [
          { link: 'quem-red', kind: 'req', note: 'token: impressão 9f2' },
          { link: 'red-log', kind: 'req', note: 'id 9f2' },
          { link: 'red-site', kind: 'res', note: '302' },
          { link: 'log-bruto', kind: 'req' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/17-eventos-de-analytics-de-produto', 'engenharia-de-dados-e-analitica/02-ingestao-de-dados'],
      objetivo: 0,
    },
    {
      id: 'pistas',
      kind: 'decisao',
      short: 'Pistas',
      title: 'Um número rápido e um número certo',
      prompt: 'O anunciante quer os cliques por minuto em segundos, e a cobrança precisa ser exata. Como contar?',
      body: [
        'O painel mostra o atraso do painel do anunciante, os cliques cobrados errado por dia e o uso da partição mais cheia do log no pico.',
      ],
      conceitos: [
        {
          id: 'pista-rapida-e-pista-de-cobranca',
          termo: 'Pista rápida e pista de cobrança',
          texto: 'Dois caminhos sobre os mesmos cliques: o rápido conta por minuto, em segundos e ≈ 99,5% certo, para o painel; o de cobrança refaz o dia do bruto, exato, no dia seguinte. A tela diz qual número é qual.',
          formas: ['pista rápida', 'pista de cobrança'],
        },
      ],
      options: [
        {
          id: 'lote',
          label: 'Um lote por noite conta tudo, para o painel e para a cobrança',
          consequence: 'A cobrança sai exata, mas o anunciante vê o dia de ontem, e o orçamento só descobre o gasto no dia seguinte.',
          hud: { 'atraso-painel': 86400, 'cobrados-errado': 0, 'particao-cheia': 9 },
        },
        {
          id: 'so-fluxo',
          label: 'Um leitor do log conta por minuto, e o mesmo número vai à cobrança',
          consequence: 'O painel fica em dia, mas o leitor acerta ≈ 99,5%: atrasados, quedas e robôs que só o dia inteiro revela. ≈ 2,5 milhões de cliques por dia cobrados errado.',
          hud: { 'atraso-painel': 30, 'cobrados-errado': 2500000, 'particao-cheia': 9 },
        },
        {
          id: 'bruto',
          label: 'Somar o bruto a cada vez que um anunciante abre o painel',
          consequence: 'São 50 consultas por segundo, cada uma varrendo os cliques do dia por ≈ 40 s: elas se empilham, e o painel atrasa ≈ 10 min.',
          hud: { 'atraso-painel': 600, 'cobrados-errado': 0, 'particao-cheia': 9 },
          scene: { update: [{ id: 'bruto', state: 'sobrecarga', meta: '50 varreduras por s' }] },
        },
        {
          id: 'duas',
          label: 'Um leitor conta por minuto, e um lote diário refaz para cobrar',
          consequence: 'O painel vê o minuto em ≈ 30 s, marcado "provisório"; a fatura sai do lote, que relê o dia inteiro depois que os atrasados chegam.',
          hud: { 'atraso-painel': 30, 'cobrados-errado': 0, 'particao-cheia': 9 },
        },
      ],
      recommended: 'duas',
      explanation: [
        'São a **pista rápida e a pista de cobrança**. A rápida é o processamento em fluxo da lição 5: chave de partição no anúncio, somas por anúncio em janelas de contagem de 1 min pelo tempo do evento, e somas e posição no ponto de controle. A janela é de 1 min, não de 5, porque o anunciante pergunta por minuto.',
        'A de cobrança é o lote da lição 3, que relê o bruto do dia. O custo é ter a regra de contar em dois lugares, e por isso as duas são comparadas todo dia, mais adiante.',
      ],
      diff: [
        { op: '+', text: 'Pista rápida: minuto por anúncio, ≈ 30 s' },
        { op: '+', text: 'Lote diário: cobrança por campanha e dia' },
      ],
      hud: { 'atraso-painel': 30, 'cobrados-errado': 0, 'particao-cheia': 9 },
      scene: {
        add: [
          { id: 'rapida', kind: 'servico', label: 'Pista rápida', col: 3, row: 0, meta: '1 min · pelo tempo do clique' },
          { id: 'analise', kind: 'armazem', label: 'Banco de análise', col: 4, row: 1, meta: 'provisório' },
          { id: 'lote', kind: 'servico', label: 'Lote diário', col: 2, row: 2, meta: 'refaz o dia' },
          { id: 'cobranca', kind: 'banco', label: 'Cobrança', col: 3, row: 2, meta: 'por campanha e dia' },
        ],
        addLinks: [
          { id: 'log-rapida', from: 'log', to: 'rapida' },
          { id: 'rapida-analise', from: 'rapida', to: 'analise', label: 'minuto, país, aparelho' },
          { id: 'analise-anunciantes', from: 'analise', to: 'anunciantes', label: 'painel' },
          { id: 'bruto-lote', from: 'bruto', to: 'lote', label: 'o dia' },
          { id: 'lote-cobranca', from: 'lote', to: 'cobranca' },
          { id: 'cobranca-anunciantes', from: 'cobranca', to: 'anunciantes', label: 'fatura' },
        ],
        trace: [
          { link: 'log-rapida', kind: 'req', note: 'anúncio 77, 14h31' },
          { link: 'rapida-analise', kind: 'req', note: '14h31: 812' },
          { link: 'analise-anunciantes', kind: 'res', note: 'provisório' },
          { link: 'bruto-lote', kind: 'req', note: 'ontem inteiro' },
          { link: 'cobranca-anunciantes', kind: 'res', note: 'cobrado' },
        ],
      },
      pratica: {
        text: 'Peças comuns de cada pista:',
        techs: ['Apache Kafka', 'Apache Flink', 'Apache Spark', 'ClickHouse', 'Apache Pinot'],
      },
      aprofundar: ['engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream', 'engenharia-de-dados-e-analitica/10-fundamentos-de-processamento-de-streams'],
      objetivo: 1,
    },
    {
      id: 'viral',
      kind: 'decisao',
      short: 'Viral',
      title: 'Um anúncio com 30% dos cliques',
      prompt: 'Um anúncio viral recebe 30% dos cliques, e a partição dele não dá conta. O que fazer?',
      body: [
        'No pico, 30% de 29.000 são 8.700 cliques por segundo na partição desse anúncio, mais ≈ 317 dos outros: 9.017 por segundo, e um leitor aguenta ≈ 5.000. O painel mostra o uso da partição mais cheia, o atraso do painel e os cliques repetidos contados no painel.',
      ],
      conceitos: [
        {
          id: 'chave-quente-dividida',
          termo: 'Chave quente dividida com sufixo',
          texto: 'Só a chave quente ganha um sufixo de 0 a N−1, escolhido pelo id do clique: o mesmo clique cai sempre na mesma parte, cada parte soma a sua, e quem lê soma as partes.',
          formas: ['chave quente dividida'],
        },
      ],
      options: [
        {
          id: 'mais-particoes',
          label: 'Passar o log de 64 para 256 partições',
          consequence: 'O anúncio continua numa partição só: 8.700 + 79 = 8.779 por segundo, 176% do que o leitor aguenta. O atraso do painel cresce a cada minuto do pico.',
          hud: { 'particao-cheia': 176, 'atraso-painel': 900, 'repetidos-painel': 0 },
          scene: { update: [{ id: 'log', meta: '256 partições', state: 'sobrecarga' }] },
        },
        {
          id: 'acaso',
          label: 'Mandar cada clique a uma partição sorteada, sem olhar o anúncio',
          consequence: 'A carga se espalha (≈ 453 por segundo em cada uma, 9%), mas o clique repetido cai noutra partição, e o leitor dela não sabe que já o viu: ≈ 1,5 milhão de repetidos por dia somados no painel.',
          hud: { 'particao-cheia': 9, 'atraso-painel': 30, 'repetidos-painel': 1500000 },
        },
        {
          id: 'dividir',
          label: 'Só no anúncio quente, dividir em 8 partes pelo id do clique',
          consequence: '8.700 ÷ 8 ≈ 1.088 por parte, em 8 partições diferentes, mais os 317: ≈ 1.405 por segundo, 28%. O mesmo clique cai sempre na mesma parte, e o painel soma as 8.',
          hud: { 'particao-cheia': 28, 'atraso-painel': 30, 'repetidos-painel': 0 },
        },
      ],
      recommended: 'dividir',
      explanation: [
        'É a chave quente do módulo 12, agora numa escrita: **chave quente dividida com sufixo**. Lá, as cópias serviam a leitura (lê uma, grava todas); aqui é o contrário: cada clique grava numa parte só, e a leitura soma as 8.',
        'O sufixo sai do id do clique, então o mesmo clique cai sempre na mesma parte, e a repetição continua visível. As 8 partes vão para 8 partições diferentes. Dividir todos os anúncios também resolveria, mas cada um teria 8 somas abertas e cada leitura do painel somaria 8 partes: por isso só o anúncio acima de um limite de cliques por segundo é dividido.',
      ],
      diff: [
        { op: '+', text: 'Anúncio 77: chave 77#0 a 77#7, pelo id do clique' },
        { op: '~', text: 'Painel soma as 8 partes' },
      ],
      hud: { 'particao-cheia': 28, 'atraso-painel': 30, 'repetidos-painel': 0 },
      scene: {
        update: [
          { id: 'log', meta: '77#0 … 77#7' },
          { id: 'rapida', meta: 'soma as 8 partes' },
        ],
        trace: [
          { link: 'red-log', kind: 'req', note: 'clique → 77#3' },
          { link: 'log-rapida', kind: 'req', note: '8 partições' },
          { link: 'rapida-analise', kind: 'req', note: '77 = soma das 8' },
        ],
      },
      aprofundar: ['mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores'],
      objetivo: 1,
    },
    {
      id: 'aviao',
      kind: 'decisao',
      short: 'Avião',
      title: 'O clique que chega do avião',
      prompt: 'Uma pessoa clicou no avião, sem rede, e o clique chega 3 h depois. Até quando cada minuto espera?',
      body: [
        'Medido: 99% dos cliques chegam em 1 min e 99,9% em 10 min. O painel mostra os cliques fora do painel sem aviso, o atraso do painel e os repetidos contados no painel.',
      ],
      options: [
        {
          id: 'fecha',
          label: 'Fechar cada minuto assim que chega um clique do minuto seguinte',
          consequence: 'O 1% que chega depois some do painel: 5 milhões por dia, sem aviso. A cobrança, que vem do lote, não perde; o painel fica abaixo dela, e ninguém sabe quanto.',
          hud: { 'fora-do-painel': 5000000, 'atraso-painel': 30, 'repetidos-painel': 0 },
        },
        {
          id: 'tres-horas',
          label: 'Esperar 3 h antes de fechar cada minuto, para caber o clique do avião',
          consequence: 'Nada fica de fora, mas o painel anda 3 h atrás, e o orçamento só vê o gasto 3 h depois.',
          hud: { 'fora-do-painel': 0, 'atraso-painel': 10800, 'repetidos-painel': 0 },
          scene: { update: [{ id: 'rapida', meta: 'espera 3 h', state: 'sobrecarga' }] },
        },
        {
          id: 'mais-um',
          label: 'Somar +1 no banco do painel a cada clique, chegue quando chegar',
          consequence: 'A cada queda do leitor, os cliques relidos do ponto de controle somam de novo: ≈ 0,5% em dobro no painel, 2,5 milhões por dia.',
          hud: { 'fora-do-painel': 0, 'atraso-painel': 30, 'repetidos-painel': 2500000 },
        },
        {
          id: 'corrige',
          label: 'Fechar 2 min depois, corrigir por 10 min, e mandar o resto ao lote',
          consequence: 'O minuto das 14h31 fecha às 14h34 e aceita correção até 14h42 (fim do minuto + 10 min). O clique do avião vai para um lugar contado, e o lote o põe no dia certo.',
          hud: { 'fora-do-painel': 0, 'atraso-painel': 30, 'repetidos-painel': 0 },
        },
      ],
      recommended: 'corrige',
      explanation: [
        'É a lição 6 com outros números. A marca d\'água de tempo fica 2 min atrás do clique mais novo, e o atraso permitido é de **10 min**, porque aqui 10 min cobrem 99,9% (na Bici, eram precisos 30 min para cobrir 99,5%). O atraso permitido sai sempre da distribuição medida.',
        'O leitor grava o total do minuto, nunca +1. O 0,1% que chega depois, ≈ 500 mil cliques por dia, vai para a saída lateral, contado, e o lote o põe no dia certo. O número do painel é resultado provisório; o do lote é o cobrado.',
      ],
      diff: [
        { op: '+', text: "Marca d'água 2 min; correção por 10 min" },
        { op: '+', text: 'Saída lateral: ≈ 500 mil por dia, ao lote' },
      ],
      hud: { 'fora-do-painel': 0, 'atraso-painel': 30, 'repetidos-painel': 0 },
      scene: {
        add: [{ id: 'lateral', kind: 'fila', label: 'Saída lateral', col: 3, row: 1, meta: '500 mil por dia' }],
        update: [{ id: 'rapida', meta: 'fecha +2 min · corrige 10 min' }],
        addLinks: [
          { id: 'rapida-lateral', from: 'rapida', to: 'lateral', label: 'passou de 10 min' },
          { id: 'lateral-lote', from: 'lateral', to: 'lote' },
        ],
        trace: [
          { link: 'log-rapida', kind: 'req', note: 'clique das 11h02, chega 14h02' },
          { link: 'rapida-lateral', kind: 'fila' },
          { link: 'lateral-lote', kind: 'req', note: 'refazer o dia' },
        ],
      },
      aprofundar: ['engenharia-de-dados-e-analitica/11-janelas-watermarks-e-dados-atrasados'],
      objetivo: 1,
    },
    {
      id: 'repetidos',
      kind: 'solucao',
      short: 'Repetidos',
      title: 'O mesmo clique, duas vezes',
      body: [
        'Robôs e dedos nervosos repetem cliques, e o log entrega pelo menos uma vez. O redirecionador guarda os ids vistos nas últimas 24 h: 500 milhões × 16 B ≈ **8 GB**. O repetido ainda redireciona e vai ao log, marcado "repetido": a pista rápida não o soma, e quem decide é o lote. Se o cache cai, só falta a marca.',
        'O anunciante também quer saber quantas pessoas diferentes clicaram. Guardar cada pessoa sairia caro; o painel usa uma contagem aproximada por anúncio e dia, com erro de ≈ 1%, em poucos KB. A cobrança é por clique.',
      ],
      callout: { tone: 'cuidado', text: 'O cache de ids só marca, nunca apaga. Quem decide é a deduplicação no lote, que vê o dia inteiro.' },
      diff: [
        { op: '+', text: 'Ids vistos em 24 h: 8 GB' },
        { op: '~', text: 'Deduplicação: marca no redirecionador, decisão no lote' },
      ],
      hud: {},
      scene: {
        add: [{ id: 'ids', kind: 'cache', label: 'Ids vistos', col: 1, row: 1, meta: '24 h · 8 GB' }],
        addLinks: [{ id: 'red-ids', from: 'red', to: 'ids', label: 'já vi?' }],
        trace: [
          { link: 'quem-red', kind: 'req', note: 'clique 9f2 de novo' },
          { link: 'red-ids', kind: 'hit', note: 'já visto' },
          { link: 'red-log', kind: 'req', note: 'id 9f2, repetido' },
          { link: 'red-site', kind: 'res', note: '302' },
        ],
      },
      aprofundar: ['mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao'],
      objetivo: 2,
    },
    {
      id: 'cobranca',
      kind: 'decisao',
      short: 'Cobrança',
      title: 'O número que vira fatura',
      prompt: 'O lote do dia relê o bruto e acha robôs e cliques repetidos. O que fazer com eles?',
      body: [
        'Robôs e repetidos são ≈ 3% dos cliques: 15 milhões por dia. O painel mostra os cliques cobrados errado e se dá para mostrar ao anunciante cada clique cobrado ou recusado.',
      ],
      conceitos: [
        {
          id: 'clique-invalido',
          termo: 'Clique inválido marcado, nunca apagado',
          texto: 'O clique de robô ou repetido fica no bruto e nas somas com a marca "inválido" e o motivo. Não é cobrado, mas existe: para a disputa e para refazer a conta com uma regra nova.',
          formas: ['clique inválido', 'cliques inválidos'],
        },
      ],
      options: [
        {
          id: 'apagar',
          label: 'Apagar do bruto os cliques que o filtro de robôs marcar',
          consequence: 'A fatura sai certa hoje, mas quando o anunciante contesta não há o que mostrar, e uma regra de robô melhor nunca poderá ser aplicada ao passado.',
          hud: { 'cobrados-errado': 0, 'prova-do-clique': 2 },
          scene: { update: [{ id: 'bruto', meta: 'sem os robôs' }] },
        },
        {
          id: 'devolver',
          label: 'Cobrar cada clique e devolver o valor a quem reclamar',
          consequence: 'São 15 milhões de cliques por dia cobrados a mais. Quem não reclama paga pelo robô, e quem reclama espera semanas.',
          hud: { 'cobrados-errado': 15000000, 'prova-do-clique': 1 },
        },
        {
          id: 'minuto',
          label: 'Filtrar os robôs no leitor do minuto e cobrar pelo que ele contou',
          consequence: 'O leitor vê um minuto de cada vez: o robô que clica devagar, ao longo do dia, passa. ≈ 2,5 milhões de cliques por dia cobrados errado.',
          hud: { 'cobrados-errado': 2500000, 'prova-do-clique': 1 },
        },
        {
          id: 'marcar',
          label: 'Marcar robôs e repetidos no lote, sem apagar, e cobrar o resto',
          consequence: 'Os 15 milhões ficam no bruto, marcados e com motivo; a fatura soma só os válidos. Quando o anunciante pergunta, a resposta é clique a clique.',
          hud: { 'cobrados-errado': 0, 'prova-do-clique': 0 },
        },
      ],
      recommended: 'marcar',
      explanation: [
        'O lote diário é o da lição 3: recebe o dia, relê o bruto no armazenamento de objetos, deduplica o dia inteiro, aplica a regra e troca a partição do dia na cobrança, por campanha, depois de conferir. A fatura de um dia fecha 2 dias depois: até lá, o lote de cada noite refaz o dia com os atrasados da saída lateral, e o raro clique que chega depois entra na fatura seguinte, como ajuste.',
        'O **clique inválido marcado, nunca apagado** permite as duas coisas que vêm depois: mostrar ao anunciante por que um clique não foi cobrado e refazer o passado com uma regra nova.',
      ],
      diff: [
        { op: '+', text: 'Lote: deduplica o dia, marca inválidos com motivo' },
        { op: '~', text: 'Fatura: só os válidos' },
      ],
      hud: { 'cobrados-errado': 0, 'prova-do-clique': 0 },
      scene: {
        update: [
          { id: 'lote', parts: ['deduplica o dia', 'marca inválidos'] },
          { id: 'cobranca', meta: 'válidos por campanha e dia' },
        ],
        trace: [
          { link: 'bruto-lote', kind: 'req', note: 'ontem, como veio' },
          { link: 'lote-cobranca', kind: 'req', note: '15 mi inválidos, marcados' },
          { link: 'cobranca-anunciantes', kind: 'res', note: 'só os válidos' },
        ],
      },
      aprofundar: ['engenharia-de-dados-e-analitica/05-pipelines-em-lote', 'seguranca-por-design/18-abuso-e-fraude'],
      objetivo: 2,
    },
    {
      id: 'painel',
      kind: 'decisao',
      short: 'Painel',
      title: 'O painel do anunciante',
      prompt: 'Como guardar as somas para o painel responder "cliques por minuto, por campanha, país e aparelho"?',
      body: [
        '50 mil anunciantes, 1% com o painel aberto, atualizando a cada 10 s: 50 consultas por segundo, cada uma de um anunciante. O painel mostra o tempo de uma consulta do painel e se dá para mostrar cada clique cobrado ou recusado.',
      ],
      options: [
        {
          id: 'por-relatorio',
          label: 'Uma tabela pronta por relatório, cada uma com a sua conta de cliques',
          consequence: 'Cada tabela abre rápido, mas conta do seu jeito: o painel mostra um número, o relatório da campanha outro, e o anunciante abre disputa.',
          hud: { 'consulta-painel': 0.5, 'prova-do-clique': 1 },
        },
        {
          id: 'bruto-direto',
          label: 'Somar os cliques do bruto a cada atualização do painel',
          consequence: 'Cada consulta varre milhões de cliques: ≈ 40 s, 50 vezes por segundo. O painel trava antes de abrir.',
          hud: { 'consulta-painel': 40, 'prova-do-clique': 0 },
          scene: { update: [{ id: 'bruto', state: 'sobrecarga' }] },
        },
        {
          id: 'linhas',
          label: 'Um banco por linhas, uma linha por clique, com índices por anúncio',
          consequence: 'Cada clique vira uma linha a gravar e a indexar, 29.000 por segundo no pico, e a soma de um mês lê milhões de linhas inteiras: ≈ 8 s por consulta.',
          hud: { 'consulta-painel': 8, 'prova-do-clique': 0 },
        },
        {
          id: 'colunas',
          label: 'Por colunas: uma linha por anúncio e minuto, e somas por dia',
          consequence: 'A consulta lê só as colunas da pergunta, numa tabela de 20 GB por dia, 5 vezes menor que o bruto: ≈ 0,3 s. Somas por dia e por semana atendem os períodos longos.',
          hud: { 'consulta-painel': 0.3, 'prova-do-clique': 0 },
        },
      ],
      recommended: 'colunas',
      explanation: [
        'É o armazém da lição 4 servindo um painel: armazenamento em colunas, tabela fato no grão "anúncio × minuto × país × aparelho" (20 GB por dia, ≈ 7,3 TB por ano), dimensões campanha, anunciante, país e aparelho. País e aparelho são do clique, por isso entram no grão. Somas por dia e por semana, feitas pelo lote, atendem as consultas longas.',
        'E é a lição 1: o painel lê o banco de análise, nunca o caminho que grava os cliques; cada anunciante lê só as suas campanhas, com tempo máximo por consulta, e a tela diz "dados até 14h32, provisório". Quando o lote fecha um dia, a partição daquele dia é trocada pelos números cobrados (a partição por data da lição 3): dali em diante, painel e fatura mostram o mesmo.',
      ],
      diff: [
        { op: '+', text: 'Fato: anúncio × minuto × país × aparelho' },
        { op: '+', text: 'Tela: "dados até 14h32, provisório"' },
      ],
      hud: { 'consulta-painel': 0.3, 'prova-do-clique': 0 },
      scene: {
        update: [{ id: 'analise', parts: ['anúncio × minuto', '× país × aparelho'], meta: 'até 14h32 · provisório' }],
        trace: [
          { link: 'analise-anunciantes', kind: 'req', reverse: true, note: 'campanha 12, por país' },
          { link: 'analise-anunciantes', kind: 'res', note: '0,3 s' },
        ],
      },
      aprofundar: ['banco-de-dados/22-modelagem-dimensional', 'banco-de-dados/21-oltp-olap-e-armazenamento-colunar'],
      objetivo: 1,
    },
    {
      id: 'diverge',
      kind: 'solucao',
      short: 'Diverge',
      title: 'Quando os dois números discordam',
      body: [
        'Todo dia, o lote compara, por campanha, o seu total com o da pista rápida: os totais de controle da lição 7. Num dia normal, diferem ≈ 0,5% (atrasados e robôs que só o dia inteiro revela), por isso a folga é de 1%. Acima dela, abre investigação.',
        'Um dia, deu 3%: o time que serve os anúncios passou a mandar o país num campo novo. O leitor não achou o país no campo velho e descartou 3% dos cliques; o lote, já atualizado, contou todos: painel 3% abaixo da fatura. Agora há um contrato de dados do evento de clique, conferido na integração contínua daquele time.',
      ],
      diff: [
        { op: '+', text: 'Totais por campanha e dia: acima de 1% investiga' },
        { op: '+', text: 'Contrato do evento de clique' },
      ],
      hud: {},
      scene: {
        add: [{ id: 'contrato', kind: 'arquivo', label: 'Contrato do clique', col: 1, row: 2, meta: 'país: obrigatório' }],
        update: [{ id: 'lote', meta: 'compara com a rápida: 0,5%' }],
        addLinks: [{ id: 'contrato-bruto', from: 'contrato', to: 'bruto', dashed: true }],
        trace: [
          { link: 'rapida-analise', kind: 'req', note: 'campanha 12: 10.000' },
          { link: 'bruto-lote', kind: 'req', note: 'campanha 12: 10.050' },
          { link: 'lote-cobranca', kind: 'res', note: '0,5%: ok' },
        ],
      },
      aprofundar: ['engenharia-de-dados-e-analitica/16-qualidade-de-dados', 'engenharia-de-dados-e-analitica/19-contratos-de-dados'],
      objetivo: 2,
    },
    {
      id: 'regra-nova',
      kind: 'decisao',
      short: 'Robô',
      title: 'O robô que clicava devagar',
      prompt: 'Uma regra nova acha um robô que clicava devagar havia 30 dias: 0,4% dos cliques, 2 milhões por dia. O que fazer?',
      body: [
        'São 2 milhões × 30 = 60 milhões de cliques cobrados a mais. O painel mostra os cliques cobrados a mais sem crédito e se dá para mostrar cada clique cobrado ou recusado.',
      ],
      options: [
        {
          id: 'daqui',
          label: 'Aplicar a regra nova só daqui para frente',
          consequence: 'Os anunciantes seguem pagando 60 milhões de cliques de robô, e quem descobrir abre disputa com razão.',
          hud: { 'credito-devido': 60000000, 'prova-do-clique': 0 },
        },
        {
          id: 'desconto',
          label: 'Um comando que desconta os cliques do robô direto nas faturas já emitidas',
          consequence: 'As faturas mudam sem versão: a fato, as somas por dia e o painel seguem com o número velho, e o anunciante vê dois números para o mesmo dia.',
          hud: { 'credito-devido': 0, 'prova-do-clique': 2 },
          scene: { update: [{ id: 'cobranca', state: 'falha', meta: 'fatura ≠ painel' }] },
        },
        {
          id: 'refazer',
          label: 'Refazer os 30 dias do bruto com a regra nova, e creditar com aviso',
          consequence: 'Um dia primeiro, comparado; depois o resto, poucos por vez, longe do lote diário. Os cliques do robô passam a inválidos, somas e painel são refeitos juntos, e cada anunciante recebe o crédito com intervalo e motivo.',
          hud: { 'credito-devido': 0, 'prova-do-clique': 0 },
        },
      ],
      recommended: 'refazer',
      explanation: [
        'É a lição 8: reprocessar um intervalo a partir do bruto, com a versão da lógica em cada dia, começando por uma fatia, com limite, propagando aos dependentes e avisando quem usa os números. Só deu porque o clique inválido nunca foi apagado e o bruto ficou guardado.',
      ],
      diff: [
        { op: '~', text: 'Regra de robô v8: 30 dias refeitos do bruto' },
        { op: '+', text: 'Crédito e aviso a cada anunciante' },
      ],
      hud: { 'credito-devido': 0, 'prova-do-clique': 0 },
      scene: {
        update: [
          { id: 'lote', meta: 'v8 · 30 dias, 4 por vez' },
          { id: 'anunciantes', meta: 'crédito com motivo' },
        ],
        trace: [
          { link: 'bruto-lote', kind: 'req', note: '30 dias, 4 por vez' },
          { link: 'lote-cobranca', kind: 'req', note: 'robô: inválido' },
          { link: 'cobranca-anunciantes', kind: 'res', note: 'crédito' },
        ],
      },
      aprofundar: ['engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento'],
      objetivo: 2,
    },
    {
      id: 'orcamento',
      kind: 'decisao',
      short: 'Gasto',
      title: 'Pausar quem gastou o combinado',
      prompt: 'O serviço de orçamento precisa pausar o anúncio que gastou o combinado. Quando ele pausa?',
      body: [
        'Ele lê a pista rápida. Quando o leitor cai, o número para por alguns minutos, até voltar do ponto de controle; um anúncio viral gasta ≈ 3% do orçamento nesse tempo. O painel mostra os cliques além do orçamento, que a plataforma entrega e não cobra.',
      ],
      conceitos: [
        {
          id: 'folga-do-orcamento',
          termo: 'Folga no orçamento do anunciante',
          texto: 'Pausar o anúncio antes do combinado, porque o número rápido pode atrasar. A folga é o gasto por minuto vezes os minutos de atraso possível (aqui, 3% para o viral). O lote cobra depois o valor exato, nunca acima do combinado.',
          formas: ['folga no orçamento'],
        },
      ],
      options: [
        {
          id: 'lote',
          label: 'Pausar quando a cobrança do dia seguinte disser que o orçamento acabou',
          consequence: 'O anúncio roda um dia inteiro sem freio: um viral passa 40% do combinado, que a plataforma entrega de graça.',
          hud: { 'alem-do-orcamento': 40 },
        },
        {
          id: 'cem',
          label: 'Pausar quando o número do minuto chegar a 100% do orçamento',
          consequence: 'Funciona até o leitor cair: nos minutos parados, o viral passa ≈ 3% do combinado.',
          hud: { 'alem-do-orcamento': 3 },
        },
        {
          id: 'folga',
          label: 'Pausar a 97% pelo número do minuto, e o lote acerta a conta depois',
          consequence: 'A folga de 3% cobre os minutos de leitor parado. O anúncio pode parar um pouco antes do combinado; o lote cobra só o que foi entregue, até o limite.',
          hud: { 'alem-do-orcamento': 0 },
        },
      ],
      recommended: 'folga',
      explanation: [
        'A **folga no orçamento do anunciante** existe porque a pista rápida tem outro contrato: rápida e quase certa, às vezes atrasada. Pausar a 97% troca um pouco de entrega por nunca passar do combinado; o número exato vem do lote.',
      ],
      diff: [{ op: '+', text: 'Orçamento: pausa a 97% pela pista rápida' }],
      hud: { 'alem-do-orcamento': 0 },
      scene: {
        add: [{ id: 'orcamento', kind: 'servico', label: 'Orçamento', col: 4, row: 0, meta: 'pausa a 97%' }],
        addLinks: [{ id: 'rapida-orcamento', from: 'rapida', to: 'orcamento', label: 'gasto do minuto' }],
        trace: [
          { link: 'rapida-orcamento', kind: 'req', note: 'anúncio 77: 97%' },
          { link: 'rapida-orcamento', kind: 'res', reverse: true, note: 'pausar' },
        ],
      },
      aprofundar: ['engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream'],
      objetivo: 3,
    },
    {
      id: 'dois-anuncios',
      kind: 'decisao',
      short: 'Teste',
      title: 'Dois anúncios por página?',
      prompt: 'A plataforma quer mostrar dois anúncios por página em vez de um. Como decidir?',
      body: [
        'Dois anúncios podem render mais por página e cansar quem lê. O painel mostra se a decisão sai errada.',
      ],
      options: [
        {
          id: 'semana',
          label: 'Ligar para todos numa segunda e comparar com a semana anterior',
          consequence: 'A semana do teste tinha um feriado: a receita subiu por outro motivo, e ninguém sabe quanto foi o segundo anúncio.',
          hud: { 'decisao-errada': 2 },
          scene: { update: [{ id: 'quem', meta: 'todos com 2 anúncios' }] },
        },
        {
          id: 'parar',
          label: 'Sortear pessoas e parar no primeiro dia em que a receita por mil páginas subir',
          consequence: 'Olhando todo dia e parando na primeira subida, a chance de ver uma diferença que não existe vai de 5% para ≈ 20%, e ninguém olhou se as pessoas voltam.',
          hud: { 'decisao-errada': 2 },
          scene: { update: [{ id: 'quem', meta: 'parou no 3º dia' }] },
        },
        {
          id: 'sortear',
          label: 'Sortear pessoas; decidir pela receita por mil páginas e vigiar a volta',
          consequence: 'Metade vê dois anúncios, sempre a mesma metade, por 2 semanas. Decide a receita por mil páginas; protege quantas pessoas voltam em 14 dias.',
          hud: { 'decisao-errada': 0 },
        },
      ],
      recommended: 'sortear',
      explanation: [
        'Teste A/B da lição 9: a métrica de decisão é a receita por mil páginas; a de proteção, quantas pessoas voltam em 14 dias (dois anúncios podem render hoje e espantar amanhã). O sorteio é por pessoa, e o contador ganha a variante como mais uma dimensão. Antes, um teste com os dois grupos na mesma versão confere se o sorteio está honesto.',
      ],
      diff: [
        { op: '+', text: 'Sorteio por pessoa: 1 ou 2 anúncios' },
        { op: '+', text: 'Variante como dimensão no banco de análise' },
      ],
      hud: { 'decisao-errada': 0 },
      scene: {
        update: [
          { id: 'quem', meta: 'A: 1 anúncio · B: 2' },
          { id: 'analise', parts: ['anúncio × minuto × país', '× aparelho × variante'] },
        ],
        trace: [
          { link: 'quem-red', kind: 'req', note: 'grupo B' },
          { link: 'rapida-analise', kind: 'req', note: 'variante B' },
        ],
      },
      aprofundar: ['produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b'],
      objetivo: 3,
    },
    {
      id: 'estacionamento',
      kind: 'tradeoff',
      short: 'Depois',
      title: 'O que ficou para depois',
      body: [
        'O bruto, 100 GB por dia, fica 30 dias num armazenamento rápido, para os reprocessos; depois, uma regra do próprio armazenamento o move para uma classe mais barata e lenta, até o fim do prazo de disputa. No estacionamento, com gatilho: **uma lógica só para as duas pistas**, quando reprocessar pelo fluxo ficar simples de operar; **fraude detectada por modelo**, quando a regra fixa deixar passar mais de 1%.',
      ],
      callout: { tone: 'cuidado', text: 'Duas pistas são duas regras de contar. Sem os totais de controle diários, elas se afastam sem ninguém ver.' },
      diff: [{ op: '+', text: 'Estacionamento: uma lógica só, fraude por modelo' }],
      hud: {},
      scene: {
        add: [
          {
            id: 'estac',
            kind: 'nota',
            label: 'Estacionamento',
            col: 0,
            row: 2,
            state: 'adiado',
            parts: ['uma lógica para as duas pistas', 'fraude por modelo'],
          },
        ],
        update: [{ id: 'bruto', meta: '30 dias rápido, depois barato' }],
      },
      aprofundar: ['custo-e-eficiencia/12-custo-de-armazenamento-e-de-dados', 'engenharia-de-dados-e-analitica/23-antipadroes-e-criterios-de-escolha-em-dados'],
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, o mesmo raciocínio',
      prompt: 'Um app de entregas cobra o restaurante por pedido entregue e mostra a ele os pedidos por minuto. Como contar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'tela',
          label: 'Cobrar pelo número que aparece na tela do restaurante',
          consequence: 'O número da tela é provisório: atrasados e repetidos viram cobrança errada, e não há como refazer.',
          hud: {},
        },
        {
          id: 'duas',
          label: 'Contar por minuto para a tela e cobrar por um lote diário, do bruto',
          consequence: 'Isso: pista rápida para a tela, pista de cobrança refeita do bruto, e as duas comparadas todo dia.',
          hud: {},
        },
        {
          id: 'apagar',
          label: 'Um lote diário que apaga os pedidos de teste e os cancelados antes de contar',
          consequence: 'A fatura sai certa, mas o restaurante que contesta um pedido não acha nada, e uma regra nova não alcança o passado.',
          hud: {},
        },
      ],
      recommended: 'duas',
      explanation: ['Pista rápida para a tela, pista de cobrança refeita do bruto, e pedidos de teste marcados como inválidos, nunca apagados.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Um clique, dois números, nenhum perdido',
      body: [
        'O caminho: o clique gravado no servidor com o id da impressão, a **pista rápida e a pista de cobrança**, a **chave quente dividida com sufixo**, 10 min de atraso permitido, o **clique inválido marcado, nunca apagado**, a fato por anúncio, minuto, país e aparelho, os totais entre as pistas, o reprocesso com crédito e a **folga no orçamento do anunciante**.',
        'Foram 9 decisões, cada uma ligada a um número do painel, e duas ideias ficaram no estacionamento com o gatilho que as traz de volta.',
      ],
      callout: { tone: 'ideia', text: 'Com dinheiro em jogo, a pergunta de cada passo é a mesma: este número pode ser refeito do zero amanhã?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
