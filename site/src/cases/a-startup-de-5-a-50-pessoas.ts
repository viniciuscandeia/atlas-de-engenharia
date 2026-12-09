import type { Case, MetricDef } from './types';
import { metricasTimes } from './licoes-times';

// Caso que fecha o módulo 28. Roteiro em docs/planejamento/modulos/28-extra-produto-e-times.md.
// A Rota Sul do módulo 8 contada desde o começo: de 5 para 50 pessoas em dois anos. O diagrama mostra times e o que
// cada um cuida, como nas lições.
// - Pares de conversa, n(n−1)/2: 5 = 10; 15 = 105; times de 7 e 8 = 21 + 28 = 49; 30 em times de 7, 7, 8 e 8 = 98;
//   quatro times de 6 e a Plataforma de 6 = 5 × 15 = 75; 50 = 1.225; seis times de 7 e a Plataforma de 8 = 6 × 21 + 28 = 154.
// - Prazo da rede de lojas: vazão das últimas 10 semanas 3, 1, 4, 2, 5, 2, 3, 4, 3, 3 (média 3). Integração inteira:
//   24 fatias (4 do núcleo e 4 por transportadora): em até 6 semanas, 2%; em até 9, 86%. Com 2 transportadoras,
//   12 fatias: em até 6 semanas, 99%. Distribuição exata, sorteando semanas do histórico.
// - Semanas, uso, dias e estados são estimativas para comparar opções; pares e chances saem de conta.

const L = metricasTimes;

const M = {
  transportadora: { id: 'dias-por-transportadora', curto: 'Parceira', label: 'Dias de trabalho para ligar uma transportadora nova', unit: 'dias', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'passos' },
} satisfies Record<string, MetricDef>;

export const aStartupDe5A50Pessoas = {
  id: 'a-startup-de-5-a-50-pessoas',
  locale: 'pt-br',
  title: 'A startup de 5 a 50 pessoas',
  summary: 'O time cresce dez vezes, e o sistema precisa acompanhar.',
  minutes: 35,
  formato: 'caso',
  modulo: '28-extra-produto-e-times',
  objetivos: [
    'Construir o que resolve o problema de quem usa, em pedaços que já servem',
    'Prometer prazos com a chance de cada data',
    'Medir o produto pelo número que muda decisão',
    'Crescer em times que entregam sem esperar uns pelos outros',
    'Decidir rápido o que é fácil de desfazer, e com cuidado o resto',
  ],
  premises: [
    { id: 'P1', text: 'A Rota Sul, do módulo 8, junta cinco transportadoras e vende frete para lojas virtuais: cotação, contratação, coleta, rastreio e cobrança.' },
    { id: 'P2', text: 'Ano zero: 5 pessoas, um monolito modular e uma reunião de 15 minutos por dia. Em dois anos, 50 pessoas.' },
  ],
  metrics: [L.canais, L.espera, L.semanas, L.prazo, L.uso, L.mudanca, L.decisao, M.transportadora],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Não queremos virar aquela empresa',
      body: [
        'Os fundadores da Rota Sul pedem: "Começamos com 5 pessoas, uma planilha e uma API de fretes. Em dois anos seremos 50. Não queremos virar aquela empresa em que tudo leva um mês e ninguém sabe quem decide."',
        'Hoje é um time só, que cuida de um monolito modular: cotação, contratação, coleta, rastreio e cobrança, cada um num módulo de código. Uma reunião de 15 minutos por dia, 10 pares de pessoas, e uma mudança chega ao ar no mesmo dia.',
        'No diagrama deste caso, como nas lições, o boneco é um time, com o número de pessoas e o que ele cuida. A seta vai de quem espera para quem entrega; do time para uma caixa, ela diz o que ele cuida ou usa. A linha tracejada é conversa sem hora marcada.',
      ],
      callout: { tone: 'cuidado', text: 'O caso anda no tempo: 5, 15, 30 e 50 pessoas. Cada decisão vale para o tamanho daquele momento.' },
      diff: [
        { op: '+', text: 'Time Rota Sul: 5 pessoas, um monolito modular' },
        { op: '+', text: 'Meta: 50 pessoas em dois anos' },
      ],
      hud: { 'canais-de-conversa': 10, 'dias-de-espera': 0, 'semanas-ate-valor': null, 'promessa-de-prazo': 0, 'uso-semanal': null, 'dias-por-mudanca': 1, 'semanas-por-decisao': 0.5, 'dias-por-transportadora': null },
      hudTargets: { 'dias-de-espera': 1, 'dias-por-mudanca': 2, 'semanas-por-decisao': 1, 'promessa-de-prazo': 0 },
      scene: {
        add: [
          { id: 'investidor', kind: 'cliente', label: 'Investidor', col: 0, row: 0 },
          { id: 'lojas', kind: 'pessoas', label: 'Lojas parceiras', col: 0, row: 1 },
          { id: 'time', kind: 'ator', label: 'Time Rota Sul', col: 2, row: 1, meta: '5 pessoas · 1 monolito', parts: ['cotação e contratação', 'coleta, rastreio, cobrança'] },
          { id: 'transp', kind: 'externo', label: 'Transportadoras', col: 4, row: 1, meta: '5 parceiras' },
        ],
        addLinks: [
          { id: 'lojas-time', from: 'lojas', to: 'time', label: 'contratam frete' },
          { id: 'time-transp', from: 'time', to: 'transp', label: 'integra' },
        ],
        trace: [
          { link: 'lojas-time', kind: 'req', note: 'cotação' },
          { link: 'time-transp', kind: 'req', note: '5 preços' },
        ],
      },
      aprofundar: ['sociotecnico/09-evolucao-da-estrutura-de-times'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra do caso API de fretes para lojas parceiras?',
      prompt: 'No módulo 8, a Rota Sul abriu a cotação para as lojas. Como cada loja provava quem era ao chamar a API?',
      body: ['Uma pergunta de um módulo anterior, antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'chave',
          label: 'Com uma chave de API por loja',
          consequence: 'Isso: cada loja tem a sua, que pode ser trocada ou revogada sem afetar as outras.',
          hud: {},
        },
        {
          id: 'ip',
          label: 'Pelo endereço IP de onde a loja chama',
          consequence: 'Várias lojas dividem o mesmo IP nas plataformas de loja virtual, e uma loja troca de IP quando quer.',
          hud: {},
        },
        {
          id: 'senha',
          label: 'Com o login e a senha do dono da loja',
          consequence: 'A senha do dono passaria a morar no código da loja, e trocá-la derrubaria a integração.',
          hud: {},
        },
      ],
      recommended: 'chave',
      explanation: ['Uma chave por loja. O caso agora volta ao começo da Rota Sul, quando eram 5 pessoas.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'separar',
      kind: 'decisao',
      short: 'Separar',
      title: 'Microsserviços para crescer?',
      prompt: 'O investidor diz: "vamos crescer, então separem tudo em microsserviços já". O que fazer com o monolito?',
      body: ['O painel mostra os pares de pessoas que precisam conversar, os dias que cada entrega espera por outras pessoas, as semanas até o primeiro cliente usar algo novo, se o prazo combinado está de pé, quantas lojas contratam toda semana, os dias de uma mudança pronta até produção, as semanas para fechar uma decisão e os dias para ligar uma transportadora nova.'],
      options: [
        {
          id: 'micro',
          label: 'Separar já em 5 microsserviços, para estar pronto para crescer',
          consequence: 'Cinco pessoas cuidando de cinco deploys de serviços que mudam juntos: cada entrega espera ≈ 2 dias pelo deploy dos outros, e uma mudança leva 2 dias até o ar.',
          hud: { 'dias-de-espera': 2, 'dias-por-mudanca': 2 },
          scene: { update: [{ id: 'time', state: 'sobrecarga', meta: '5 pessoas · 5 serviços' }] },
        },
        {
          id: 'manter',
          label: 'Manter o monolito modular e anotar quando separar',
          consequence: 'Um deploy, mudança no ar no mesmo dia. No estacionamento: separar um módulo quando houver motivo medido, como carga, ritmo de mudança ou falha diferentes.',
          hud: {},
        },
        {
          id: 'pessoa',
          label: 'Um serviço por pessoa, cada uma dona do seu',
          consequence: 'Cinco donos de um serviço cada: as férias de um param uma parte inteira, e toda funcionalidade atravessa três pessoas. Cada entrega espera ≈ 3 dias.',
          hud: { 'dias-de-espera': 3 },
          scene: { update: [{ id: 'time', state: 'sobrecarga', meta: '5 serviços de 1 dono' }] },
        },
      ],
      recommended: 'manter',
      explanation: [
        'Separar é para quando existe um motivo medido para separar, como no módulo 10. Com 5 pessoas e um ritmo só, os microsserviços trariam o custo de rede e de deploys sem o benefício: um monolito distribuído.',
        'O gatilho fica anotado. Os módulos de código já são a linha por onde, um dia, os serviços e os times vão se separar.',
      ],
      diff: [{ op: '+', text: 'Estacionamento: separar quando houver motivo medido' }],
      hud: {},
      scene: { add: [{ id: 'estac', kind: 'nota', label: 'separar com motivo', col: 4, row: 0 }] },
      aprofundar: ['arquitetura-e-estilos/07-monolito-modular'],
    },
    {
      id: 'motorista',
      kind: 'decisao',
      short: 'App',
      title: 'O app do motorista',
      prompt: 'O investidor quer um app para os motoristas das transportadoras: 16 semanas de trabalho. O que fazer antes?',
      body: ['As transportadoras têm 400 motoristas. O investidor viu o app de um concorrente numa feira.'],
      options: [
        {
          id: 'construir',
          label: 'Construir o app que o investidor pediu',
          consequence: 'O app sai em 16 semanas. Os motoristas já têm o celular cheio de apps das transportadoras, e poucos instalam mais um.',
          hud: { 'semanas-ate-valor': 16 },
          scene: { add: [{ id: 'app', kind: 'servico', label: 'App do motorista', col: 3, row: 0, state: 'falha', meta: 'poucos instalam' }] },
        },
        {
          id: 'formulario',
          label: 'Mandar um formulário aos 400 motoristas perguntando se usariam',
          consequence: '85% respondem que sim. O app sai em 16 semanas, e 1 em cada 10 motoristas instala.',
          hud: { 'semanas-ate-valor': 16 },
          scene: { add: [{ id: 'app', kind: 'servico', label: 'App do motorista', col: 3, row: 0, state: 'falha', meta: '1 em 10 instala' }] },
        },
        {
          id: 'ouvir',
          label: 'Ouvir 6 lojas e 6 motoristas sobre a última entrega',
          consequence: 'Os motoristas não pedem app nenhum. As lojas reclamam de outra coisa: quando o cliente diz que não recebeu, não há prova de entrega. Uma foto do comprovante, mandada pelo celular que o motorista já usa, pode estar no ar em 3 semanas.',
          hud: { 'semanas-ate-valor': 3 },
        },
      ],
      recommended: 'ouvir',
      explanation: [
        'O app era um pedido em forma de solução. Na entrevista com quem usa, sobre a última entrega, apareceu a oportunidade de produto: a loja sem prova de entrega quando o cliente reclama.',
        'O formulário mediu intenção, e intenção não instala app.',
      ],
      diff: [
        { op: '+', text: 'Oportunidade: prova de entrega para a loja' },
        { op: '-', text: 'App do motorista' },
      ],
      hud: { 'semanas-ate-valor': 3 },
      scene: {
        update: [{ id: 'investidor', meta: 'pediu um app' }],
        addLinks: [{ id: 'time-lojas', from: 'time', to: 'lojas', label: 'conversa', dashed: true }],
      },
      aprofundar: ['produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades'],
      objetivo: 0,
    },
    {
      id: 'comprovante',
      kind: 'decisao',
      short: 'Prova',
      title: 'O comprovante de entrega',
      prompt: 'A prova de entrega precisa funcionar com as 5 transportadoras, cada uma com seu sistema. Por onde começar?',
      body: ['As lojas querem ver a prova na tela de pedidos. Cada transportadora manda os dados de um jeito.'],
      options: [
        {
          id: 'cinco',
          label: 'Integrar as cinco transportadoras antes de mostrar às lojas',
          consequence: 'Cinco integrações diferentes antes de qualquer loja ver uma foto: a primeira prova chega na semana 11.',
          hud: { 'semanas-ate-valor': 11 },
          scene: { update: [{ id: 'transp', state: 'adiado', meta: '5 integrações antes' }] },
        },
        {
          id: 'foto',
          label: 'Foto do comprovante, numa transportadora',
          consequence: 'Na semana 3, as lojas veem a foto das entregas da maior transportadora, ligada por uma chave de funcionalidade só para ela. As outras 4 entram uma por vez.',
          hud: { 'semanas-ate-valor': 3 },
        },
        {
          id: 'completo',
          label: 'Foto, assinatura na tela e GPS, numa transportadora',
          consequence: 'Três jeitos de provar a entrega numa fatia só. A assinatura na tela trava em celular velho, e a primeira prova chega na semana 7.',
          hud: { 'semanas-ate-valor': 7 },
        },
      ],
      recommended: 'foto',
      explanation: [
        'Uma fatia vertical: uma transportadora, uma foto, visível para a loja. É o produto mínimo viável da prova de entrega: sem a assinatura e o GPS, o teste ainda vale.',
        'Integrar as cinco antes é não fatiar: o mais caro primeiro, e ninguém usa nada até o fim.',
      ],
      diff: [{ op: '+', text: 'Prova de entrega: foto, 1 transportadora, semana 3' }],
      hud: {},
      scene: {
        update: [
          { id: 'time', parts: ['cotação e contratação', 'coleta e comprovante', 'rastreio e cobrança'] },
          { id: 'transp', meta: '1 de 5 com foto' },
        ],
        trace: [
          { link: 'time-transp', kind: 'res', reverse: true, note: 'foto' },
          { link: 'lojas-time', kind: 'res', reverse: true, note: 'prova de entrega' },
        ],
      },
      aprofundar: ['planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento', 'planejamento-e-requisitos/15-mvp-produto-minimo-viavel'],
      objetivo: 0,
    },
    {
      id: 'data',
      kind: 'decisao',
      short: 'Prazo',
      title: 'O grande cliente quer data',
      prompt: 'Uma rede de 300 lojas contrata se a integração ficar pronta em 6 semanas. Integrar as 5 transportadoras são 24 fatias. Que prazo dar?',
      body: [
        'Nas últimas 10 semanas, o time terminou 3, 1, 4, 2, 5, 2, 3, 4, 3 e 3 fatias: média 3. Cada transportadora pede 4 fatias, e o núcleo da integração, outras 4.',
      ],
      options: [
        {
          id: 'duas',
          label: 'Prometer 6 semanas com 2 das 5 transportadoras',
          consequence: 'São 12 fatias: 99% de chance em 6 semanas. A rede começa com as duas transportadoras que mais usa, e as outras 3 vêm depois, com data e chance (86% em 9 semanas para as 5).',
          hud: { 'promessa-de-prazo': 0 },
        },
        {
          id: 'aceitar',
          label: 'Aceitar as 6 semanas para as cinco transportadoras',
          consequence: 'Sorteando semanas do histórico, 24 fatias acabam em até 6 semanas em 2% das vezes. A data quebra, e a rede pede desconto no contrato.',
          hud: { 'promessa-de-prazo': 2 },
        },
        {
          id: 'nove',
          label: 'Pedir 9 semanas, com 86% de chance',
          consequence: 'A previsão é honesta, mas a rede só espera 6 e começa a conversar com outra empresa. O contrato fica em risco.',
          hud: { 'promessa-de-prazo': 1 },
          scene: { update: [{ id: 'lojas', meta: 'a rede pode desistir' }] },
        },
      ],
      recommended: 'duas',
      explanation: [
        'A vazão do time dá a estimativa com faixa: 2% para tudo em 6 semanas, 86% em 9. Com a data fixa, corta-se escopo, e não qualidade: 2 transportadoras cabem com 99%.',
        'Pedir 9 é honesto e perde o cliente; aceitar 6 para tudo é uma promessa que o histórico já desmente.',
      ],
      diff: [{ op: '+', text: 'Rede de 300 lojas: 2 transportadoras em 6 semanas' }],
      hud: { 'promessa-de-prazo': 0 },
      scene: { update: [{ id: 'lojas', meta: '+ rede de 300 lojas' }] },
      aprofundar: ['planejamento-e-requisitos/17-estimativa', 'planejamento-e-requisitos/18-priorizacao-de-escopo'],
      objetivo: 1,
    },
    {
      id: 'norte',
      kind: 'decisao',
      short: 'Norte',
      title: 'Cotações ou fretes contratados?',
      prompt: 'Fim do primeiro ano. O investidor comemora: as cotações cresceram 5 vezes. Que número a Rota Sul deve acompanhar toda semana?',
      body: ['O investidor quer um número só para a reunião de segunda-feira.'],
      options: [
        {
          id: 'cotacoes',
          label: 'Cotações por mês, que cresceram 5 vezes',
          consequence: 'O time passa o trimestre deixando a cotação mais rápida. As lojas cotam mais e contratam igual, e as reclamações sobre contratação esperam: ≈ 14% das lojas contratam toda semana.',
          hud: { 'uso-semanal': 14 },
        },
        {
          id: 'contratam',
          label: 'Lojas que contrataram frete em 3 das últimas 4 semanas',
          consequence: 'O número ficou parado o ano todo: ≈ 18% das lojas contratam quase toda semana. As cotações cresceram porque cada carrinho cota de novo; quem contrata não mudou.',
          hud: { 'uso-semanal': 18 },
        },
        {
          id: 'cadastradas',
          label: 'Lojas cadastradas na Rota Sul desde o começo da empresa',
          consequence: 'Sobe sempre: a loja que contratou uma vez, há um ano, conta igual. O time caça cadastro, e ≈ 15% contratam toda semana.',
          hud: { 'uso-semanal': 15 },
        },
      ],
      recommended: 'contratam',
      explanation: [
        'Cotação e cadastro são métricas de vaidade: sobem sempre. A métrica norte conta lojas que receberam o valor, o frete contratado, quase toda semana; olhada por coorte, ela diz se quem chega fica.',
        'O número parado é a notícia do ano: a Rota Sul cresceu em cotações e não em clientes.',
      ],
      diff: [{ op: '+', text: 'Norte: lojas que contratam em 3 de 4 semanas' }],
      hud: { 'uso-semanal': 18 },
      scene: { update: [{ id: 'lojas', meta: '18% contratam toda semana' }] },
      aprofundar: ['produto-ux-e-processo/10-metricas-de-produto-e-arvore-de-metricas'],
      objetivo: 2,
    },
    {
      id: 'dois-times',
      kind: 'decisao',
      short: 'Times',
      title: 'De 5 para 15: dois times',
      prompt: 'São 15 pessoas num time só: 15 × 14 ÷ 2 = 105 pares, e a reunião de todos leva uma hora. Como dividir?',
      body: ['O monolito continua um só, com os módulos de cotação, contratação, cobrança, coleta e rastreio.'],
      options: [
        {
          id: 'camadas',
          label: 'Um time para a API das lojas e um time para o painel',
          consequence: 'Toda funcionalidade atravessa os dois, e cada entrega espera o outro lado: 6 dias. E todo mundo ainda precisa falar com todo mundo: 105 pares.',
          hud: { 'canais-de-conversa': 105, 'dias-de-espera': 6 },
          scene: {
            remove: ['time'],
            add: [
              { id: 'api', kind: 'ator', label: 'Time de API', col: 1, row: 0, state: 'sobrecarga', meta: '7 pessoas' },
              { id: 'painel', kind: 'ator', label: 'Time de painel', col: 3, row: 2, state: 'sobrecarga', meta: '8 pessoas' },
            ],
            addLinks: [{ id: 'painel-api', from: 'painel', to: 'api', label: 'espera 6 dias' }],
          },
        },
        {
          id: 'junto',
          label: 'Seguir com um time de 15 pessoas, com uma reunião diária',
          consequence: 'Os 105 pares cobram todo dia: a reunião passa de uma hora, e cada entrega espera ≈ 1 dia por alguém.',
          hud: { 'canais-de-conversa': 105, 'dias-de-espera': 1 },
          scene: { update: [{ id: 'time', state: 'sobrecarga', meta: '15 pessoas · 1 h por dia' }] },
        },
        {
          id: 'jornada',
          label: 'Cotar e contratar num time; coletar e entregar no outro',
          consequence: 'Cotação e contratação fica com 7 pessoas; Coleta e entrega, com 8. Os módulos do monolito já seguem essa linha. Quase toda mudança fica num time: espera ≈ 0,5 dia, e 21 + 28 = 49 pares.',
          hud: { 'canais-de-conversa': 49, 'dias-de-espera': 0.5 },
        },
      ],
      recommended: 'jornada',
      explanation: [
        'Pela lei de Conway, o sistema copia a conversa dos times. Dois times alinhados ao fluxo, cortados pelo plano de fratura da jornada do frete, com os módulos na mesma linha: a manobra inversa de Conway.',
        'API e painel é um time por camada técnica: toda entrega vira espera entre os dois.',
      ],
      diff: [
        { op: '+', text: 'Cotação e contratação: 7 pessoas' },
        { op: '+', text: 'Coleta e entrega: 8 pessoas' },
      ],
      hud: { 'canais-de-conversa': 49, 'dias-de-espera': 0.5 },
      scene: {
        remove: ['time', 'investidor'],
        add: [
          { id: 'cot', kind: 'ator', label: 'Cotação e contratação', col: 1, row: 0, meta: '7 pessoas', parts: ['cotação', 'contratação e cobrança'] },
          { id: 'ent', kind: 'ator', label: 'Coleta e entrega', col: 3, row: 2, meta: '8 pessoas', parts: ['coleta e comprovante', 'rastreio'] },
        ],
        addLinks: [
          { id: 'lojas-cot', from: 'lojas', to: 'cot', label: 'contratam frete' },
          { id: 'ent-transp', from: 'ent', to: 'transp', label: 'integra' },
        ],
        trace: [{ link: 'lojas-cot', kind: 'req', note: 'contratação' }],
      },
      aprofundar: ['sociotecnico/02-lei-de-conway', 'sociotecnico/09-evolucao-da-estrutura-de-times'],
      objetivo: 3,
    },
    {
      id: 'quatro',
      kind: 'solucao',
      short: 'Fluxos',
      title: 'De 15 para 30: quatro times',
      body: [
        'No segundo ano, são 30 pessoas. Cada time passou de 8 e se dividiu em dois de 4 a 5, que cresceram: Cotação (7), Contratação e cobrança (7), Coleta (8) e Rastreio e entrega (8). Dentro dos times, 21 + 21 + 28 + 28 = 98 pares.',
        'Mas os 4 repetem a mesma coisa: cada um montou o próprio pipeline, os próprios painéis de observação e o próprio jeito de criar banco. É carga que não é do negócio, nos quatro, e uma mudança pronta leva 2 dias até o ar.',
      ],
      diff: [
        { op: '+', text: '4 times de fluxo, 30 pessoas' },
        { op: '+', text: '4 pipelines diferentes' },
      ],
      hud: { 'canais-de-conversa': 98, 'dias-por-mudanca': 2 },
      scene: {
        update: [
          { id: 'cot', label: 'Cotação', meta: '7 pessoas', parts: ['cotação', 'pipeline próprio'] },
          { id: 'ent', label: 'Rastreio e entrega', meta: '8 pessoas', parts: ['rastreio e entrega', 'pipeline próprio'] },
        ],
        add: [
          { id: 'contr', kind: 'ator', label: 'Contratação e cobrança', col: 3, row: 0, meta: '7 pessoas', parts: ['contratação, cobrança', 'pipeline próprio'] },
          { id: 'col', kind: 'ator', label: 'Coleta', col: 1, row: 2, meta: '8 pessoas', parts: ['coleta e comprovante', 'pipeline próprio'] },
        ],
      },
      aprofundar: ['sociotecnico/09-evolucao-da-estrutura-de-times', 'sociotecnico/04-carga-cognitiva-de-times'],
    },
    {
      id: 'plataforma',
      kind: 'decisao',
      short: 'Deploy',
      title: 'Quatro pipelines',
      prompt: 'Os 4 times repetem pipeline, observação e banco, cada um do seu jeito. O que fazer?',
      body: ['Em cada time, uma ou duas pessoas passam metade da semana nisso.'],
      conceitos: [
        {
          id: 'caminho-pavimentado',
          termo: 'Caminho pavimentado',
          texto: 'O jeito pronto, bem documentado e opcional de criar um serviço e pô-lo no ar, com pipeline, observação e banco. É o caminho mais cômodo, não uma obrigação: quem sai dele cuida da alternativa sozinho.',
          formas: ['caminhos pavimentados'],
        },
        {
          id: 'interface-do-time',
          termo: 'Interface do time',
          texto: 'O que um time oferece aos outros, como pedir e em quanto tempo responde, escrito num lugar que todos acham. Troca o "fala com o fulano" por uma porta conhecida.',
          formas: ['interfaces do time', 'interface de cada time'],
        },
      ],
      options: [
        {
          id: 'cada',
          label: 'Cada time escolhe a própria ferramenta de deploy, a que conhece',
          consequence: 'Quatro ferramentas e quatro jeitos de observar. Quem muda de time reaprende tudo, a carga fora do negócio fica em todos, e uma mudança leva 6 dias até o ar.',
          hud: { 'dias-por-mudanca': 6 },
          scene: {
            update: [
              { id: 'cot', state: 'sobrecarga' },
              { id: 'contr', state: 'sobrecarga' },
              { id: 'col', state: 'sobrecarga' },
              { id: 'ent', state: 'sobrecarga' },
            ],
          },
        },
        {
          id: 'plataforma',
          label: 'Juntar quem cuida do pipeline num time de plataforma',
          consequence: 'As 6 pessoas que já cuidavam do pipeline nos 4 times viram a Plataforma. Ela oferece um jeito pronto de criar um serviço e pô-lo no ar, que os times usam sem pedir. Uma mudança chega ao ar em 1 dia, e com 5 times de 6 são 5 × 15 = 75 pares.',
          hud: { 'dias-por-mudanca': 1, 'canais-de-conversa': 75 },
        },
        {
          id: 'comite',
          label: 'Um comitê que aprova cada deploy',
          consequence: 'Os pipelines ficam parecidos, e todo deploy espera a reunião semanal do comitê: 5 dias de espera, 4 dias até o ar.',
          hud: { 'dias-de-espera': 5, 'dias-por-mudanca': 4 },
          scene: { add: [{ id: 'comite', kind: 'pessoas', label: 'Comitê de deploy', col: 2, row: 1, state: 'sobrecarga', meta: 'reunião semanal' }] },
        },
      ],
      recommended: 'plataforma',
      explanation: [
        'Com 4 times repetindo o mesmo trabalho, o time de plataforma passou a valer. Ele oferece um **caminho pavimentado**: o jeito pronto e opcional de criar e pôr um serviço no ar. E publica a sua **interface do time**: o que oferece, como pedir e em quanto tempo responde.',
        'Cada time com sua ferramenta deixa a carga em todos; o comitê põe fila em todo deploy.',
      ],
      diff: [
        { op: '+', text: 'Plataforma: 6 pessoas, caminho pavimentado' },
        { op: '-', text: '4 pipelines próprios' },
      ],
      hud: { 'dias-por-mudanca': 1, 'canais-de-conversa': 75 },
      scene: {
        update: [
          { id: 'cot', meta: '6 pessoas', parts: ['cotação'] },
          { id: 'contr', meta: '6 pessoas', parts: ['contratação, cobrança'] },
          { id: 'col', meta: '6 pessoas', parts: ['coleta e comprovante'] },
          { id: 'ent', meta: '6 pessoas', parts: ['rastreio e entrega'] },
        ],
        add: [{ id: 'plat', kind: 'ator', label: 'Plataforma', col: 2, row: 1, meta: '6 pessoas', parts: ['caminho pavimentado'] }],
        addLinks: [
          { id: 'cot-plat', from: 'cot', to: 'plat', label: 'usa' },
          { id: 'contr-plat', from: 'contr', to: 'plat' },
        ],
        trace: [
          { link: 'cot-plat', kind: 'req', note: 'serviço novo' },
          { link: 'cot-plat', kind: 'res', reverse: true, note: 'no ar em 1 dia' },
        ],
      },
      aprofundar: ['sociotecnico/08-plataforma-interna-como-produto', 'sociotecnico/05-topologias-de-times'],
      objetivo: 3,
    },
    {
      id: 'atalho',
      kind: 'decisao',
      short: 'Atalho',
      title: 'O atalho da Black Friday',
      prompt: 'Na Black Friday, o cálculo de frete foi copiado uma vez por transportadora para caber no prazo. Agora entra a sexta transportadora. O que fazer?',
      body: ['A cópia foi anotada, com data para pagar em janeiro. Com ela, ligar uma transportadora nova custa 8 dias de trabalho, e cada correção no cálculo é feita 5 vezes.'],
      options: [
        {
          id: 'junto',
          label: 'Arrumar o cálculo junto da sexta transportadora',
          consequence: 'A sexta mexe no cálculo, então as cópias viram um cálculo só, com uma tabela por transportadora. Ela entra em 3 semanas, e as próximas custam 3 dias. O resto do atalho vai para o registro, com um gatilho.',
          hud: { 'dias-por-transportadora': 3, 'semanas-ate-valor': 3 },
        },
        {
          id: 'copiar',
          label: 'Mais uma cópia: a sexta é mais uma',
          consequence: 'A sexta entra em 2 semanas, e passam a ser 6 cópias. A próxima custa 10 dias, e uma correção de peso esquecida numa cópia cobra frete errado por um mês.',
          hud: { 'dias-por-transportadora': 10, 'semanas-ate-valor': 2 },
        },
        {
          id: 'reescrever',
          label: 'Parar um mês para reescrever o cálculo de frete inteiro',
          consequence: 'Nada novo por um mês, e a sexta transportadora entra na semana 6, com o contrato dela já assinado.',
          hud: { 'dias-por-transportadora': 3, 'semanas-ate-valor': 6, 'promessa-de-prazo': 2 },
        },
      ],
      recommended: 'junto',
      explanation: [
        'As cópias são débito técnico, e os 8 dias por transportadora, os juros. Paga-se junto da mudança que passa por ali; o que sobra vai para o registro do débito, com gatilho: "a tabela de pesos por transportadora, quando entrar a oitava".',
        'O atalho da Black Friday, anotado e com data, foi débito deliberado: boa escolha, desde que a data de pagar seja respeitada.',
      ],
      diff: [
        { op: '~', text: 'Cálculo de frete: uma cópia, tabela por transportadora' },
        { op: '+', text: 'Registro do débito: pesos, gatilho na 8ª' },
      ],
      hud: { 'dias-por-transportadora': 3, 'semanas-ate-valor': 3 },
      scene: {
        update: [{ id: 'transp', meta: '6 parceiras · 3 dias' }],
        trace: [{ link: 'ent-transp', kind: 'req', note: '6ª transportadora' }],
      },
      aprofundar: ['decisoes-e-documentacao/12-gestao-de-debito-tecnico'],
    },
    {
      id: 'contratar',
      kind: 'decisao',
      short: 'Contrata',
      title: 'Vinte pessoas em três meses',
      prompt: 'O investidor quer chegar a 50 pessoas em 3 meses, antes de abrir para grandes redes: 20 contratações. Como contratar?',
      body: ['Hoje: 5 times de 6 pessoas, com a Plataforma.'],
      conceitos: [
        {
          id: 'gente-nova-atrasa',
          termo: 'Gente nova atrasa no começo',
          texto: 'Pessoas novas levam meses para render e ocupam quem as ensina; em trabalho já atrasado, gente nova atrasa mais. Contrata-se antes do aperto, uma pessoa por vez em cada time, com tutor.',
        },
      ],
      options: [
        {
          id: 'vinte',
          label: 'Os 20 de uma vez, para chegar ao lançamento completos',
          consequence: 'Cada time de 6 recebe 4 pessoas no mesmo mês. Quem conhece o código passa o trimestre explicando, e uma mudança leva 5 dias até o ar até o fim do ano.',
          hud: { 'dias-por-mudanca': 5, 'dias-de-espera': 2 },
          scene: { update: [{ id: 'cot', state: 'sobrecarga', meta: '10 pessoas, 4 novas' }, { id: 'col', state: 'sobrecarga', meta: '10 pessoas, 4 novas' }] },
        },
        {
          id: 'aos-poucos',
          label: 'Uma pessoa por vez em cada time, com tutor',
          consequence: 'Em 3 meses dá uma pessoa nova a cada 3 semanas em cada time, com um tutor, e a mudança passa a levar 1,5 dia até o ar enquanto elas aprendem. Os times que passam de 8 se dividem em dois. Cotação vira Cotação e Grandes clientes; as integrações saem de Rastreio e entrega e ganham um time. Seis times de 7 e a Plataforma com 8: 6 × 21 + 28 = 154 pares, contra 1.225 se todos falassem com todos.',
          hud: { 'canais-de-conversa': 154, 'dias-por-mudanca': 1.5 },
        },
        {
          id: 'novos',
          label: 'Montar três times novos com quem chega',
          consequence: 'Três times sem ninguém que conheça o código nem o plantão: tudo o que fazem espera os times antigos, 4 dias por entrega.',
          hud: { 'dias-de-espera': 4, 'dias-por-mudanca': 3 },
          scene: { add: [{ id: 'novos', kind: 'pessoas', label: 'Times novos', col: 4, row: 2, state: 'sobrecarga', meta: '20 pessoas novas' }] },
        },
      ],
      recommended: 'aos-poucos',
      explanation: [
        '**Gente nova atrasa no começo**: pessoas novas levam meses para render e ocupam quem as ensina. Contratando uma por vez, com tutor e antes do aperto, a rampa não cai em cima do lançamento.',
        'Time novo nasce da divisão de um time que cresceu, com quem já conhece o código, e não vazio. Três times só de gente nova são três filas para os antigos.',
      ],
      diff: [
        { op: '+', text: 'Grandes clientes: nasce de Cotação' },
        { op: '+', text: 'Transportadoras: time próprio das integrações' },
        { op: '~', text: '50 pessoas: 6 times de 7 e a Plataforma com 8' },
      ],
      hud: { 'canais-de-conversa': 154, 'dias-por-mudanca': 1.5 },
      scene: {
        remove: ['lojas', 'transp'],
        update: [
          { id: 'cot', meta: '7 pessoas' },
          { id: 'contr', meta: '7 pessoas' },
          { id: 'col', meta: '7 pessoas' },
          { id: 'ent', meta: '7 pessoas', parts: ['rastreio e entrega'] },
          { id: 'plat', meta: '8 pessoas' },
        ],
        add: [
          { id: 'grandes', kind: 'ator', label: 'Grandes clientes', col: 0, row: 1, meta: '7 pessoas', parts: ['redes de lojas'] },
          { id: 'tint', kind: 'ator', label: 'Transportadoras', col: 4, row: 1, meta: '7 pessoas', parts: ['integrações e frete'] },
        ],
        addLinks: [
          { id: 'grandes-plat', from: 'grandes', to: 'plat' },
          { id: 'tint-plat', from: 'tint', to: 'plat' },
        ],
      },
      aprofundar: ['sociotecnico/09-evolucao-da-estrutura-de-times', 'sociotecnico/16-onboarding-de-desenvolvedores'],
      objetivo: 3,
    },
    {
      id: 'decidir',
      kind: 'decisao',
      short: 'Decidir',
      title: '50 pessoas: quem decide?',
      prompt: 'O intermediário de mensagens que os 7 times usam precisa ser trocado, e cada time tem uma opinião. Como decidir?',
      body: ['Trocar o intermediário mexe em todos os serviços e não se desfaz num dia.'],
      options: [
        {
          id: 'comite',
          label: 'Um comitê de arquitetura que aprova as mudanças dos times',
          consequence: 'A troca é decidida em 4 semanas, e toda mudança pequena também passa a esperar o comitê: 5 dias de espera por entrega.',
          hud: { 'semanas-por-decisao': 4, 'dias-de-espera': 5 },
        },
        {
          id: 'votar',
          label: 'Votação entre os 7 times, um voto por time',
          consequence: 'Ganha o que a maioria já conhece. A Plataforma, que vai operar a troca, perde a votação, e o assunto volta em 3 meses.',
          hud: { 'semanas-por-decisao': 1.5 },
          scene: { update: [{ id: 'plat', state: 'sobrecarga', meta: 'perdeu a votação' }] },
        },
        {
          id: 'proposta',
          label: 'Proposta escrita, uma semana de consulta e um registro',
          consequence: 'A Plataforma, que vai fazer a troca, escreve o documento de design, ouve os 6 times por uma semana e decide. A escolha, o porquê e quem discordou vão para um registro de decisão de arquitetura.',
          hud: { 'semanas-por-decisao': 1 },
        },
      ],
      recommended: 'proposta',
      explanation: [
        'Processo de aconselhamento: quem vai fazer decide, depois de ouvir quem é afetado, e quem decide tem nome. Como a troca é porta de mão única, o rigor pelo custo de reverter pede documento, consulta e registro.',
        'O comitê põe fila no que é pequeno; a votação dá a decisão a quem não vai operar.',
      ],
      diff: [{ op: '+', text: 'Registro de decisão: troca do intermediário' }],
      hud: { 'semanas-por-decisao': 1 },
      scene: { update: [{ id: 'plat', meta: 'decide a troca' }] },
      aprofundar: ['decisoes-e-documentacao/02-processo-de-decisao-e-governanca-de-arquitetura', 'decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura'],
      objetivo: 4,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um hospital tinha uma pessoa de TI, que fazia tudo: escala de plantão, prontuário e computadores. Agora terá 12 pessoas. Como organizar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'junto',
          label: 'Um time de 12, com uma reunião diária',
          consequence: '66 pares de conversa e uma reunião longa, com escala e prontuário misturados.',
          hud: {},
        },
        {
          id: 'jornadas',
          label: 'Dois times, escala e prontuário, crescendo aos poucos',
          consequence: 'Isso: um time para a escala e um para o prontuário, de 6 cada (15 + 15 = 30 pares), crescendo uma pessoa por vez; os computadores ficam com um suporte de fora.',
          hud: {},
        },
        {
          id: 'camadas',
          label: 'Um time de telas, um de servidores e um de banco de dados',
          consequence: 'Toda mudança na escala atravessa três times.',
          hud: {},
        },
      ],
      recommended: 'jornadas',
      explanation: ['Times pela jornada de quem usa, de tamanho que cabe numa conversa, crescendo aos poucos. O que não é do negócio vai para quem o serve pronto.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Dez vezes maior, sem esperar um mês',
      body: [
        'A Rota Sul cresceu de 5 para 50 pessoas sem virar aquela empresa. Descobriu a prova de entrega antes de construir o app pedido, entregou em fatias, prometeu prazo com chance e mediu fretes contratados, e não cotações.',
        'Os times seguiram a jornada do frete, com os módulos na mesma linha; a Plataforma chegou quando quatro times repetiam o mesmo trabalho e oferece um **caminho pavimentado** com uma **interface do time** clara. **Gente nova atrasa no começo**, então as contratações vieram uma por vez. O atalho foi pago junto da mudança, e a troca do intermediário teve dono, consulta e registro.',
        'Ficam para depois, cada um com o seu gatilho: um time de dados, quando três times pedirem o mesmo relatório; e dividir de vez o monolito, quando um módulo tiver motivo medido para sair.',
      ],
      callout: { tone: 'ideia', text: 'Times pequenos, donos claros, decisões escritas: é isso que deixa crescer sem parar.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
