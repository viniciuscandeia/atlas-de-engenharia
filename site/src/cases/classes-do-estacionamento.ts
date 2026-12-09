import type { Case, MetricDef } from './types';
import { metricasDesign } from './licoes-design';

// Caso que fecha o módulo 27. Roteiro em docs/planejamento/modulos/27-extra-design-de-codigo.md.
// O estacionamento de carros de um shopping, com o código de um freelancer. O desenho final segue a pergunta clássica de
// orientação a objetos: fachada, alocador por melhor encaixe, ticket e recibo imutáveis, preço como estratégia com
// decoradores, relógio injetado.
// - Preço por hora começada: pequena R$ 3, média R$ 5, grande R$ 8. 61 min de carro = 2 h × R$ 5 = R$ 10.
// - Sábado das 12h às 21h, carro: 9 h × R$ 5 = R$ 45; pico (14h às 20h) +50% em 6 h = +R$ 15: R$ 60; teto: R$ 40.
//   Teto antes do pico: min(45, 40) = 40 + 15 = R$ 55, acima do teto.
// - Cobranças, minutos de cancela, peças e tempos de teste são estimativas para comparar opções.

const L = metricasDesign;

const M = {
  cobrancas: { id: 'cobrancas-erradas', curto: 'Cobrança', label: 'Cobranças diferentes da tabela, por mês', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'moedas' },
  trocaCancela: { id: 'arquivos-troca-cancela', curto: 'Cancela nova', label: 'Arquivos tocados para trocar de cancela', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'pecas' },
  cancela: { id: 'cancela-parada', curto: 'Cancela', label: 'Minutos de cancela parada', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
} satisfies Record<string, MetricDef>;

export const classesDoEstacionamento = {
  id: 'classes-do-estacionamento',
  locale: 'pt-br',
  title: 'Classes do estacionamento de carros',
  summary: 'Vagas, veículos e cobrança modelados em código, sem parar a cancela.',
  minutes: 35,
  formato: 'caso',
  modulo: '27-extra-design-de-codigo',
  objetivos: [
    'Mexer no código sem parar a cancela e sem mudar o que ele já cobra',
    'Dar a cada classe uma tarefa e a cada dado um lugar',
    'Garantir um carro por vaga, mesmo com duas cancelas ao mesmo tempo',
    'Pôr o teto e o pico sem mexer na conta que funciona',
    'Testar o preço sem relógio real e sem cancela',
  ],
  premises: [
    { id: 'P1', text: 'O estacionamento de carros de um shopping: 3 andares, 450 vagas pequenas, médias e grandes, duas cancelas de entrada, duas de saída, um totem de pagamento e um app.' },
    { id: 'P2', text: 'Preço de hoje, por hora começada: R$ 3 para moto, R$ 5 para carro, R$ 8 para caminhonete. 61 minutos contam como 2 horas.' },
    { id: 'P3', text: 'O dono quer teto de R$ 40 por dia e +50% nas horas de sábado e domingo entre 14h e 20h.' },
  ],
  metrics: [L.regra, L.regressao, L.tempo, L.arquivos, L.pecas, M.cobrancas, M.cancela, M.trocaCancela],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Arruma sem parar a cancela',
      body: [
        'O dono do estacionamento do shopping pede: "Agora queremos teto diário e preço de pico no fim de semana. E semana passada duas cancelas deram a mesma vaga para dois carros. Arruma sem parar a cancela." Aqui, estacionamento é o de carros, e não a lista de ideias adiadas do módulo 1.',
        'O código foi feito por um freelancer há 3 anos. Uma classe Estacionamento faz quase tudo: abre as cancelas, escolhe a vaga, calcula o preço com a hora lida do sistema. Há uma classe filha (que copia a classe mãe e troca partes) para cada veículo (Carro, Moto, Caminhonete), e cada uma só muda dois números: o preço por hora e o tamanho de vaga que pede.',
        'A vaga tem um campo "ocupada", e a classe guarda também uma lista de vagas livres. O valor é um número quebrado da máquina, e o totem e o app acham o Estacionamento por um acesso global. Nenhum teste.',
        'Como nas lições, cada caixa é uma parte do código, e a seta aponta para quem é usado. A linha tracejada é uma dependência que o código não mostra.',
      ],
      callout: { tone: 'cuidado', text: 'A cancela roda o código agora. Cada mudança entra com o estacionamento aberto.' },
      diff: [
        { op: '+', text: 'Pedido: teto diário e preço de pico' },
        { op: '+', text: 'Defeito: a mesma vaga para dois carros' },
      ],
      hud: { 'regra-protegida': 2, regressao: 1, 'tempo-do-teste': null, 'arquivos-por-mudanca': 4, 'pecas-para-ler': 5, 'cobrancas-erradas': 30, 'cancela-parada': 0, 'arquivos-troca-cancela': 3 },
      hudTargets: { 'regra-protegida': 0, regressao: 0, 'cobrancas-erradas': 0, 'cancela-parada': 0 },
      scene: {
        add: [
          { id: 'entrada', kind: 'cliente', label: 'Cancela de entrada', col: 0, row: 0 },
          { id: 'totem', kind: 'cliente', label: 'Totem e app', col: 0, row: 1 },
          { id: 'saida', kind: 'cliente', label: 'Cancela de saída', col: 0, row: 2 },
          {
            id: 'est',
            kind: 'servico',
            label: 'Estacionamento',
            col: 2,
            row: 1,
            state: 'sobrecarga',
            parts: ['abre as cancelas', 'escolhe a vaga', 'preço', 'filhas por veículo'],
          },
          { id: 'hora', kind: 'externo', label: 'Hora do sistema', col: 4, row: 1 },
        ],
        addLinks: [
          { id: 'est-entrada', from: 'est', to: 'entrada', label: 'abre' },
          { id: 'est-saida', from: 'est', to: 'saida', label: 'abre' },
          { id: 'totem-est', from: 'totem', to: 'est', label: 'acesso global', dashed: true },
          { id: 'est-hora', from: 'est', to: 'hora', label: 'lê a hora', dashed: true },
        ],
        trace: [
          { link: 'est-entrada', kind: 'req', reverse: true, note: 'carro chegou' },
          { link: 'est-entrada', kind: 'falha', note: 'vaga 2-14 ocupada' },
        ],
      },
      aprofundar: ['design-de-codigo/24-codigo-legado-e-costuras'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Dinheiro sem arredondar errado?',
      prompt: 'O freelancer guarda o valor como número quebrado da máquina, e cerca de 30 recibos por mês saem com 1 centavo de diferença. Como o módulo 7 guarda dinheiro?',
      body: ['Uma pergunta de um módulo anterior, antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'tela',
          label: 'Num número quebrado, arredondado na tela',
          consequence: 'O arredondamento na tela esconde o erro, mas a soma do mês continua errada.',
          hud: {},
        },
        {
          id: 'centavos',
          label: 'Em centavos inteiros, com a moeda',
          consequence: 'Isso: R$ 7,50 é 750 centavos em reais. Soma e multiplicação dão conta exata.',
          hud: {},
        },
        {
          id: 'casas',
          label: 'Num número quebrado com mais casas decimais',
          consequence: 'Mais casas adiam o erro, não o tiram: 0,1 continua sem representação exata.',
          hud: {},
        },
      ],
      recommended: 'centavos',
      explanation: ['Centavos inteiros e valor sempre com a moeda. O recibo do caso vai usar isso, quando o ticket for redesenhado.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'caracterizar',
      kind: 'decisao',
      short: 'Testes',
      title: 'Mexer sem mudar o que cobra hoje',
      prompt: 'A classe roda as quatro cancelas agora e não tem teste. Antes de mexer no preço, o que fazer?',
      body: ['O painel mostra se a regra "uma vaga, um carro" está quebrada, se um defeito em algo que funcionava chega aos clientes, o tempo dos testes, quantos arquivos uma regra de preço nova toca, quantas peças é preciso ler para achar a regra, as cobranças fora da tabela e os minutos de cancela parada.'],
      options: [
        {
          id: 'escrever',
          label: 'Escrever testes com o preço que o dono quer',
          consequence: 'Os testes falham onde o código faz diferente do pedido, e o time "corrige" a conta de hoje junto com as regras novas. Na semana seguinte, o pico passa a valer também na sexta, como no rascunho do dono, e ninguém pediu isso.',
          hud: { regressao: 2, 'tempo-do-teste': 0.2 },
        },
        {
          id: 'domingo',
          label: 'Parar as cancelas num domingo e testar à mão',
          consequence: 'Dez horas de cancela parada num domingo de shopping, para conferir uns 30 casos. Na segunda, a próxima mudança está sem teste de novo.',
          hud: { 'cancela-parada': 600 },
          scene: { update: [{ id: 'entrada', state: 'falha', meta: 'parada 10 h' }] },
        },
        {
          id: 'fixar',
          label: 'Testes do que ela cobra hoje, e a hora vinda de fora',
          consequence: 'São 20 testes que chamam a classe com a hora fixa e conferem o que ela cobra hoje: 61 minutos de carro a R$ 5 por hora cobram R$ 10, porque a hora começada conta. A hora do sistema passa a ser lida num ponto só da classe, que o teste consegue trocar. Os testes rodam em 0,2 s, e a cancela nem percebe.',
          hud: { regressao: 0, 'tempo-do-teste': 0.2 },
        },
        {
          id: 'reescrever',
          label: 'Reescrever a classe do zero, já testada, e trocar numa madrugada',
          consequence: 'A troca deixa as cancelas paradas por 4 horas, e a regra da hora começada some: 61 minutos passam a cobrar R$ 5,08.',
          hud: { regressao: 2, 'cancela-parada': 240 },
          scene: { update: [{ id: 'est', meta: 'reescrita' }] },
        },
      ],
      recommended: 'fixar',
      explanation: [
        'É o código legado da lição 8: sem teste. O **teste de caracterização** registra o que a classe cobra hoje, sem julgar; a hora do sistema vira uma **costura**, e o teste escolhe a hora. Agora dá para mexer.',
        'Escrever os testes do pedido mistura duas coisas: o que o código faz e o que deveria fazer. Primeiro se fixa o que existe; as regras novas entram depois, cada uma com o teste dela.',
      ],
      diff: [
        { op: '+', text: '20 testes do que a classe cobra hoje' },
        { op: '~', text: 'Hora lida num ponto que o teste troca' },
      ],
      hud: { regressao: 0, 'tempo-do-teste': 0.2 },
      scene: {
        removeLinks: ['est-hora'],
        addLinks: [{ id: 'est-hora-recebe', from: 'est', to: 'hora', label: 'hora num ponto' }],
        update: [{ id: 'est', meta: '20 testes · 0,2 s' }],
        trace: [{ link: 'est-hora-recebe', kind: 'req', note: 'hora fixa no teste' }],
      },
      aprofundar: ['design-de-codigo/24-codigo-legado-e-costuras'],
      objetivo: 0,
    },
    {
      id: 'extrair',
      kind: 'solucao',
      short: 'Extrair',
      title: 'Tirar o preço da classe gigante',
      body: [
        'Com os 20 testes verdes, o preço sai da classe Estacionamento em passos de minutos: a ferramenta extrai a conta para uma função, depois para uma classe Preço, e os testes rodam a cada passo. Nenhum passo muda o que se cobra. Na extração, o Preço continuou lendo a hora do sistema por conta própria: quem lhe entrega a hora fica para depois.',
        'O teto e o pico ainda não entraram. Eles vêm depois, em mudanças separadas no histórico: quem revisa sabe que os passos de estrutura não mudaram nada.',
      ],
      diff: [{ op: '+', text: 'Classe Preço, extraída em passos verdes' }],
      hud: {},
      scene: {
        add: [{ id: 'preco', kind: 'servico', label: 'Preço', col: 3, row: 2, meta: 'por hora' }],
        addLinks: [{ id: 'est-preco', from: 'est', to: 'preco', label: 'quanto?' }],
        update: [{ id: 'est', parts: ['abre as cancelas', 'escolhe a vaga', 'filhas por veículo'] }],
        trace: [
          { link: 'est-preco', kind: 'req', note: '61 min, carro' },
          { link: 'est-preco', kind: 'res', reverse: true, note: 'R$ 10' },
        ],
      },
      aprofundar: ['design-de-codigo/23-refatoracao/01-definicao-e-passos-seguros'],
    },
    {
      id: 'separar',
      kind: 'decisao',
      short: 'Separar',
      title: 'O campo e a lista discordam',
      prompt: 'A vaga tem o campo "ocupada", e a classe guarda uma lista de vagas livres. Numa falha da cancela, os dois discordaram, e um carro foi mandado para uma vaga cheia. O que fazer?',
      body: ['O painel mostra se a regra "uma vaga, um carro" está quebrada e quantas peças é preciso ler até achar a regra.'],
      options: [
        {
          id: 'conferir',
          label: 'Conferir os dois a cada entrada e corrigir o que discordar',
          consequence: 'Cada entrada lê os dois e decide qual vale. Mais código para ler, e numa falha no meio da correção eles voltam a discordar.',
          hud: { 'regra-protegida': 1, 'pecas-para-ler': 7 },
        },
        {
          id: 'alocador',
          label: 'Um alocador de vagas, e a vaga sem o campo "ocupada"',
          consequence: 'O Alocador de vagas passa a ser o único que sabe quais vagas estão livres; a vaga guarda só andar, número e tamanho. Não há mais dois registros para discordar. Falta o caso das duas cancelas no mesmo segundo, que vem adiante.',
          hud: { 'regra-protegida': 1 },
        },
        {
          id: 'noite',
          label: 'Uma tarefa noturna que acerta o campo pela lista',
          consequence: 'Durante o dia, os dois discordam como antes; à noite, o estacionamento está vazio e a correção não ajuda ninguém.',
          hud: {},
          scene: { update: [{ id: 'est', meta: 'acerta à noite' }] },
        },
        {
          id: 'varrer',
          label: 'Tirar a lista e varrer o campo das 450 vagas a cada entrada',
          consequence: 'Uma fonte só, mas cada carro espera a busca em 450 vagas, e duas cancelas ainda acham a mesma livre.',
          hud: { 'regra-protegida': 1 },
          scene: { update: [{ id: 'est', meta: 'varre 450 vagas' }] },
        },
      ],
      recommended: 'alocador',
      explanation: [
        'O campo e a lista eram duas cópias do mesmo dado, e cópias discordam na primeira falha. É **uma fonte de verdade por dado**, a regra do módulo 9: o alocador é o único dono de "livre".',
        'E é **coesão**, da lição 1: o Estacionamento fazia tudo; agora o alocador cuida das vagas, o Preço cobra, e o Estacionamento vira a **fachada do módulo**, que a cancela e o totem chamam.',
      ],
      diff: [
        { op: '-', text: 'Campo "ocupada" na vaga' },
        { op: '+', text: 'Alocador de vagas: dono das vagas livres' },
      ],
      hud: { 'regra-protegida': 1 },
      scene: {
        add: [{ id: 'alocador', kind: 'servico', label: 'Alocador de vagas', col: 3, row: 0, meta: 'vagas livres' }],
        addLinks: [{ id: 'est-alocador', from: 'est', to: 'alocador', label: 'vaga?' }],
        update: [{ id: 'est', state: 'ok', meta: 'fachada', parts: ['abre as cancelas', 'filhas por veículo'] }],
        trace: [
          { link: 'est-alocador', kind: 'req', note: 'vaga para carro' },
          { link: 'est-alocador', kind: 'res', reverse: true, note: '2-15' },
        ],
      },
      aprofundar: ['design-de-codigo/02-coesao-e-acoplamento'],
      objetivo: 1,
    },
    {
      id: 'veiculo',
      kind: 'decisao',
      short: 'Veículo',
      title: 'Uma classe por veículo',
      prompt: 'Carro, Moto e Caminhonete são classes filhas, e cada uma só muda o preço por hora e a vaga que pede. Vai entrar a van. O que fazer?',
      body: ['O painel mostra quantas peças é preciso ler para achar a regra, quantos arquivos uma regra de preço nova toca e se um defeito em algo que funcionava chega aos clientes. Nas opções, uma fábrica é uma peça que só cria outras.'],
      options: [
        {
          id: 'lista',
          label: 'Uma lista fixa de tipos, cada um com a vaga mínima',
          consequence: 'Moto, carro, caminhonete e van viram uma lista fixa de tipos que sabe a vaga mínima de cada um. O preço por hora sai dos veículos e vai para o Preço. A van é uma linha.',
          hud: { 'pecas-para-ler': 2, 'arquivos-por-mudanca': 1 },
        },
        {
          id: 'van',
          label: 'Mais uma classe filha, a Van, com os seus dois números',
          consequence: 'Mais uma classe para ler, com o mesmo código das outras, e o preço da van na quarta filha: uma regra de preço nova mexe em 5 arquivos.',
          hud: { 'pecas-para-ler': 6, 'arquivos-por-mudanca': 5 },
        },
        {
          id: 'fabrica',
          label: 'Uma estratégia de veículo com fábrica, pronta para dez tipos',
          consequence: 'Fábrica, interface e quatro classes para escolher dois números: 9 peças para ler, e nenhum tipo se comporta diferente.',
          hud: { 'pecas-para-ler': 9 },
        },
        {
          id: 'texto',
          label: 'Um campo de texto "tipo" e um "se" em cada lugar que precisa',
          consequence: '"carro", "Carro" e "CARRO" viram três tipos, e cada "se" trata de um jeito.',
          hud: { regressao: 1 },
        },
      ],
      recommended: 'lista',
      explanation: [
        'As filhas só mudavam números. Classe filha só para guardar dois números é herança (a filha herda o código da mãe) sem motivo; a fábrica da outra opção seria **padrão por reflexo**. Uma lista fixa de tipos, com a vaga mínima junto (o **comportamento junto dos dados** da lição 1), basta. Classe filha faria sentido se o tipo se comportasse diferente; aqui ele só tem um tamanho.',
      ],
      diff: [
        { op: '-', text: 'Classes Carro, Moto e Caminhonete' },
        { op: '+', text: 'Lista fixa de tipos com a vaga mínima' },
      ],
      hud: { 'pecas-para-ler': 2, 'arquivos-por-mudanca': 1 },
      scene: {
        update: [{ id: 'est', parts: ['abre as cancelas'] }],
        trace: [{ link: 'est-alocador', kind: 'req', note: 'van: vaga grande' }],
      },
      aprofundar: ['design-de-codigo/10-padroes-de-projeto-gof/09-refatoracao-para-padroes-e-uso-excessivo'],
    },
    {
      id: 'encaixe',
      kind: 'solucao',
      short: 'Encaixe',
      title: 'A moto vai para a menor vaga que serve',
      body: [
        'O alocador guarda as vagas livres numa fila por tamanho, das mais perto da entrada para as mais longe. A moto pede uma vaga pequena; se não houver, sobe para a média, e só então para a grande. A caminhonete cabe só na grande.',
        'Assim a vaga grande fica para quem só cabe nela. Se o alocador desse a primeira vaga livre de qualquer tamanho, as motos ocupariam as grandes num sábado, e as caminhonetes ficariam na rua.',
      ],
      conceitos: [
        {
          id: 'melhor-encaixe',
          termo: 'Melhor encaixe',
          texto: 'Escolher a menor vaga livre em que o veículo cabe, e subir de tamanho só se faltar. Guarda a vaga escassa para quem precisa dela.',
        },
      ],
      diff: [{ op: '+', text: 'Alocador: menor vaga livre que serve' }],
      hud: {},
      scene: {
        update: [{ id: 'alocador', meta: 'menor que serve' }],
        trace: [
          { link: 'est-alocador', kind: 'req', note: 'moto' },
          { link: 'est-alocador', kind: 'res', reverse: true, note: 'média: sem pequena' },
        ],
      },
      aprofundar: ['design-de-codigo/12-entidades-e-objetos-de-valor'],
    },
    {
      id: 'ticket',
      kind: 'decisao',
      short: 'Ticket',
      title: 'Ticket, recibo e dinheiro',
      prompt: 'Na saída e na segunda via, o totem recalcula e reescreve o ticket: o valor muda depois de pago. E o valor é um número quebrado, com ≈ 30 recibos por mês com 1 centavo de diferença. Como deve ser?',
      body: ['O painel mostra as cobranças fora da tabela e quantas peças é preciso ler até achar o valor cobrado.'],
      options: [
        {
          id: 'copiar',
          label: 'Copiar o ticket antes de mudar',
          consequence: 'A segunda via fica certa onde alguém lembrou de copiar; o app esqueceu e ainda reescreve o ticket pago. E o centavo de diferença continua.',
          hud: { 'cobrancas-erradas': 30 },
          scene: { update: [{ id: 'totem', meta: 'o app reescreve' }] },
        },
        {
          id: 'recibo',
          label: 'O ticket não muda; a saída gera um recibo em centavos',
          consequence: 'O ticket guarda placa, vaga e hora de entrada, e não muda mais. A saída cria um recibo novo, com a hora de saída e o valor em centavos inteiros, com a moeda. A segunda via lê o recibo, e o centavo de diferença some.',
          hud: { 'cobrancas-erradas': 0 },
        },
        {
          id: 'tabela',
          label: 'Guardar a saída e o valor numa tabela à parte, ao lado do ticket',
          consequence: 'Mais uma tabela para juntar com o ticket na hora de ler, e o valor continua um número quebrado.',
          hud: { 'pecas-para-ler': 3 },
        },
      ],
      recommended: 'recibo',
      explanation: [
        'O ticket tem número: é uma **entidade**. Entidade pode mudar, mas não precisa: o ticket não muda depois de criado, e a saída é outro fato, o recibo, com identidade própria. O valor é um **objeto de valor**: centavos inteiros e moeda, como na revisão. O centavo de diferença era defeito, e o teste de caracterização que o registrava muda junto, de propósito, numa mudança própria.',
      ],
      diff: [
        { op: '+', text: 'Ticket imutável; saída gera recibo' },
        { op: '~', text: 'Valor: centavos inteiros com a moeda' },
      ],
      hud: { 'cobrancas-erradas': 0 },
      scene: {
        trace: [
          { link: 'est-saida', kind: 'req', reverse: true, note: 'ticket 8812' },
          { link: 'est-saida', kind: 'res', note: 'recibo: R$ 10' },
        ],
      },
      aprofundar: ['design-de-codigo/12-entidades-e-objetos-de-valor', 'tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro'],
    },
    {
      id: 'tarifa',
      kind: 'solucao',
      short: 'Tarifa',
      title: 'A moto na vaga média paga o quê?',
      body: [
        'A moto que subiu para uma vaga média, num sábado cheio, paga pela vaga média: R$ 5 por hora, e não os R$ 3 da moto. Ela ocupou o recurso que falta, e a tabela acompanha a vaga.',
        'Por isso o preço por hora mora no tamanho da vaga: pequena R$ 3, média R$ 5, grande R$ 8. O recibo diz a vaga ocupada, e o totem mostra o motivo antes de cobrar.',
        'Isso muda o que se cobra hoje, então não entra junto com a reorganização: é uma regra nova, combinada com o dono, numa mudança própria. O teste de caracterização da moto na vaga média passa de R$ 3 para R$ 5 de propósito, com o teste da regra nova ao lado.',
      ],
      conceitos: [
        {
          id: 'tarifa-pela-vaga',
          termo: 'Cobrar pela vaga, não pelo veículo',
          texto: 'A tarifa segue o tamanho da vaga ocupada. Quem ocupa uma vaga maior, porque a menor acabou, paga a maior: é o recurso que ficou ocupado.',
        },
      ],
      diff: [{ op: '~', text: 'Preço por hora: pelo tamanho da vaga' }],
      hud: {},
      scene: {
        update: [{ id: 'preco', meta: 'pela vaga' }],
        trace: [
          { link: 'est-preco', kind: 'req', note: 'moto, vaga média' },
          { link: 'est-preco', kind: 'res', reverse: true, note: 'R$ 5 por hora' },
        ],
      },
      aprofundar: ['design-de-codigo/12-entidades-e-objetos-de-valor'],
    },
    {
      id: 'vaga',
      kind: 'decisao',
      short: 'Vaga',
      title: 'Duas cancelas no mesmo segundo',
      prompt: 'Às 14h de sábado, as duas cancelas de entrada pedem vaga no mesmo segundo. O alocador vê a vaga 2-14 livre para as duas e depois a marca. Como garantir um carro por vaga?',
      body: ['A regra é "uma vaga, no máximo um ticket ativo". Na saída, o duplo clique na cancela também tenta usar o mesmo ticket duas vezes.'],
      options: [
        {
          id: 'olhar',
          label: 'Olhar se está livre e marcar logo em seguida',
          consequence: 'As duas olham a 2-14 livre, as duas marcam: é a atualização perdida do módulo 3. A vaga dupla volta no próximo sábado.',
          hud: { 'regra-protegida': 2 },
        },
        {
          id: 'junto',
          label: 'Pegar e marcar a vaga de uma vez, no alocador',
          consequence: 'O alocador tira a vaga da fila de livres numa operação: quem tirou ficou com ela, e a outra cancela recebe a seguinte. Na saída, o mesmo: o ticket ativo é retirado de uma vez, e quem o retirou libera a vaga. O duplo clique encontra o ticket já usado.',
          hud: { 'regra-protegida': 0 },
        },
        {
          id: 'noite',
          label: 'Conferir à noite e mandar o segurança resolver',
          consequence: 'O segurança descobre a vaga dupla quando o segundo carro já rodou o andar inteiro.',
          hud: {},
          scene: { update: [{ id: 'entrada', state: 'falha', meta: 'segurança resolve' }] },
        },
        {
          id: 'trava',
          label: 'Uma trava em volta do Estacionamento, uma cancela por vez',
          consequence: 'Um carro por vez no estacionamento inteiro: a trava fica presa enquanto a cancela abre e fecha (≈ 6 s por carro), a saída espera a entrada, e no pico de sábado as cancelas somam ≈ 20 min paradas.',
          hud: { 'regra-protegida': 0, 'cancela-parada': 20 },
          scene: { update: [{ id: 'est', state: 'sobrecarga', meta: 'um carro por vez' }] },
        },
      ],
      recommended: 'junto',
      explanation: [
        'A **invariante** é "uma vaga, no máximo um ticket ativo". A invariante é de cada vaga. O alocador é o único caminho para ocupar uma, como a **raiz do agregado** da lição 4 é o único caminho para os itens: pegar e marcar numa operação é a escrita condicional do módulo 3, em memória. Na saída, retirar o ticket ativo numa operação impede o uso duplo.',
        'A trava em volta de tudo também protege, mas põe as quatro cancelas numa fila só, por uma regra que é de cada vaga.',
      ],
      diff: [
        { op: '+', text: 'Alocador: pega e marca a vaga numa operação' },
        { op: '+', text: 'Saída: ticket ativo retirado numa operação' },
      ],
      hud: { 'regra-protegida': 0 },
      scene: {
        update: [{ id: 'alocador', meta: 'pega e marca junto' }],
        trace: [
          { link: 'est-entrada', kind: 'req', reverse: true, note: 'duas cancelas' },
          { link: 'est-alocador', kind: 'req', note: 'vaga?' },
          { link: 'est-alocador', kind: 'res', reverse: true, note: '2-14 e 2-15' },
        ],
      },
      aprofundar: ['design-de-codigo/13-agregados'],
      objetivo: 2,
    },
    {
      id: 'preco',
      kind: 'decisao',
      short: 'Preço',
      title: 'Teto diário e preço de pico',
      prompt: 'O dono quer teto de R$ 40 por dia e +50% nas horas de sábado e domingo entre 14h e 20h. Como encaixar as duas regras no Preço?',
      body: ['O painel mostra as cobranças fora da tabela, as peças para ler e se um defeito em algo que funcionava chega aos clientes.'],
      options: [
        {
          id: 'se',
          label: 'Um "se" por regra, dentro da conta por hora',
          consequence: 'Dois "se" no meio da conta que funcionava, e os 20 testes da hora começada passam a depender do dia da semana. Cada regra nova mexe na conta, nos 20 testes dela e no recibo que explica o valor: 3 arquivos.',
          hud: { regressao: 1, 'arquivos-por-mudanca': 3 },
        },
        {
          id: 'filha',
          label: 'Uma classe filha de Preço para cada mistura de regras',
          consequence: 'Uma filha para dia comum, outra para fim de semana, outra com teto, outra com os dois: 5 peças para ler (a mãe e 4 filhas), e a próxima regra dobra a conta.',
          hud: { 'pecas-para-ler': 5 },
        },
        {
          id: 'pecas',
          label: 'Por hora como peça; pico em volta, teto por fora',
          consequence: 'A conta por hora fica como está, com os testes dela. O pico envolve o preço por hora e soma 50% das horas entre 14h e 20h; o teto envolve os dois e corta em R$ 40. Sábado das 12h às 21h: R$ 45, mais R$ 15 de pico, R$ 60, que o teto leva a R$ 40.',
          hud: { 'cobrancas-erradas': 0 },
        },
        {
          id: 'ordem',
          label: 'Peças em volta do preço por hora: o teto, e por fora dele o pico',
          consequence: 'O teto corta os R$ 45 em R$ 40, e o pico soma R$ 15 por fora: R$ 55 num sábado longo, acima do teto prometido. São ≈ 400 saídas por mês.',
          hud: { 'cobrancas-erradas': 400 },
          scene: { update: [{ id: 'preco', state: 'falha', parts: ['pico +50%', 'teto R$ 40', 'por hora'] }] },
        },
      ],
      recommended: 'pecas',
      explanation: [
        'O preço por hora é a **estratégia intercambiável**; o pico e o teto são **decoradores** em volta dela, e a conta de dentro não muda. A ordem é regra do negócio: o teto vem por último, por fora de tudo, e um teste fixa essa ordem.',
        'Os "se" dentro da conta funcionam até a terceira regra; as filhas multiplicam as misturas.',
      ],
      diff: [
        { op: '+', text: 'Pico +50% em volta do preço por hora' },
        { op: '+', text: 'Teto de R$ 40 por fora de tudo' },
      ],
      hud: { 'cobrancas-erradas': 0 },
      scene: {
        update: [{ id: 'preco', parts: ['teto R$ 40', 'pico +50%', 'por hora'] }],
        trace: [
          { link: 'est-preco', kind: 'req', note: 'sábado, 12h–21h' },
          { link: 'est-preco', kind: 'res', reverse: true, note: 'R$ 60 → R$ 40' },
        ],
      },
      aprofundar: ['design-de-codigo/10-padroes-de-projeto-gof/04-comportamentais-algoritmo-estado-e-comando', 'design-de-codigo/06-principios-solid/02-aberto-fechado'],
      objetivo: 3,
    },
    {
      id: 'relogio',
      kind: 'decisao',
      short: 'Relógio',
      title: 'Quem entrega a hora ao Preço',
      prompt: 'O Preço, extraído, ainda lê a hora do sistema, e o totem e o app acham o Estacionamento por um acesso global. Quem entrega a hora ao Preço, e quem monta as peças?',
      body: ['O painel mostra o tempo dos testes do pico (sábado às 14h, rodando numa terça) e se um defeito em algo que funcionava chega aos clientes.'],
      options: [
        {
          id: 'receber',
          label: 'O Estacionamento recebe o relógio e passa a hora ao Preço',
          consequence: 'O Estacionamento recebe relógio, alocador e preço ao ser criado e passa ao Preço a hora de entrada e a de saída: o Preço vira uma conta pura, sem relógio. O teste entrega um relógio parado no sábado às 14h. O início do programa monta as peças de verdade, e o totem e o app recebem o Estacionamento pronto. O acesso global sai.',
          hud: { 'tempo-do-teste': 0.05 },
        },
        {
          id: 'sistema',
          label: 'O Preço continua com a hora do sistema; o teste espera o sábado',
          consequence: 'O teste do pico só confere alguma coisa no sábado à tarde. A mudança de terça é conferida com o estacionamento cheio.',
          hud: { 'tempo-do-teste': null },
        },
        {
          id: 'global',
          label: 'O Preço busca o relógio no Estacionamento global',
          consequence: 'Dois testes rodando juntos trocam o relógio do Estacionamento global um do outro e falham ao acaso.',
          hud: { regressao: 1 },
          scene: { update: [{ id: 'totem', meta: 'testes brigam' }] },
        },
        {
          id: 'teste',
          label: 'Cada classe cria um relógio parado quando roda em teste',
          consequence: 'Um "se estou em teste" em cada classe. Num deploy com a configuração errada, o relógio parado vai para produção, e o pico vale a semana toda.',
          hud: { regressao: 1 },
        },
      ],
      recommended: 'receber',
      explanation: [
        'É a **injeção pelo construtor** no Estacionamento, com a **raiz de composição** montando as peças. O relógio é **dependência volátil**: entra num lugar, e o Preço recebe só os instantes, como o instante do módulo 3. O acesso global era um **objeto único global**, e saiu: continua havendo um Estacionamento só, sem esconder quem depende dele.',
      ],
      diff: [
        { op: '+', text: 'Relógio, alocador e preço entram pelo construtor' },
        { op: '~', text: 'Preço recebe a hora de entrada e a de saída' },
        { op: '-', text: 'Acesso global ao Estacionamento' },
      ],
      hud: { 'tempo-do-teste': 0.05 },
      scene: {
        removeLinks: ['totem-est'],
        addLinks: [{ id: 'totem-paga', from: 'totem', to: 'est', label: 'paga' }],
        update: [{ id: 'hora', label: 'Relógio', meta: 'parado no teste' }],
        trace: [
          { link: 'est-hora-recebe', kind: 'req', note: 'sábado, 14h' },
          { link: 'est-preco', kind: 'req', note: 'entrada e saída' },
        ],
      },
      aprofundar: ['design-de-codigo/09-injecao-de-dependencia', 'tempo-dinheiro-e-identificadores/05-relogio-como-dependencia', 'design-de-codigo/10-padroes-de-projeto-gof/08-instancia-unica-global-e-alternativas'],
    },
    {
      id: 'nucleo',
      kind: 'decisao',
      short: 'Núcleo',
      title: 'Cancela nova, de outro fabricante',
      prompt: 'O shopping vai trocar as cancelas por outras, de outro fabricante, e o Estacionamento abre as atuais pelo código do fabricante, lá dentro. O que muda?',
      body: ['O painel mostra quantos arquivos a troca de cancela toca (hoje, 3: o Estacionamento e os dois lugares onde ele chama o código do fabricante) e se um defeito em algo que funcionava chega aos clientes.'],
      options: [
        {
          id: 'se',
          label: 'Um "se" por fabricante dentro do Estacionamento',
          consequence: 'Dois fabricantes misturados com as regras de vaga e de preço, e cada regra nova passa por eles.',
          hud: { 'arquivos-troca-cancela': 3, regressao: 1 },
          scene: { update: [{ id: 'est', state: 'sobrecarga', meta: '2 fabricantes' }] },
        },
        {
          id: 'camada',
          label: 'Uma camada de cancelas embaixo do Estacionamento',
          consequence: 'A camada separa o código das cancelas, mas o Estacionamento ainda importa os tipos dela: trocar de fabricante mexe na camada e no Estacionamento.',
          hud: { 'arquivos-troca-cancela': 2 },
        },
        {
          id: 'adaptador',
          label: 'O núcleo pede "abrir cancela"; cada fabricante é um adaptador',
          consequence: 'O Estacionamento pede "abrir cancela" com as palavras dele, e o código de cada fabricante traduz. Trocar de cancela é um adaptador novo, e os testes do núcleo nem sabem que cancela existe. Guardar os tickets num banco, um dia, é outro adaptador.',
          hud: { 'arquivos-troca-cancela': 1 },
        },
        {
          id: 'copiar',
          label: 'Copiar o Estacionamento e adaptar a cópia para as cancelas do fabricante novo',
          consequence: 'Duas cópias das regras de vaga e de preço, uma por fabricante: a próxima regra entra numa e esquece a outra.',
          hud: { 'arquivos-troca-cancela': 2, regressao: 1 },
        },
      ],
      recommended: 'adaptador',
      explanation: [
        'É o **núcleo da aplicação** com uma **porta do núcleo**: "abrir cancela". As setas das cancelas passam a apontar para o Estacionamento, pela **regra de dependência**, como os adaptadores da lição 2.',
      ],
      diff: [
        { op: '+', text: 'Porta "abrir cancela"; um adaptador por fabricante' },
        { op: '~', text: 'Setas: das cancelas para o Estacionamento' },
      ],
      hud: { 'arquivos-troca-cancela': 1 },
      scene: {
        removeLinks: ['est-entrada', 'est-saida'],
        addLinks: [
          { id: 'entrada-est', from: 'entrada', to: 'est', label: 'adaptador' },
          { id: 'saida-est', from: 'saida', to: 'est', label: 'adaptador' },
        ],
        update: [{ id: 'est', meta: 'núcleo', parts: [] }],
        trace: [
          { link: 'entrada-est', kind: 'req', note: 'carro chegou' },
          { link: 'est-alocador', kind: 'req' },
          { link: 'entrada-est', kind: 'res', reverse: true, note: 'abrir cancela' },
        ],
      },
      aprofundar: ['arquitetura-e-estilos/03-arquitetura-hexagonal'],
      objetivo: 4,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Os armários de encomenda de um condomínio têm 3 tamanhos. O entregador deposita, e o morador retira com um código de uso único. Dois entregadores chegam juntos, e um morador digita o código duas vezes. O que vale do estacionamento?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'trava',
          label: 'Uma trava geral, um entregador por vez',
          consequence: 'Protege, mas deixa o segundo entregador esperando por uma regra que é de cada armário.',
          hud: {},
        },
        {
          id: 'armario',
          label: 'O menor armário que serve, pego e marcado de uma vez',
          consequence: 'Isso: melhor encaixe, pego e marcado numa operação. E o código é retirado numa operação também: a segunda digitação acha o código já usado.',
          hud: {},
        },
        {
          id: 'filha',
          label: 'Uma classe filha por tamanho de armário, cada uma com seu código',
          consequence: 'Três cópias do mesmo comportamento com números diferentes: padrão por reflexo.',
          hud: {},
        },
      ],
      recommended: 'armario',
      explanation: ['Armário é vaga, código é ticket: o mesmo desenho, com o alocador como dono do que está livre.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'A classe que fazia tudo',
      body: [
        'Sem parar a cancela: testes do que o código cobrava, uma costura na hora, o preço extraído em passos verdes. O Estacionamento virou uma fachada; o alocador é o dono das vagas livres, com **melhor encaixe**, e pega e marca a vaga numa operação. Ticket e recibo não mudam, e o valor é centavos inteiros.',
        'O preço é uma estratégia com pico e teto como decoradores, e passa a **cobrar pela vaga, não pelo veículo**; relógio, alocador e preço entram pelo construtor, e as cancelas são adaptadores. Ficam para depois, cada uma com o número que a traz de volta: caminhão em duas vagas (se o shopping aceitar caminhões), ticket perdido (quando a queixa passar de uma por semana) e mais de uma cópia do App (a vaga passa a precisar de trava fora da memória, assunto do módulo 26).',
      ],
      callout: { tone: 'ideia', text: 'O módulo inteiro numa classe: cada regra com um dono, e cada dependência à vista.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
