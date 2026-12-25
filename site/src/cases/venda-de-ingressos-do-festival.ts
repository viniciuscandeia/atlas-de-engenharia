import type { Case, MetricDef } from './types';
import { metricasFalhas } from './licoes-falhas';

// Caso que fecha o módulo 11. Roteiro em docs/planejamento/modulos/11-aguentar-falhas.md.
// O festival de música da cidade: 10 mil ingressos de pista, 100 mil pessoas às 10h de sábado.
// Chegadas: 100.000 ÷ 60 s ≈ 1.667 por segundo. Sem fila, quem espera recarrega a cada ≈30 s: 100.000 ÷ 30 ≈ 3.333 por segundo.
// Site: 5 instâncias × 50 vagas = 250 vagas; ≈200 pedidos por segundo cada, 1.000 no total; meta de 60% = 600.
// Compra: ≈4 min (240 s) e ≈30 pedidos, 0,125 pedido por segundo por pessoa: 600 ÷ 0,125 = 4.800 comprando,
// e 4.800 ÷ 240 = 20 admitidos por segundo. 10.000 ÷ 2 = 5.000 compras; metade dos admitidos compra: 10.000 admitidos,
// 10.000 ÷ 20 = 500 s ≈ 8 min para esgotar; ≈10 compras (e pagamentos, e e-mails) por segundo.
// Gravações: 20 × 2 tentativas de segurar + 10 confirmações ≈ 50 por segundo.
// Parceiro lento a 30 s: 10 × 30 = 300 vagas pedidas, de 250; prazo de 3 s: 30.
// E-mail lento a 60 s: 10 × 60 = 600 vagas, mais que as 250 (ou 500, com o dobro de instâncias).
// Conexões: 5 × 30 do site + 5 do trabalhador = 155, num banco que aceita 300.
// Contagens por minuto, posições e pessoas esperando são estimativas para comparar opções.

const F = metricasFalhas;

const M = {
  aMais: { id: 'a-mais', curto: 'A mais', label: 'Ingressos vendidos além dos 10 mil', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  noSite: { id: 'no-site', curto: 'No site', label: 'Pedidos por segundo que chegam ao site de vendas', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'atividade' },
  robos: { id: 'robos', curto: 'Robôs', label: 'Primeiras posições da fila que vão para robôs', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'alvo' },
  p99Compra: { id: 'p99-compra', curto: 'Compra', label: 'Latência p99 da compra', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  perdidas: { id: 'compras-perdidas', curto: 'Perdidas', label: 'Compras perdidas no meio, por minuto', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'moedas' },
  aToa: { id: 'esperando-a-toa', curto: 'À toa', label: 'Pessoas ainda esperando 10 min depois de esgotar', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
} satisfies Record<string, MetricDef>;

export const vendaDeIngressosDoFestival = {
  id: 'venda-de-ingressos-do-festival',
  locale: 'pt-br',
  title: 'Venda de ingressos do festival',
  summary: 'Cem mil pessoas querendo dez mil ingressos no mesmo minuto.',
  minutes: 35,
  formato: 'caso',
  modulo: '11-aguentar-falhas',
  objetivos: [
    'Receber cem mil pessoas sem derrubar o site',
    'Vender exatamente os 10 mil ingressos, nenhum a mais',
    'Aguentar parceiro lento, parte fora e recursos disputados no minuto da venda',
    'Dizer na hora a quem não vai conseguir',
  ],
  premises: [
    { id: 'P1', text: 'O festival de música da cidade tem 10 mil ingressos de pista, sem lugar marcado. As vendas abrem sábado às 10h, e cada pessoa compra até 2.' },
    { id: 'P2', text: 'O site de vendas roda em 5 instâncias, com 50 vagas de atendimento cada, e atende bem até ≈200 pedidos por segundo por instância. Ele chama o banco de ingressos e o parceiro de pagamento, que também faz o antifraude.' },
    { id: 'P3', text: 'Uma compra leva ≈4 min e ≈30 pedidos: escolher, segurar, pagar e receber o ingresso por e-mail.' },
  ],
  metrics: [F.fora, M.aMais, M.noSite, M.robos, M.p99Compra, F.presas, F.achados, M.perdidas, M.aToa],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Cem mil no mesmo minuto',
      body: [
        'A produtora pede: "Esperamos 100 mil pessoas no mesmo minuto. No ano passado, o site caiu em 2 minutos e ficou 50 minutos fora, vendemos 600 ingressos a mais do que havia, e o atendimento passou um mês devolvendo dinheiro. Depois que esgotou, ninguém avisou: milhares ficaram esperando a tarde toda."',
        'As contas: 100.000 ÷ 60 s ≈ **1.667 chegadas por segundo**. Sem fila, quem espera recarrega a página a cada ≈30 s: 100.000 ÷ 30 ≈ **3.333 pedidos por segundo** a mais. São ≈5.000 por segundo, para um site que atende bem ≈1.000.',
        'São 10.000 ingressos, até 2 por pessoa: no mínimo 5.000 compras. Noventa mil pessoas não vão conseguir, e o site precisa dizer isso.',
      ],
      diff: [
        { op: '+', text: '100 mil pessoas, 10 mil ingressos' },
        { op: '+', text: '≈5.000 pedidos por segundo, para ≈1.000' },
      ],
      hud: { fora: 50, 'a-mais': 600, 'no-site': 5000, robos: null, 'p99-compra': null, presas: null, achados: 0, 'compras-perdidas': null, 'esperando-a-toa': 90000 },
      hudTargets: { fora: 0, 'a-mais': 0, 'no-site': 600, robos: 5, 'esperando-a-toa': 5000 },
      scene: {
        add: [
          { id: 'publico', kind: 'pessoas', label: 'Público', col: 0, row: 1, meta: '100 mil às 10h' },
          { id: 'site', kind: 'servico', label: 'Site de vendas', col: 2, row: 1, state: 'falha', meta: '5 instâncias' },
          { id: 'parceiro', kind: 'externo', label: 'Parceiro de pagamento', col: 3, row: 0, parts: ['pagamento', 'antifraude'] },
          { id: 'ingressos', kind: 'banco', label: 'Banco de ingressos', col: 3, row: 2, meta: '10 mil' },
        ],
        addLinks: [
          { id: 'publico-site', from: 'publico', to: 'site' },
          { id: 'site-parceiro', from: 'site', to: 'parceiro' },
          { id: 'site-ingressos', from: 'site', to: 'ingressos' },
        ],
        trace: [
          { link: 'publico-site', kind: 'req', note: '≈5.000 por segundo' },
          { link: 'site-ingressos', kind: 'req' },
          { link: 'publico-site', kind: 'falha', reverse: true, note: 'caiu em 2 min' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/12-load-shedding', 'sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra do Checkout de loja pequena?',
      prompt: 'Depois de o cartão aprovar, o ingresso ainda pode não ser confirmado: o prazo para pagar venceu, por exemplo. Como cobrar?',
      body: ['Uma pergunta de um módulo anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'na-hora',
          label: 'Cobrar na hora e devolver o dinheiro se der errado',
          consequence: 'Foi o ano passado: 600 devoluções, cada uma com taxa e um cliente irritado.',
          hud: {},
        },
        {
          id: 'segurar',
          label: 'Segurar o valor; cobrar com o ingresso confirmado',
          consequence: 'Isso: é o pagamento em duas etapas. Se o ingresso não se confirma, o valor é solto, sem reembolso.',
          hud: {},
        },
        {
          id: 'depois',
          label: 'Cobrar só depois do festival, para não ter erro',
          consequence: 'O festival entrega ingresso para quem talvez nunca pague, e a autorização do cartão vence antes disso.',
          hud: {},
        },
      ],
      recommended: 'segurar',
      explanation: ['O cartão fica segurado até o ingresso ser confirmado, e só então é cobrado. Antes de pagar, porém, é preciso entrar no site, e 100 mil querem entrar ao mesmo tempo.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'fila',
      kind: 'decisao',
      short: 'Entrada',
      title: 'Como receber todo mundo?',
      prompt: 'Às 10h, 100 mil pessoas chegam em 1 minuto, para um site que atende bem ≈1.000 pedidos por segundo. Como receber todas?',
      body: ['O painel mostra o tempo fora do ar, os ingressos vendidos além dos 10 mil, os pedidos por segundo que chegam ao site, as compras perdidas no meio e as pessoas ainda esperando 10 minutos depois de esgotar.'],
      options: [
        {
          id: 'todos',
          label: 'Deixar todos entrarem e subir para 20 instâncias',
          consequence: 'As instâncias aguentam, mas o banco de ingressos não cresce junto: recebe tudo e cai em 2 minutos, como no ano passado.',
          hud: { fora: 50, 'no-site': 5000 },
          scene: { update: [{ id: 'site', meta: '20 instâncias' }, { id: 'ingressos', state: 'falha' }] },
        },
        {
          id: 'fila-20',
          label: 'Fila de espera, deixando entrar 20 pessoas por segundo',
          consequence: 'A fila recebe todos, dá a posição e deixa entrar 20 por segundo. Dentro, ≈4.800 pessoas compram ao mesmo tempo, com 600 pedidos por segundo. Em ≈8 minutos, 10 mil pessoas entraram, e os ingressos acabaram.',
          hud: { fora: 0, 'no-site': 600, 'compras-perdidas': 0 },
        },
        {
          id: 'acaso',
          label: 'Recusar ao acaso o que passar de 600 pedidos por segundo',
          consequence: 'O site fica de pé, mas recusa 9 de cada 10 pedidos em qualquer passo: quem chegou à tela do cartão é jogado fora e recomeça. ≈400 compras perdidas no meio por minuto.',
          hud: { fora: 0, 'no-site': 600, 'compras-perdidas': 400 },
          scene: { update: [{ id: 'site', state: 'ok', meta: 'recusa 9 de 10' }] },
        },
      ],
      recommended: 'fila-20',
      explanation: [
        'É a fila de espera, com o ritmo de admissão da conta: a 60% de 1.000, o site atende 600 pedidos por segundo; cada pessoa faz 30 pedidos em 240 s, 0,125 por segundo; cabem 600 ÷ 0,125 = 4.800 comprando, e entram 4.800 ÷ 240 = **20 por segundo**. Se metade dos que entram compra 2 ingressos, 10 mil entradas esgotam os ingressos em 10.000 ÷ 20 = 500 s.',
        'A página da fila sai da borda, a CDN do módulo 4. Cada pessoa guarda o seu número de chegada, e a borda publica só "entrando agora até o número 12.400", renovado a cada 5 s: os 3.333 pedidos por segundo de quem espera nunca chegam ao site.',
      ],
      diff: [
        { op: '+', text: 'Fila de espera: 20 por segundo' },
        { op: '+', text: 'Página da fila servida pela borda' },
      ],
      hud: { fora: 0, 'no-site': 600, 'compras-perdidas': 0 },
      scene: {
        removeLinks: ['publico-site'],
        add: [
          { id: 'fila', kind: 'fila', label: 'Fila de espera', col: 1, row: 1, meta: '20 por segundo' },
          { id: 'borda', kind: 'cache', label: 'Borda (CDN)', col: 1, row: 2, meta: 'até o nº 12.400' },
        ],
        addLinks: [
          { id: 'publico-fila', from: 'publico', to: 'fila' },
          { id: 'publico-borda', from: 'publico', to: 'borda', label: 'quem entra?' },
          { id: 'fila-site', from: 'fila', to: 'site' },
        ],
        update: [{ id: 'site', state: 'ok', meta: '600 por segundo' }],
        trace: [
          { link: 'publico-fila', kind: 'fila', note: 'nº 37.120' },
          { link: 'publico-borda', kind: 'hit', note: 'a cada 5 s' },
          { link: 'fila-site', kind: 'req', note: '20 por segundo' },
          { link: 'site-ingressos', kind: 'req' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/12-load-shedding'],
      objetivo: 0,
    },
    {
      id: 'ordem',
      kind: 'decisao',
      short: 'Ordem',
      title: 'Quem fica na frente?',
      prompt: 'Se a página da fila abrir às 9h, às 10h uns 60 mil já estarão nela, e alguns robôs também. Em que ordem elas entram?',
      body: ['O painel passa a mostrar quantas das primeiras posições da fila vão para robôs.'],
      conceitos: [
        {
          id: 'posicao-sorteada',
          termo: 'Posição sorteada na abertura',
          texto: 'Quem chega antes da abertura recebe um lugar sorteado na fila, não pela hora em que chegou; quem chega depois vai para o fim, por ordem de chegada. Chegar antes não dá vantagem, e ser mais rápido também não.',
          formas: ['posição sorteada', 'posições sorteadas'],
        },
      ],
      options: [
        {
          id: 'chegada',
          label: 'Pela hora em que cada um chegou, desde as 9h da manhã',
          consequence: 'Os robôs chegam às 9h00min00s, e quem deixou a página aberta desde cedo ganha. ≈30% das primeiras posições vão para robôs, e quem chegou às 9h59 fica atrás de dezenas de milhares.',
          hud: { robos: 30 },
        },
        {
          id: 'dez-horas',
          label: 'Abrir a página da fila só às 10h em ponto, para todo mundo',
          consequence: 'Os 100 mil apertam no mesmo segundo, e quem tem a conexão mais rápida ganha: os robôs. ≈30% das primeiras posições, e a borda recebe 100 mil pedidos em 1 s.',
          hud: { robos: 30 },
          scene: { update: [{ id: 'borda', state: 'sobrecarga', meta: '100 mil em 1 s' }] },
        },
        {
          id: 'sorteio',
          label: 'Sortear quem chegou até as 10h; os outros, por chegada',
          consequence: 'Às 10h, os 60 mil presentes recebem posições sorteadas; quem chega depois vai para o fim, na ordem. Os robôs ficam na proporção de quantos são, ≈3%.',
          hud: { robos: 3 },
        },
      ],
      recommended: 'sorteio',
      explanation: [
        'A **posição sorteada na abertura** tira a vantagem de chegar antes e de ser rápido. Robôs ainda entram, mas na proporção de quantos são, não da velocidade.',
        'Frear quem entra mil vezes com a mesma conta é o limite por cliente do módulo 8: cada conta tem um número na fila, e cada compra, no máximo 2 ingressos.',
      ],
      diff: [{ op: '+', text: 'Até as 10h: posição sorteada' }],
      hud: { robos: 3 },
      scene: { update: [{ id: 'fila', meta: 'sorteio às 10h' }] },
      aprofundar: ['sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos'],
      objetivo: 0,
    },
    {
      id: 'de-novo',
      kind: 'solucao',
      short: 'De novo',
      title: 'O botão "tentar de novo"',
      body: [
        'Dentro, 4.800 pessoas compram ao mesmo tempo. No ano passado, o app repetia na hora, 5 vezes, cada pedido que falhava, e o site repetia de novo cada chamada ao banco: um tropeço de 2 s virava uma tempestade de retentativas.',
        'Agora só o app tenta de novo, com pausa que cresce e pausa sorteada, e um orçamento de retentativas de 10%. O botão "comprar" ignora novos toques enquanto espera e manda sempre a mesma chave de idempotência (módulo 7): apertar duas vezes não vira duas compras.',
      ],
      diff: [
        { op: '~', text: 'Só o app repete: pausa sorteada, teto de 10%' },
        { op: '+', text: 'Comprar: mesma chave de idempotência' },
      ],
      hud: {},
      scene: {
        trace: [
          { link: 'fila-site', kind: 'req', note: 'comprar' },
          { link: 'fila-site', kind: 'falha', reverse: true, note: 'erro' },
          { link: 'fila-site', kind: 'req', note: 'mesma chave' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/05-retentativas-backoff-e-jitter'],
      objetivo: 0,
    },
    {
      id: 'restam',
      kind: 'decisao',
      short: 'Restam',
      title: 'Quantos ingressos restam?',
      prompt: 'Todo mundo na fila quer ver quantos ingressos ainda restam. De onde sai esse número?',
      body: ['O painel passa a mostrar a latência p99 da compra.'],
      conceitos: [
        {
          id: 'disponibilidade-na-borda',
          termo: 'Disponibilidade servida pela borda',
          texto: 'O número de ingressos que restam é contado uma vez por segundo e publicado na borda, de onde as páginas o leem. O banco responde 1 consulta por segundo, não uma por pessoa. O número pode estar 1 s atrasado; quem decide de verdade é a compra.',
          formas: ['disponibilidade na borda'],
        },
      ],
      options: [
        {
          id: 'banco',
          label: 'Cada página pergunta ao banco a cada 30 s',
          consequence: 'São 3.333 contagens por segundo no banco que grava as compras, cada uma contando 10 mil linhas. O banco fica lento justo na hora de vender.',
          hud: { 'no-site': 3933, 'p99-compra': 1500 },
          scene: { update: [{ id: 'ingressos', state: 'sobrecarga', meta: '3.333 contagens/s' }] },
        },
        {
          id: 'borda',
          label: 'Uma contagem por segundo, publicada na borda',
          consequence: 'O site conta uma vez por segundo e publica "restam 7.412" na borda. As páginas leem de lá; o banco nem sente.',
          hud: { 'no-site': 600, 'p99-compra': 400 },
        },
        {
          id: 'contador',
          label: 'Um contador "restam 10.000" que cada compra diminui',
          consequence: 'Toda compra muda a mesma linha e espera a vez dela (bloqueio de linha, módulo 3): as compras andam uma atrás da outra, e o p99 vai a ≈2 s.',
          hud: { 'no-site': 600, 'p99-compra': 2000 },
          scene: { update: [{ id: 'ingressos', meta: 'linha disputada' }] },
        },
      ],
      recommended: 'borda',
      explanation: [
        'A **disponibilidade servida pela borda** custa 1 consulta por segundo ao banco, e não 3.333. O número na tela pode estar até 1 s atrasado: quem decide se ainda há ingresso é a compra, no banco.',
        'Por isso o banco guarda uma linha por ingresso, e a compra pega "dois livres quaisquer", em vez de um contador que todos disputam.',
      ],
      diff: [
        { op: '+', text: '"Restam": contado 1 vez por segundo, na borda' },
        { op: '+', text: 'Banco: uma linha por ingresso' },
      ],
      hud: { 'no-site': 600, 'p99-compra': 400 },
      scene: {
        addLinks: [{ id: 'site-borda', from: 'site', to: 'borda', label: 'restam' }],
        update: [{ id: 'ingressos', meta: 'uma linha cada' }],
        trace: [
          { link: 'site-ingressos', kind: 'req', note: '1 contagem por s' },
          { link: 'site-borda', kind: 'req', note: 'restam 7.412' },
          { link: 'publico-borda', kind: 'hit', note: 'restam 7.412' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos'],
      objetivo: 1,
    },
    {
      id: 'segurar',
      kind: 'decisao',
      short: 'Segurar',
      title: 'Até 6 minutos para pagar',
      prompt: 'A pessoa escolhe 2 ingressos e vai pagar, o que leva até 6 min no Pix pelo app do banco. Como evitar os 600 ingressos a mais do ano passado?',
      body: ['O painel mostra os ingressos vendidos além dos 10 mil e a latência p99 da compra.'],
      options: [
        {
          id: 'fim',
          label: 'Marcar os ingressos só quando o pagamento terminar',
          consequence: 'É o ano passado: quem confere "tem ingresso?" ao escolher e grava ao pagar deixa outros passarem no meio. 600 ingressos a mais.',
          hud: { 'a-mais': 600 },
          scene: { update: [{ id: 'ingressos', state: 'falha', meta: 'marca no fim' }] },
        },
        {
          id: 'segurar-8',
          label: 'Segurar 2 ingressos livres por 8 min, até o pagamento',
          consequence: 'Ao escolher, a pessoa leva 2 ingressos livres, seguros por 8 min. Quem chega depois pega outros. O pagamento confirma; quem desiste ou some devolve os 2 ao fim do prazo.',
          hud: { 'a-mais': 0 },
        },
        {
          id: 'travar',
          label: 'Travar as linhas dos ingressos até o pagamento terminar',
          consequence: 'Ninguém vende a mais, mas cada compra segura duas travas e uma conexão por até 6 min: o pool do site acaba em segundos, e a compra espera minutos.',
          hud: { 'a-mais': 0, 'p99-compra': 360000 },
          scene: { update: [{ id: 'site', state: 'falha', meta: 'pool esgotado' }] },
        },
        {
          id: 'sem-prazo',
          label: 'Segurar até a pessoa pagar ou desistir',
          consequence: 'Ninguém vende a mais, mas quem fecha a página não desiste: some. ≈1.500 ingressos ficam presos, e o festival "esgota" com ingresso sobrando.',
          hud: { 'a-mais': 0 },
          scene: { update: [{ id: 'ingressos', meta: '1.500 presos' }] },
        },
      ],
      recommended: 'segurar-8',
      explanation: [
        'É a reserva com prazo, com o prazo conferido na própria gravação: "marca 2 ingressos livres, ou com prazo vencido, para esta pessoa até 10h14". Com a chave de idempotência da compra, apertar duas vezes não segura 4.',
        'A confirmação também é condicional: só vale se os ingressos ainda forem dessa pessoa. O cartão fica segurado e só é cobrado com a confirmação; se o prazo venceu, o valor segurado é solto, sem reembolso. Um Pix que chega depois do prazo, com os ingressos já de outra pessoa, é pagamento tardio (módulo 7): vira reembolso, que é raro porque o prazo tem folga. Oito minutos são os 6 do pagamento, com folga.',
      ],
      diff: [
        { op: '+', text: 'Ao escolher: 2 ingressos seguros por 8 min' },
        { op: '+', text: 'Confirmar só se ainda for seu' },
      ],
      hud: { 'a-mais': 0 },
      scene: {
        update: [{ id: 'ingressos', state: 'ok', meta: 'seguros por 8 min' }],
        trace: [
          { link: 'fila-site', kind: 'req', note: 'escolher 2' },
          { link: 'site-ingressos', kind: 'req', note: 'segura até 10h14' },
          { link: 'site-parceiro', kind: 'req', note: 'autoriza' },
          { link: 'site-ingressos', kind: 'req', note: 'se ainda é seu' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos'],
      objetivo: 1,
    },
    {
      id: 'ensaio',
      kind: 'decisao',
      short: 'Ensaio',
      title: 'O ensaio uma semana antes',
      prompt: 'Faltam 7 dias para a venda. Como ensaiar a abertura?',
      body: ['O painel passa a mostrar os problemas achados antes do dia.'],
      options: [
        {
          id: 'rampa',
          label: 'Subir devagar por 1 h, com 300 usuários que esperam cada resposta',
          consequence: 'Quando o site fica lento, os 300 pedem mais devagar, e a carga cai junto. Acha 1 problema; os outros aparecem no sábado: ≈20 min fora do ar.',
          hud: { achados: 1, fora: 20 },
        },
        {
          id: 'degrau',
          label: 'De 0 a 2.000 pedidos por segundo em 10 s, sem esperar respostas',
          consequence: 'Em 20 minutos, três problemas: o pool de conexões do site esgota em 450 pedidos por segundo, antes da CPU; acima de 8 pagamentos por segundo, o parceiro passa de 200 ms para 30 s; e o e-mail do ingresso prende vagas da compra quando o provedor fica lento.',
          hud: { achados: 3, fora: 0 },
        },
        {
          id: 'equipe',
          label: 'Pedir às 50 pessoas da produtora para comprar juntas',
          consequence: '50 pessoas são 1 em 2.000 do sábado: tudo passa, nada é achado, e o site cai no dia. ≈40 min fora do ar.',
          hud: { achados: 0, fora: 40 },
        },
        {
          id: 'nada',
          label: 'Não ensaiar; a fila de espera já protege o site',
          consequence: 'A fila protege a entrada, mas ninguém mediu se os 600 de dentro são 600 mesmo: o pool esgota em 450, e a compra trava às 10h03. ≈30 min fora do ar.',
          hud: { achados: 0, fora: 30 },
        },
      ],
      recommended: 'degrau',
      explanation: [
        'De 0 a 2.000 por segundo em 10 s: as ≈1.667 chegadas por segundo da abertura, com folga. É o teste de pico, com chegadas que não esperam resposta: 2.000 por segundo, ande o site rápido ou devagar, como as pessoas de verdade. O critério de aprovação foi escrito antes: p99 da compra abaixo de 1 s e nenhum ingresso a mais.',
        'Os três achados viram os próximos passos: o parceiro lento, as vagas do e-mail e as conexões.',
      ],
      diff: [{ op: '+', text: 'Ensaio: 3 problemas achados' }],
      hud: { achados: 3, fora: 0 },
      scene: {
        update: [{ id: 'site', state: 'sobrecarga', meta: 'pool: 450/s' }],
        trace: [
          { link: 'publico-fila', kind: 'req', note: '0 → 2.000 em 10 s' },
          { link: 'fila-site', kind: 'req' },
          { link: 'site-parceiro', kind: 'req', note: '30 s' },
        ],
      },
      aprofundar: ['testes-e-qualidade/21-testes-de-carga'],
      objetivo: 2,
    },
    {
      id: 'pagamento',
      kind: 'decisao',
      short: 'Pagar',
      title: 'O parceiro lento',
      prompt: 'Com 10 pagamentos por segundo, o parceiro passou de 200 ms para 30 s, sem dar erro. Ele promete melhorar, sem garantia. O que o site faz?',
      body: ['O painel passa a mostrar as vagas de atendimento presas esperando o parceiro, das 250 que o site tem.'],
      options: [
        {
          id: 'esperar',
          label: 'Esperar o quanto o parceiro levar, para não perder venda',
          consequence: 'São 10 × 30 = 300 vagas pedidas, de 250: em 25 s, todas presas, e até a fila para de andar. É a falha em cascata: ≈30 min fora do ar.',
          hud: { presas: 250, fora: 30 },
          scene: { update: [{ id: 'site', state: 'falha', meta: '250 de 250 vagas' }] },
        },
        {
          id: 'prazo-3',
          label: 'Prazo de 3 s; pagamento sem resposta vai para verificação',
          consequence: 'Cada pagamento lento solta a vaga em 3 s: 10 × 3 = 30 vagas presas, e sobram 220. A tela diz "pagamento em verificação", e os ingressos seguem seguros pelos 8 min.',
          hud: { presas: 30, fora: 0 },
        },
        {
          id: 'reiniciar',
          label: 'Reiniciar a instância que parar de responder à verificação',
          consequence: 'Cada instância que volta recebe toda a espera e cai de novo: uma falha que se sustenta, ≈45 min fora do ar.',
          hud: { presas: 250, fora: 45 },
          scene: { update: [{ id: 'site', state: 'falha', meta: 'reiniciando' }] },
        },
      ],
      recommended: 'prazo-3',
      explanation: [
        'Lento é pior que fora, e a conta dos pedidos em voo diz quanto: 300 vagas com 30 s, 30 com 3 s.',
        'O pagamento que estourou o prazo tem resultado desconhecido (módulo 7). O site consulta o parceiro depois: se aprovou, confirma os ingressos; se o prazo de 8 min vencer antes, o valor segurado do cartão é solto, e um Pix que chegue depois vira reembolso.',
      ],
      diff: [{ op: '+', text: 'Prazo de 3 s no parceiro; depois, consultar' }],
      hud: { presas: 30, fora: 0 },
      scene: {
        update: [
          { id: 'site', state: 'ok', meta: '30 no parceiro' },
          { id: 'parceiro', meta: 'prazo: 3 s' },
        ],
        trace: [
          { link: 'site-parceiro', kind: 'req', note: 'prazo: 3 s' },
          { link: 'site-parceiro', kind: 'falha', reverse: true, note: 'desiste' },
          { link: 'fila-site', kind: 'res', reverse: true, note: 'em verificação' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade', 'resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos'],
      objetivo: 2,
    },
    {
      id: 'vagas',
      kind: 'decisao',
      short: 'E-mail',
      title: 'O e-mail lento do ensaio',
      prompt: 'No ensaio, o provedor de e-mail ficou lento, até 60 s, e o envio do ingresso, feito dentro da compra, prendeu vagas. A página do line-up também usa as 250 vagas. O que fazer?',
      body: ['O painel mostra as compras perdidas no meio por minuto e a latência p99 da compra.'],
      options: [
        {
          id: 'mais',
          label: 'Mais instâncias, para sobrar vaga mesmo com o e-mail lento',
          consequence: 'Com 10 instâncias, são 500 vagas; o e-mail lento pede 10 × 60 = 600. Enchem do mesmo jeito: ≈400 compras perdidas por minuto.',
          hud: { 'compras-perdidas': 400, 'p99-compra': 400 },
          scene: { update: [{ id: 'site', meta: '500 de 500 vagas' }] },
        },
        {
          id: 'separar',
          label: 'E-mail por fila de tarefas e 20 vagas só para o line-up',
          consequence: 'A compra grava "mandar ingresso" na caixa de saída, na mesma transação da confirmação (módulo 7), e termina; o retransmissor põe a tarefa na fila, e um trabalhador manda o e-mail no ritmo do provedor. O line-up não passa de 20 vagas. A compra não espera nenhum dos dois.',
          hud: { 'compras-perdidas': 0, 'p99-compra': 400 },
        },
        {
          id: 'prazo',
          label: 'Mandar o e-mail na compra, com prazo de 2 s',
          consequence: 'A compra espera até 2 s a mais, e o e-mail que estoura o prazo não sai: o ingresso some da caixa de quem pagou.',
          hud: { 'compras-perdidas': 0, 'p99-compra': 2400 },
        },
      ],
      recommended: 'separar',
      explanation: [
        'São anteparas: o e-mail sai da compra pela caixa de saída e vai para a fila de tarefas do módulo 4, com trabalhador próprio, e o line-up, que não é crítico, ganha um compartimento de 20 vagas. As outras 230 ficam guardadas para a compra.',
      ],
      diff: [
        { op: '+', text: 'E-mail do ingresso: fila de tarefas e trabalhador' },
        { op: '+', text: 'Line-up: até 20 vagas' },
      ],
      hud: { 'compras-perdidas': 0, 'p99-compra': 400 },
      scene: {
        add: [
          { id: 'lineup', kind: 'servico', label: 'Line-up', col: 1, row: 0, meta: '20 vagas' },
          { id: 'tarefas', kind: 'fila', label: 'Fila de tarefas', col: 4, row: 1 },
          { id: 'trabalhador', kind: 'servico', label: 'E-mail e PDF', col: 4, row: 2, meta: 'no ritmo do e-mail' },
        ],
        addLinks: [
          { id: 'site-lineup', from: 'site', to: 'lineup' },
          { id: 'site-tarefas', from: 'site', to: 'tarefas', label: 'mandar ingresso' },
          { id: 'tarefas-trabalhador', from: 'tarefas', to: 'trabalhador' },
        ],
        update: [{ id: 'site', state: 'ok', meta: '230 para a compra' }],
        trace: [
          { link: 'site-tarefas', kind: 'fila', note: 'mandar ingresso' },
          { link: 'tarefas-trabalhador', kind: 'fila' },
          { link: 'fila-site', kind: 'res', reverse: true, note: 'comprado' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos'],
      objetivo: 2,
    },
    {
      id: 'conexoes',
      kind: 'tradeoff',
      short: 'Conexões',
      title: 'O PDF e o relatório disputam o banco',
      body: [
        'O terceiro achado do ensaio: o pool esgotava em 450 pedidos por segundo. O PDF do ingresso era desenhado dentro do site, com a conexão aberta, 2 s cada; e o relatório "vendas ao vivo" da produtora contava as vendas no banco a cada 5 s, com uma consulta pesada.',
        'Agora o trabalhador lê os dados do ingresso, devolve a conexão e só então desenha o PDF, com um pool próprio de 5 conexões. O relatório lê o "restam" que já está na borda. A compra espera no máximo 1 s por uma conexão. A conta das conexões fecha: 5 × 30 do site + 5 do trabalhador = 155, num banco que aceita 300. Os 300 são o teto, não o alvo: quem diz se 155 rendem é o ensaio. No novo, o pool só esgota acima de 1.000 pedidos por segundo: os 600 voltam a ser 60%.',
      ],
      diff: [
        { op: '~', text: 'PDF no trabalhador, com pool de 5' },
        { op: '~', text: 'Relatório lê da borda' },
        { op: '+', text: 'Compra: espera 1 s por conexão' },
      ],
      hud: {},
      scene: {
        addLinks: [{ id: 'trabalhador-ingressos', from: 'trabalhador', to: 'ingressos', label: 'pool de 5' }],
        update: [{ id: 'trabalhador', meta: 'PDF fora do site' }],
        trace: [
          { link: 'trabalhador-ingressos', kind: 'req', note: 'lê e devolve' },
          { link: 'site-ingressos', kind: 'req', note: '1 s por conexão' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/08-bulkhead-e-isolamento-de-recursos'],
      objetivo: 2,
    },
    {
      id: 'lineup',
      kind: 'decisao',
      short: 'Line-up',
      title: 'O line-up cai no minuto da venda',
      prompt: '10h02: o line-up e o "quem vai", que mostra os amigos que já compraram, caem. A página de compra mostra os dois. O que ela faz?',
      body: ['O painel mostra as compras perdidas no meio por minuto.'],
      options: [
        {
          id: 'erro',
          label: 'Mostrar erro na página até os dois voltarem',
          consequence: 'A compra funciona, mas ninguém a vê: ≈600 compras perdidas por minuto, no minuto em que os ingressos mais vendem.',
          hud: { 'compras-perdidas': 600 },
          scene: { update: [{ id: 'site', state: 'falha', meta: 'página: erro' }] },
        },
        {
          id: 'esconder',
          label: 'Esconder os dois blocos, com aviso, e seguir com a compra',
          consequence: 'A página mostra "line-up indisponível agora", e a compra segue. Uma métrica conta as páginas que saíram sem os blocos.',
          hud: { 'compras-perdidas': 0 },
        },
        {
          id: 'arquivo',
          label: 'Line-up de um arquivo do mês passado, sem aviso nem contagem',
          consequence: 'A compra segue, mas a página mostra uma banda que saiu do festival na semana passada, e ninguém sabe que o bloco está velho.',
          hud: { 'compras-perdidas': 0 },
          scene: { update: [{ id: 'lineup', meta: 'arquivo velho' }] },
        },
      ],
      recommended: 'esconder',
      explanation: [
        'Degradar com elegância: comprar é o núcleo; line-up e "quem vai" são opcionais. Os dois falham abertos e somem com aviso, e a compra nem espera por eles.',
        'Uma resposta alternativa até valeria, com limite de idade e aviso; sem os dois, vira mentira na página.',
      ],
      diff: [{ op: '+', text: 'Line-up e "quem vai": somem com aviso' }],
      hud: { 'compras-perdidas': 0 },
      scene: {
        update: [{ id: 'lineup', state: 'falha', meta: 'fora: some' }],
        trace: [
          { link: 'site-lineup', kind: 'falha', reverse: true, note: 'fora' },
          { link: 'fila-site', kind: 'res', reverse: true, note: 'sem line-up' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks'],
      objetivo: 2,
    },
    {
      id: 'antifraude',
      kind: 'solucao',
      short: 'Fraude',
      title: 'O antifraude cai às 10h04',
      body: [
        'No sábado, o antifraude do parceiro cai às 10h04, por 5 minutos. Com o disjuntor da lição de mesmo nome, metade de 20 chamadas falhando o abre por 30 s; a compra no cartão recebe a resposta em milissegundos, e o parceiro recebe só as chamadas de teste.',
        'Sem antifraude, o cartão falha fechado: "cartão indisponível agora; pague com Pix ou tente em alguns minutos". O Pix, que não passa pelo antifraude, segue. Os ingressos continuam seguros pelos 8 min, e quem volta depois das 10h09, quando o antifraude responde de novo, paga com cartão.',
      ],
      diff: [
        { op: '+', text: 'Disjuntor no antifraude' },
        { op: '+', text: 'Cartão falha fechado; Pix segue' },
      ],
      hud: {},
      scene: {
        update: [
          { id: 'parceiro', state: 'falha', meta: 'antifraude fora' },
          { id: 'site', meta: 'disjuntor aberto' },
        ],
        trace: [
          { link: 'fila-site', kind: 'req', note: 'cartão' },
          { link: 'fila-site', kind: 'falha', reverse: true, note: 'use Pix' },
          { link: 'site-parceiro', kind: 'req', note: 'Pix' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/07-circuit-breaker'],
      objetivo: 2,
    },
    {
      id: 'esgotou',
      kind: 'decisao',
      short: 'Esgotou',
      title: 'Esgotou: e os 90 mil?',
      prompt: '10h08: os 10 mil ingressos estão vendidos ou seguros. Ainda há 90 mil pessoas na fila. O que a fila faz?',
      body: ['O painel mostra as pessoas ainda esperando 10 minutos depois de esgotar.'],
      conceitos: [
        {
          id: 'aviso-de-esgotado',
          termo: 'Avisar quem não vai conseguir',
          texto: 'Quando o que resta já está seguro ou vendido, a fila avisa todos de uma vez, na hora. Sem o aviso, quem espera continua esperando, recarregando e pesando no sistema por nada.',
          formas: ['aviso de esgotado'],
        },
      ],
      options: [
        {
          id: 'andar',
          label: 'Manter a fila andando até cada um entrar e ver que acabou',
          consequence: 'A 20 por segundo, os 90 mil levam 4.500 s, 75 minutos, para entrar e ler "esgotado". Dez minutos depois de esgotar, ≈78 mil ainda esperam.',
          hud: { 'esperando-a-toa': 78000 },
        },
        {
          id: 'avisar',
          label: 'Avisar a todos que esgotou; 2 mil seguem para as sobras',
          consequence: 'Todos leem "esgotado" no mesmo segundo. Os 2 mil seguintes da fila ficam, com "chance pequena": ingressos seguros que vencem sem pagamento voltam para eles.',
          hud: { 'esperando-a-toa': 2000 },
        },
        {
          id: 'zero',
          label: 'Mostrar "restam 0" e deixar cada um decidir se espera',
          consequence: 'Muitos esperam mesmo assim, porque "e se voltar algum?". Dez minutos depois, ≈40 mil ainda estão na fila, sem saber a chance real.',
          hud: { 'esperando-a-toa': 40000 },
        },
      ],
      recommended: 'avisar',
      explanation: [
        '**Avisar quem não vai conseguir** é dizer a verdade na hora. Os ingressos seguros ainda podem voltar, se o prazo de 8 min vencer sem pagamento: por isso uma fila pequena fica, do tamanho das sobras possíveis, e sabe disso.',
      ],
      diff: [{ op: '+', text: '10h08: "esgotado" para todos; 2 mil para sobras' }],
      hud: { 'esperando-a-toa': 2000 },
      scene: {
        update: [
          { id: 'fila', meta: '2 mil para sobras' },
          { id: 'borda', meta: 'esgotado' },
          { id: 'parceiro', state: 'ok', meta: 'tudo de volta' },
          { id: 'site', meta: 'esgotado às 10h08' },
        ],
        trace: [
          { link: 'site-borda', kind: 'req', note: 'esgotado' },
          { link: 'publico-borda', kind: 'hit', note: 'esgotado' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/12-load-shedding'],
      objetivo: 3,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma companhia aérea abre passagens a R$ 99 para o feriado: 300 lugares e 50 mil pessoas no mesmo minuto. Que desenho você leva?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'mais',
          label: 'Mais servidores, e todos comprando ao mesmo tempo',
          consequence: 'O banco de lugares não cresce com os servidores, e a disputa pelos 300 lugares continua.',
          hud: {},
        },
        {
          id: 'desenho',
          label: 'Fila de espera, assento seguro por 10 min e aviso de esgotado',
          consequence: 'Isso: o mesmo desenho do festival, com o prazo do pagamento da companhia.',
          hud: {},
        },
        {
          id: 'devolver',
          label: 'Ordem de chegada e devolver o dinheiro de quem passar do limite',
          consequence: 'É o festival do ano passado: lugares vendidos a mais e um mês de devoluções.',
          hud: {},
        },
      ],
      recommended: 'desenho',
      explanation: ['Multidão e escassez pedem o mesmo trio: entrar no ritmo que o sistema aguenta, segurar com prazo sem vender duas vezes e avisar quem não vai conseguir.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Dez mil vendidos, nenhum a mais',
      body: [
        'A fila de espera recebeu os 100 mil, com **posição sorteada na abertura** e ritmo de 20 por segundo. A borda serviu a fila e a **disponibilidade servida pela borda**. Os ingressos foram seguros por 8 min, com o prazo na própria gravação, e o cartão só foi cobrado na confirmação: nenhum a mais.',
        'O ensaio achou três problemas a tempo. No sábado, o parceiro lento ganhou prazo, o antifraude caído abriu o disjuntor, o e-mail e o line-up ficaram nos seus compartimentos, e a compra seguiu sem eles. Às 10h08, a fila passou a **avisar quem não vai conseguir**.',
      ],
      callout: { tone: 'ideia', text: 'Num pico com escassez, o difícil não é vender rápido: é vender certo e dizer a verdade a quem ficou de fora.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
