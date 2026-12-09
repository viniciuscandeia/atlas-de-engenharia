import type { Case, MetricDef } from './types';

// Lições do módulo 06. Fio condutor: a rede de pet shops Bicho Feliz, 30 lojas com agendamento de banho e tosa
// pelo site. Roteiro em docs/planejamento/modulos/06-mudar-sem-derrubar.md.
// Números que se repetem entre as lições (as contas de cada uma partem deles):
// - ≈6.000 agendamentos por dia, ≈25 requisições cada: 150 mil requisições por dia; 40 mil clientes cadastrados.
// - Hora mais cheia (18h às 19h): 10% do dia, 600 agendamentos e 15 mil requisições (≈4 por segundo).
// - À tarde (14h às 17h), quando entram os deploys: ≈300 agendamentos por hora (5 por minuto), ≈2 requisições por segundo.
// - O App roda em 4 instâncias atrás de um balanceador, com banco; os lembretes saem por uma fila de tarefas.
// - Time de 3 pessoas (Rita, Davi e Lia), ≈10 deploys por mês, sempre à tarde. A versão no ar é a 3.7.
// - Produção: 4 instâncias de R$ 250 e banco de R$ 600 por mês (R$ 1.600). A tabela de agendamentos tem 3 milhões de linhas.

const modulo = '06-mudar-sem-derrubar';

// Uma definição por métrica, para o mesmo número ter o mesmo nome em todas as lições.
export const metricasMudar = {
  escapam: { id: 'escapam', curto: 'Escapam', label: 'Defeitos que chegam à produção por mês', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  custoHom: { id: 'custo', curto: 'Custo', label: 'Custo da homologação', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  vazamento: { id: 'vazamento', curto: 'Exposto', label: 'Dado pessoal exposto', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  junta: { id: 'junta', curto: 'Juntar', label: 'Tempo para juntar o trabalho (por pacote)', unit: 'h', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  vermelho: { id: 'vermelho', curto: 'Quebrado', label: 'Horas por semana com o build quebrado', unit: 'h', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  build: { id: 'build', curto: 'Build', label: 'Tempo do build', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  comErro: { id: 'com-erro', curto: 'Com erro', label: 'Agendamentos com erro até perceber e voltar', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'alvo' },
  fora: { id: 'fora', curto: 'Fora', label: 'Minutos fora do ar por mês', unit: 'min', origem: 'calculado', better: 'down', format: 'int', icon: 'relogio' },
  instancias: { id: 'instancias', curto: 'Instâncias', label: 'Instâncias no ar durante a troca', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'pecas' },
  errosDeploy: { id: 'erros-deploy', curto: 'Erros', label: 'Erros por deploy', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'alvo' },
  bancoLento: { id: 'banco-lento', curto: 'Fora', label: 'Tempo fora do ar quando o banco fica lento 1 min', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  emDobro: { id: 'em-dobro', curto: 'Em dobro', label: 'Agendamentos em dobro na primeira hora', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'alvo' },
  chamados: { id: 'chamados', curto: 'Chamados', label: 'Chamados ao suporte por semana', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  exposicao: { id: 'exposicao', curto: 'Antes', label: 'Novidade exposta antes da hora', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  falham: { id: 'falham', curto: 'Falham', label: 'Requisições que falham durante a mudança', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'alvo' },
  p99: { id: 'p99', curto: 'p99', label: 'Latência p99 do agendamento', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  recuperar: { id: 'recuperar', curto: 'Voltar', label: 'Tempo para voltar ao normal (neste incidente)', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  perdidos: { id: 'perdidos', curto: 'Perdidos', label: 'Agendamentos perdidos desde as 14h20', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'alvo' },
  apagados: { id: 'apagados', curto: 'Apagados', label: 'Agendamentos legítimos apagados', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
} satisfies Record<string, MetricDef>;

// Diagrama comum: o site da Bicho Feliz em produção.
const loja = {
  add: [
    { id: 'clientes', kind: 'cliente' as const, label: 'Clientes', col: 0, row: 1 },
    { id: 'bal', kind: 'balanceador' as const, label: 'Balanceador', col: 1, row: 1 },
    { id: 'app', kind: 'servico' as const, label: 'App', col: 2, row: 1, meta: '4 instâncias' },
    { id: 'banco', kind: 'banco' as const, label: 'Banco', col: 3, row: 1, parts: ['agendamentos', 'pets'] },
  ],
  addLinks: [
    { id: 'clientes-bal', from: 'clientes', to: 'bal', label: 'agendamentos' },
    { id: 'bal-app', from: 'bal', to: 'app' },
    { id: 'app-banco', from: 'app', to: 'banco' },
  ],
};

export const ambientesIguais = {
  id: 'ambientes-iguais',
  locale: 'pt-br',
  title: 'Ambientes iguais',
  summary: 'O que passou no teste se comporta igual em produção.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Testar num lugar que se comporta como a produção, sem copiar os dados dos clientes',
    'Levar o mesmo pacote por todos os lugares, mudando só a configuração',
    'Saber e anotar cada diferença entre o teste e a produção',
  ],
  premises: [
    { id: 'P1', text: 'A Bicho Feliz faz ≈6.000 agendamentos de banho e tosa por dia pelo site, para 40 mil clientes cadastrados. A tabela de agendamentos tem 3 milhões de linhas.' },
    { id: 'P2', text: 'Produção: 4 instâncias de R$ 250 por mês e um banco de R$ 600: R$ 1.600 por mês.' },
    { id: 'P3', text: 'Homologação hoje: 1 instância de R$ 250 e R$ 150 do resto (endereço, logs), com um banco leve que roda na memória da própria instância, sem custo à parte: R$ 400 por mês. Tem 50 agendamentos de teste.' },
  ],
  metrics: [metricasMudar.escapam, metricasMudar.custoHom, metricasMudar.vazamento],
  steps: [
    {
      id: 'remarcacao',
      kind: 'problema',
      short: 'Remarcar',
      title: 'Passou no teste, quebrou no ar',
      body: [
        'A Bicho Feliz mudou a tela de remarcar horário. Antes de ir ao ar, a versão passou por todos os testes num lugar separado, que existe só para responder uma pergunta: **está pronto para ir ao ar?** Esse lugar é a **homologação**.',
        'Em produção, a remarcação falha para todo cliente com mais de um pet. Na homologação, o App usa um banco leve, que roda na memória da própria instância; em produção, o banco é de outro tipo, e trata a consulta que busca os pets do cliente de outro jeito. O teste passou num banco que não é o de verdade.',
        'O time conta ≈3 defeitos por mês que passam pela homologação e só aparecem em produção.',
      ],
      conceitos: [
        {
          id: 'ambiente-de-homologacao',
          termo: 'Homologação',
          texto: 'Um lugar separado da produção, com o sistema completo, onde a versão nova roda antes de ir ao ar. Serve para responder "está pronto para ir ao ar?", e só responde bem se se comportar como a produção.',
          formas: ['ambiente de homologação'],
        },
      ],
      diff: [
        { op: '+', text: 'Homologação: 1 instância, banco leve na memória, 50 agendamentos' },
        { op: '+', text: 'Remarcação falha em produção para quem tem mais de um pet' },
      ],
      hud: { escapam: 3, custo: 400, vazamento: 0 },
      hudTargets: { escapam: 1, custo: 600, vazamento: 0 },
      scene: {
        add: [
          ...loja.add,
          { id: 'fila', kind: 'fila', label: 'Fila de lembretes', col: 2, row: 2 },
          { id: 'trab', kind: 'servico', label: 'Trabalhador', col: 3, row: 2, meta: 'envia lembretes' },
          { id: 'pipeline', kind: 'servico', label: 'Pipeline', col: 2, row: 0, meta: 'testa e publica' },
          { id: 'hom-app', kind: 'servico', label: 'App', col: 3, row: 0, meta: '1 instância', zona: 'Homologação' },
          { id: 'hom-banco', kind: 'banco', label: 'Banco leve', col: 4, row: 0, meta: 'na memória', zona: 'Homologação' },
        ],
        addLinks: [
          ...loja.addLinks,
          { id: 'app-fila', from: 'app', to: 'fila' },
          { id: 'fila-trab', from: 'fila', to: 'trab' },
          { id: 'pipe-hom', from: 'pipeline', to: 'hom-app', label: 'testa' },
          { id: 'pipe-app', from: 'pipeline', to: 'app', label: 'publica' },
          { id: 'hom-app-banco', from: 'hom-app', to: 'hom-banco' },
        ],
        trace: [
          { link: 'pipe-hom', kind: 'req' },
          { link: 'hom-app-banco', kind: 'res', note: 'passou' },
          { link: 'pipe-app', kind: 'req' },
          { link: 'bal-app', kind: 'req' },
          { link: 'app-banco', kind: 'falha', note: 'dois pets: erro' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/14-ambientes-e-paridade'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Configuração e segredos?',
      prompt: 'A senha do banco da homologação e a do banco de produção: iguais ou diferentes? E onde ficam?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'iguais',
          label: 'Iguais, para o teste ser fiel, guardadas no cofre de segredos',
          consequence: 'Quem tem acesso à homologação, que é muita gente, passa a ter a chave da produção. E um teste mal apontado apaga dado de cliente de verdade.',
          hud: {},
        },
        {
          id: 'diferentes',
          label: 'Diferentes, cada uma fora do código, no seu lugar',
          consequence: 'Isso: o código é o mesmo nos dois lugares; o que muda é a configuração que ele lê ao iniciar, e cada lugar tem os seus segredos.',
          hud: {},
        },
        {
          id: 'codigo',
          label: 'Diferentes, cada uma escrita no código da sua versão',
          consequence: 'Aí são duas versões do código, uma para cada lugar, e a senha da produção fica à vista de quem lê o código.',
          hud: {},
        },
      ],
      recommended: 'diferentes',
      explanation: [
        'Guarde a ideia: o **mesmo código** vai à homologação e à produção, e só a configuração muda. Ela vai voltar daqui a pouco.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'deriva',
      kind: 'solucao',
      short: 'Diferenças',
      title: 'O que separa os dois lugares',
      body: [
        'Lado a lado, a homologação e a produção têm três diferenças: o tipo de banco (leve e na memória contra o de produção), o tamanho (1 instância contra 4, sem balanceador) e os dados (50 agendamentos contra 3 milhões).',
        'E há uma quarta, que ninguém lembrava: há dois meses, numa noite de problema, alguém aumentou à mão o tempo que o banco de produção espera por uma consulta. Na homologação, nunca. Cada ajuste feito só de um lado afasta os dois um pouco mais, sem ninguém notar.',
      ],
      conceitos: [
        {
          id: 'deriva-de-ambiente',
          termo: 'Deriva',
          texto: 'Quando a homologação e a produção se afastam aos poucos, por ajustes feitos à mão só de um lado. Ninguém decide a diferença; ela aparece, e o teste deixa de valer sem aviso.',
          formas: ['derivas'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Ajuste feito à mão numa noite de problema vira diferença que ninguém lembra. Se precisa mudar, muda pelo mesmo caminho nos dois lados.' },
      diff: [
        { op: '+', text: 'Diferenças: tipo de banco, tamanho, dados' },
        { op: '+', text: 'Ajuste à mão só na produção (deriva)' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'banco', meta: 'ajustado à mão' }],
      },
      aprofundar: ['infraestrutura-e-runtime/14-ambientes-e-paridade'],
      objetivo: 2,
    },
    {
      id: 'o-que-igualar',
      kind: 'decisao',
      short: 'Igualar',
      title: 'O que deixar igual',
      prompt: 'O que a homologação da Bicho Feliz deve ter igual à produção?',
      body: [
        'O painel mostra os defeitos que passam pelo teste e chegam à produção, o custo da homologação e se algum dado pessoal de cliente vai parar nela.',
      ],
      conceitos: [
        {
          id: 'paridade-de-ambientes',
          termo: 'Paridade',
          texto: 'A homologação se comportar como a produção no que importa para o teste: o mesmo código, o mesmo tipo e versão de banco, a mesma forma de configuração. Não é ser igual em tudo; é saber cada diferença e por que ela existe.',
        },
        {
          id: 'artefato',
          termo: 'Artefato',
          texto: 'O pacote pronto da versão, gerado uma vez pelo pipeline e levado igual à homologação e à produção. A configuração entra de fora, ao iniciar; o artefato não muda de um lugar para o outro.',
          formas: ['artefatos'],
        },
      ],
      options: [
        {
          id: 'copia',
          label: 'Uma cópia inteira do banco de produção, para a homologação ficar idêntica',
          consequence: 'O defeito dos dois pets aparece, mas nomes, telefones e endereços de 40 mil clientes passam a morar num lugar que todo o time usa para testar. E o primeiro lembrete de teste sai por SMS para um cliente de verdade. Custo: 250 + 600 + 150 = R$ 1.000.',
          hud: { escapam: 1, custo: 1000, vazamento: 2 },
          scene: {
            update: [{ id: 'hom-banco', label: 'Banco', meta: 'dados reais', state: 'falha' }],
          },
        },
        {
          id: 'tamanho',
          label: 'O mesmo tamanho da produção, 4 instâncias, com o banco leve de hoje',
          consequence: '4 × 250 + 150 = R$ 1.150 por mês, e o defeito dos dois pets passa de novo: ele era do banco, não do tamanho. Continuam ≈3 defeitos por mês.',
          hud: { custo: 1150 },
          scene: { update: [{ id: 'hom-app', meta: '4 instâncias' }] },
        },
        {
          id: 'pacote-proprio',
          label: 'O mesmo tipo de banco, mas um pacote só da homologação, com os endereços de teste no código',
          consequence: 'O banco ajuda, mas o que foi testado não é o que vai ao ar: o pacote da produção é gerado de novo, com outro código dentro. ≈2 defeitos por mês ainda escapam pela diferença entre os dois pacotes.',
          hud: { escapam: 2, custo: 500 },
          scene: {
            update: [
              { id: 'hom-banco', label: 'Banco', meta: 'mesmo tipo' },
              { id: 'pipeline', meta: 'dois pacotes', state: 'falha' },
            ],
          },
        },
        {
          id: 'mesmo',
          label: 'O mesmo pacote e o mesmo tipo de banco, 2 instâncias, as mesmas chaves de configuração',
          consequence: '2 instâncias menores (2 × R$ 100), um banco pequeno do mesmo tipo e versão (R$ 150) e o resto (R$ 150): R$ 500 por mês. O defeito dos dois pets aparece no teste. ≈1 defeito por mês ainda escapa.',
          hud: { escapam: 1, custo: 500 },
        },
      ],
      recommended: 'mesmo',
      explanation: [
        'Isso é **paridade**: igual no que muda o comportamento (o código, o tipo e a versão do banco, a forma da configuração), menor no que só muda o volume. O pipeline gera o pacote uma vez, o **artefato**, e leva o mesmo à homologação e à produção; só os endereços e as senhas entram de fora.',
        'Copiar o banco de produção resolve o teste e cria outro problema: dados pessoais num lugar sem a proteção da produção. Os dados de teste são inventados, com a mesma forma dos de verdade (clientes com um, dois e três pets).',
      ],
      diff: [
        { op: '~', text: 'Homologação: banco do mesmo tipo e versão, 2 instâncias' },
        { op: '+', text: 'Um artefato só, levado igual aos dois lugares' },
        { op: '~', text: 'Defeitos que escapam: 3 → 1 por mês' },
      ],
      hud: { escapam: 1, custo: 500 },
      scene: {
        update: [
          { id: 'hom-app', meta: '2 instâncias' },
          { id: 'hom-banco', label: 'Banco', meta: 'mesmo tipo, menor' },
          { id: 'pipeline', meta: 'um artefato' },
        ],
        trace: [
          { link: 'pipe-hom', kind: 'req', note: 'mesmo artefato' },
          { link: 'hom-app-banco', kind: 'falha', note: 'dois pets: erro' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/14-ambientes-e-paridade', 'entrega-continua/04-pipeline-de-implantacao'],
      objetivo: 1,
    },
    {
      id: 'diferenca-declarada',
      kind: 'tradeoff',
      short: 'Anotar',
      title: 'Menor de propósito, e anotado',
      body: [
        'A homologação continua diferente da produção em três pontos, agora **de propósito**: 2 instâncias em vez de 4, um banco pequeno e dados inventados. Cada um está numa lista, com o porquê.',
        '2 instâncias ainda testam o que importa da escala: o balanceador reparte os pedidos e o App não pode guardar nada na memória de uma instância. Com 1 só, esse defeito ficaria escondido. Já 4 seria pagar mais pelo mesmo teste.',
        'O que **não** pode ir junto é o que afeta gente de fora: o trabalhador da homologação manda os lembretes para o destino de teste do serviço de SMS, nunca para um cliente.',
      ],
      conceitos: [
        {
          id: 'diferenca-declarada',
          termo: 'Diferença declarada',
          texto: 'Uma diferença entre a homologação e a produção escolhida de propósito e anotada com o motivo (menos instâncias, dados inventados). A lista diz o que o teste não cobre.',
          formas: ['diferenças declaradas'],
        },
      ],
      diff: [
        { op: '+', text: 'Lista das diferenças: 2 instâncias, banco pequeno, dados inventados' },
        { op: '~', text: 'Lembretes da homologação vão ao destino de teste' },
      ],
      hud: {},
      scene: {
        add: [{ id: 'diferencas', kind: 'arquivo', label: 'Diferenças', col: 4, row: 1, meta: '3 anotadas' }],
      },
      aprofundar: ['infraestrutura-e-runtime/14-ambientes-e-paridade', 'entrega-continua/01-fundamentos-de-entrega-continua'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma clínica vai testar na homologação o lembrete de consulta por SMS. Para onde a homologação deve mandar as mensagens?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'pacientes',
          label: 'Para os pacientes de verdade, que é o único jeito de saber se a mensagem chega',
          consequence: 'Um paciente recebe "sua consulta foi remarcada" sem ter remarcado nada, e liga para a clínica.',
          hud: {},
        },
        {
          id: 'destino-teste',
          label: 'Para o destino de teste do serviço de SMS, com a mesma forma de mensagem',
          consequence: 'Isso: a mensagem sai pelo mesmo caminho e com o mesmo formato, e ninguém de fora a recebe. A diferença fica na lista.',
          hud: {},
        },
        {
          id: 'desligar',
          label: 'Para lugar nenhum: desligar o envio de SMS na homologação',
          consequence: 'Nada chega a ninguém, mas o envio também não é testado: um erro no formato da mensagem só aparece em produção.',
          hud: {},
        },
      ],
      recommended: 'destino-teste',
      explanation: [
        'O mesmo caminho, a mesma forma, outro destino, apontado pela configuração. A diferença é declarada e o teste continua valendo.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'O teste vale o quanto se parece',
      body: [
        'A **homologação** só responde "está pronto?" se tiver **paridade** com a produção: o mesmo **artefato**, o mesmo tipo e versão de banco, a configuração com as mesmas chaves. O que é diferente de propósito vira **diferença declarada**; o que fica diferente sem ninguém decidir é **deriva**. Os defeitos que escapam caíram de 3 para 1 por mês, por R$ 500.',
        'Mas antes de chegar à homologação, o trabalho de três pessoas precisa virar um pacote só. A próxima lição é sobre juntar esse trabalho.',
      ],
      callout: { tone: 'ideia', text: 'Para cada diferença entre o teste e a produção, pergunte: foi escolhida e está anotada?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Diagrama da lição 2: cada pessoa, o seu trabalho, o código do produto e o pipeline.
const time = {
  add: [
    { id: 'rita', kind: 'ator' as const, label: 'Rita', col: 0, row: 0 },
    { id: 'davi', kind: 'ator' as const, label: 'Davi', col: 0, row: 1 },
    { id: 'lia', kind: 'ator' as const, label: 'Lia', col: 0, row: 2 },
    { id: 'ramo-rita', kind: 'arquivo' as const, label: 'Ramo da Rita', col: 1, row: 0, meta: '3 semanas' },
    { id: 'ramo-davi', kind: 'arquivo' as const, label: 'Ramo do Davi', col: 1, row: 1, meta: '3 semanas' },
    { id: 'ramo-lia', kind: 'arquivo' as const, label: 'Ramo da Lia', col: 1, row: 2, meta: '3 semanas' },
    { id: 'codigo', kind: 'arquivo' as const, label: 'Código do produto', col: 2, row: 1 },
    { id: 'pipeline', kind: 'servico' as const, label: 'Pipeline', col: 3, row: 1, meta: 'testes: 8 min' },
    { id: 'app', kind: 'servico' as const, label: 'App', col: 4, row: 1, meta: '4 instâncias' },
  ],
  addLinks: [
    { id: 'rita-ramo', from: 'rita', to: 'ramo-rita' },
    { id: 'davi-ramo', from: 'davi', to: 'ramo-davi' },
    { id: 'lia-ramo', from: 'lia', to: 'ramo-lia' },
    { id: 'ramo-rita-cod', from: 'ramo-rita', to: 'codigo' },
    { id: 'ramo-davi-cod', from: 'ramo-davi', to: 'codigo' },
    { id: 'ramo-lia-cod', from: 'ramo-lia', to: 'codigo' },
    { id: 'cod-pipe', from: 'codigo', to: 'pipeline' },
    { id: 'pipe-app', from: 'pipeline', to: 'app', label: 'publica' },
  ],
};

export const integracaoContinua = {
  id: 'integracao-continua',
  locale: 'pt-br',
  title: 'Integração contínua',
  summary: 'Cada mudança é testada antes de entrar.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Juntar o trabalho de todos num ramo só, todo dia, em pedaços pequenos',
    'Conferir cada junção com os testes, num build que cabe em minutos',
    'Tratar o build quebrado como prioridade de todos',
  ],
  premises: [
    { id: 'P1', text: 'O time da Bicho Feliz tem 3 pessoas (Rita, Davi e Lia). O "pacote de banhos" levou 3 semanas, cada pessoa no seu ramo.' },
    { id: 'P2', text: 'Juntar os três ramos levou 2 dias de uma pessoa: 16 h. O build ficou quebrado da quinta à tarde à sexta à noite: ≈12 h naquela semana.' },
    { id: 'P3', text: 'O pipeline compila e roda os testes de unidade e de integração em ≈8 min. Os testes que abrem o site e clicam como o cliente levam mais ≈40 min.' },
    { id: 'P4', text: 'Juntando todo dia, cada pessoa junta 2 a 3 vezes: ≈8 junções por dia.' },
  ],
  metrics: [metricasMudar.junta, metricasMudar.vermelho, metricasMudar.build],
  steps: [
    {
      id: 'pacote',
      kind: 'problema',
      short: 'Pacote',
      title: 'Três semanas separados, dois dias para juntar',
      body: [
        'O "pacote de banhos" (banho, tosa e hidratação com desconto) foi dividido em três partes. Rita, Davi e Lia trabalharam 3 semanas cada um numa cópia separada do código, um **ramo**, para um não atrapalhar o outro.',
        'Na quinta, chegou a hora de juntar. Os três tinham mexido no mesmo cálculo de preço, de jeitos diferentes. Juntar levou 2 dias inteiros de uma pessoa (16 h), e o agendamento quebrou na sexta: a parte da Lia contava com um campo que o Davi tinha renomeado.',
      ],
      conceitos: [
        {
          id: 'ramo-longo',
          termo: 'Ramo longo',
          texto: 'Trabalho feito por dias ou semanas numa cópia separada do código, sem juntar com o dos outros. Cada dia a mais aumenta a diferença e adia a dor de juntar para o fim, quando ela é maior.',
          formas: ['ramos longos'],
        },
      ],
      diff: [
        { op: '+', text: '3 ramos de 3 semanas, juntados na quinta' },
        { op: '+', text: 'Juntar: 16 h; agendamento quebrado na sexta' },
      ],
      hud: { junta: 16, vermelho: 12 },
      hudTargets: { junta: 2, vermelho: 2 },
      scene: {
        ...time,
        trace: [
          { link: 'ramo-rita-cod', kind: 'req' },
          { link: 'ramo-davi-cod', kind: 'req' },
          { link: 'ramo-lia-cod', kind: 'falha', note: 'conflito no preço' },
          { link: 'cod-pipe', kind: 'falha', note: 'quebrou' },
        ],
      },
      aprofundar: ['entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Testes automatizados?',
      prompt: 'Que testes devem rodar a cada mudança que alguém junta ao código?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'tela',
          label: 'Só os que abrem o site e clicam em tudo, do jeito que o cliente faria',
          consequence: 'Pegam muito, mas são lentos e quebram por qualquer mudança de tela. Rodando só eles, cada mudança espera quase uma hora.',
          hud: {},
        },
        {
          id: 'piramide',
          label: 'Muitos de unidade e poucos de integração, com o banco de verdade',
          consequence: 'Isso: os de unidade conferem cada regra em segundos, e os de integração conferem as partes juntas, com um banco do mesmo tipo do de produção.',
          hud: {},
        },
        {
          id: 'mao',
          label: 'Nenhum automático: alguém testa tudo à mão antes de cada deploy',
          consequence: 'Com 10 deploys por mês, alguém passa dias clicando, e o que ninguém lembra de testar passa.',
          hud: {},
        },
      ],
      recommended: 'piramide',
      explanation: [
        'É a pirâmide de testes. Esses ≈8 min de testes já existem na Bicho Feliz; o problema é **quando** eles rodam: só no fim das 3 semanas.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'como-juntar',
      kind: 'decisao',
      short: 'Juntar',
      title: 'Como trabalhar daqui para frente',
      prompt: 'O próximo pacote começa segunda. Como o time deve juntar o trabalho?',
      body: [
        'O painel mostra o tempo para juntar o trabalho de um pacote, as horas por semana com o build quebrado e quanto tempo o pipeline leva para conferir cada mudança.',
      ],
      conceitos: [
        {
          id: 'linha-principal',
          termo: 'Linha principal',
          texto: 'O ramo único que representa o produto agora: é dele que sai cada versão. Todo trabalho termina nele, e quanto antes, melhor.',
        },
        {
          id: 'build-verde',
          termo: 'Build verde',
          texto: 'O pipeline compilou a versão e todos os testes passaram. "Quase verde", com um teste falhando, é vermelho.',
          formas: ['builds verdes'],
        },
      ],
      options: [
        {
          id: 'fim',
          label: 'Seguir juntando no fim, com uma pessoa só para resolver os conflitos',
          consequence: 'O Davi vira o "juntador": 12 h por pacote em vez de 16, e ele resolve conflitos em código que não escreveu. O build continua quebrando na semana da junção.',
          hud: { junta: 12 },
          scene: { update: [{ id: 'codigo', meta: 'Davi junta tudo', state: 'sobrecarga' }] },
        },
        {
          id: 'noite',
          label: 'Juntar todo dia, mas rodar os testes uma vez só, à noite',
          consequence: 'Juntar fica rápido (≈1 h por pacote, aos poucos), mas o defeito de uma tarde só aparece de manhã, no meio de ≈8 junções suspeitas. Duas vezes por semana o build fica ≈15 h quebrado: ≈30 h por semana.',
          hud: { junta: 1, vermelho: 30 },
          scene: { update: [{ id: 'pipeline', meta: 'testes às 22h', state: 'adiado' }] },
        },
        {
          id: 'tela',
          label: 'Juntar todo dia, rodando antes de cada junção também os testes que clicam na tela',
          consequence: 'Cada junção espera 8 + 40 ≈ 50 min. O time junta menos para não esperar, e os pedaços voltam a ficar grandes: ≈6 h por pacote.',
          hud: { junta: 6, build: 50 },
          scene: { update: [{ id: 'pipeline', meta: 'testes: 50 min', state: 'sobrecarga' }] },
        },
        {
          id: 'todo-dia',
          label: 'Juntar todo dia, em pedaços pequenos, com os testes rodando a cada junção',
          consequence: 'Cada junção é pequena e conferida em ≈8 min. Juntar vira minutos por dia (≈1 h somando o pacote todo), e quem quebra o build fica sabendo enquanto ainda lembra o que fez.',
          hud: { junta: 1, vermelho: 1, build: 8 },
        },
      ],
      recommended: 'todo-dia',
      explanation: [
        'Todos juntam na **linha principal**, o ramo de onde sai cada versão, pelo menos uma vez por dia. A cada junção, o pipeline roda os testes; só segue o que fica com **build verde**. O conflito aparece no mesmo dia, entre duas mudanças pequenas, e se resolve em minutos.',
        'Rodar os testes só à noite junta rápido e descobre devagar. Rodar tudo, inclusive os testes de tela, descobre tudo e espera demais: o time foge da espera juntando menos.',
      ],
      diff: [
        { op: '~', text: 'Ramos de 3 semanas → mudanças de algumas horas' },
        { op: '+', text: 'Testes a cada junção; só segue build verde' },
        { op: '~', text: 'Juntar: 16 → ≈1 h por pacote' },
      ],
      hud: { junta: 1, vermelho: 1, build: 8 },
      scene: {
        update: [
          { id: 'ramo-rita', label: 'Mudança do dia', meta: 'horas' },
          { id: 'ramo-davi', label: 'Mudança do dia', meta: 'horas' },
          { id: 'ramo-lia', label: 'Mudança do dia', meta: 'horas' },
          { id: 'codigo', label: 'Linha principal' },
          { id: 'pipeline', meta: 'a cada junção' },
        ],
        trace: [
          { link: 'ramo-davi-cod', kind: 'req' },
          { link: 'cod-pipe', kind: 'req' },
          { link: 'cod-pipe', kind: 'res', reverse: true, note: 'verde: 8 min' },
        ],
      },
      aprofundar: ['entrega-continua/02-integracao-continua', 'entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao'],
      objetivo: 0,
    },
    {
      id: 'todo-dia',
      kind: 'solucao',
      short: 'Todo dia',
      title: 'Juntar todo dia, mesmo o que não terminou',
      body: [
        'Juntar tudo na linha principal pelo menos uma vez por dia, com cada junção conferida sozinha pelo pipeline, tem nome: **integração contínua**.',
        'E o que ainda não terminou? Entra no código assim mesmo, **sem botão na tela**: o cálculo do pacote de banhos está lá, testado, mas nenhum cliente chega até ele. Ligar a novidade para os clientes é outro passo, assunto de uma lição adiante.',
        'O que segura a integração contínua é o tempo do build. Se cada junção espera 50 min, ninguém junta três vezes por dia. Os ≈8 min de hoje cabem no teto de ≈10 min; os testes de tela rodam depois, uma vez por versão, antes da homologação.',
      ],
      conceitos: [
        {
          id: 'integracao-continua',
          termo: 'Integração contínua',
          texto: 'Todo mundo junta o próprio trabalho na linha principal pelo menos uma vez por dia, e cada junção é conferida sozinha pelo pipeline: compila e roda os testes. O problema aparece no mesmo dia, pequeno.',
        },
        {
          id: 'tempo-do-build',
          termo: 'Tempo do build',
          texto: 'Quanto o pipeline leva para compilar e rodar os testes de uma junção. Com mais de ≈10 min, o time passa a juntar menos para não esperar, e os pedaços voltam a crescer.',
        },
      ],
      diff: [
        { op: '+', text: 'Parte inacabada entra sem botão na tela' },
        { op: '+', text: 'Testes de tela: uma vez por versão, depois do build' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'pipeline', meta: 'build: 8 min' }],
        trace: [
          { link: 'ramo-rita-cod', kind: 'req' },
          { link: 'ramo-lia-cod', kind: 'req' },
          { link: 'cod-pipe', kind: 'res', reverse: true, note: 'verde' },
        ],
      },
      aprofundar: ['entrega-continua/02-integracao-continua', 'entrega-continua/01-fundamentos-de-entrega-continua'],
      objetivo: 1,
    },
    {
      id: 'parar-a-linha',
      kind: 'tradeoff',
      short: 'Vermelho',
      title: 'Build vermelho para tudo',
      body: [
        'Terça, 15h: a junção da Lia deixa o build vermelho. Rita e Davi ainda podem juntar o que estão fazendo? Se juntarem, o vermelho fica no meio de três mudanças, e ninguém sabe mais qual quebrou.',
        'A regra é outra: com o build vermelho, consertar vira a prioridade do time. Se o conserto não sai em ≈10 min, a mudança da Lia é desfeita, a linha volta a verde e ela conserta com calma. O custo é parar 10 min; o ganho é a linha principal sempre pronta para virar versão.',
      ],
      conceitos: [
        {
          id: 'parar-a-linha',
          termo: 'Parar a linha',
          texto: 'Build vermelho é prioridade de todos: ninguém junta nada até ele voltar a verde. Conserta-se em minutos ou desfaz-se a mudança que quebrou; nunca se desliga o teste para passar.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Desligar o teste que falha "só por hoje" deixa a linha verde e o defeito dentro.' },
      diff: [{ op: '+', text: 'Vermelho: consertar em ≈10 min ou desfazer a mudança' }],
      hud: {},
      scene: {
        update: [{ id: 'ramo-lia', meta: 'desfeita' }],
        trace: [
          { link: 'ramo-lia-cod', kind: 'falha', note: 'vermelho' },
          { link: 'ramo-lia-cod', kind: 'res', reverse: true, note: 'desfeita' },
          { link: 'cod-pipe', kind: 'res', reverse: true, note: 'verde de novo' },
        ],
      },
      aprofundar: ['entrega-continua/02-integracao-continua'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'No app de uma biblioteca, com 2 pessoas, o build está vermelho há 2 dias "por causa de um teste chato que falha às vezes". O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'desligar',
          label: 'Desligar o teste para o build voltar a verde e seguir',
          consequence: 'O build fica verde e o que o teste conferia passa a não ser conferido por ninguém. Se o defeito era real, ele vai ao ar.',
          hud: {},
        },
        {
          id: 'ignorar',
          label: 'Seguir juntando: todo mundo já sabe que esse vermelho é do teste chato',
          consequence: 'Com o vermelho virando normal, o próximo vermelho de verdade passa despercebido no meio dele.',
          hud: {},
        },
        {
          id: 'parar',
          label: 'Parar: consertar o teste hoje ou desfazer a mudança que o quebrou',
          consequence: 'Isso: o vermelho é prioridade. Se o teste falha às vezes sem motivo, alguém fica dono de consertá-lo hoje; desligar sem dono não é opção.',
          hud: {},
        },
      ],
      recommended: 'parar',
      explanation: [
        'Vermelho que dura dias ensina o time a ignorar o vermelho. Parar a linha vale para o time de 2 como para o de 200.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Pequeno, todo dia, verde',
      body: [
        'Em vez de **ramos longos**, o time junta na **linha principal** todo dia, em pedaços pequenos, e cada junção roda os testes: é a **integração contínua**. Só segue **build verde**; vermelho é **parar a linha**. O **tempo do build** fica em ≈8 min para ninguém fugir da espera. Juntar caiu de 16 h para ≈1 h por pacote.',
        'O build verde diz que a versão passou nos testes. Mas como trocar a versão que está no ar sem tirar o site do ar? É a próxima lição.',
      ],
      callout: { tone: 'ideia', text: 'Se juntar dói, junte mais vezes: a dor cresce com o tamanho do que se junta.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const estrategiasDeDeploy = {
  id: 'estrategias-de-deploy',
  locale: 'pt-br',
  title: 'Estratégias de deploy',
  summary: 'Trocar a versão sem tirar o sistema do ar.',
  minutes: 12,
  formato: 'licao',
  modulo,
  objetivos: [
    'Trocar a versão sem parar o site',
    'Mostrar a versão nova a uma fatia pequena e comparar com quem segue na velha, no mesmo horário',
    'Lembrar que, durante a troca, a versão velha e a nova usam o mesmo banco',
  ],
  premises: [
    { id: 'P1', text: 'À tarde, quando entram os deploys, a Bicho Feliz recebe ≈300 agendamentos por hora: 5 por minuto. De manhã, o movimento é parecido.' },
    { id: 'P2', text: 'Hoje cada deploy para as 4 instâncias e sobe a versão nova: 3 min fora do ar. São 10 deploys por mês: 30 min, ou 30 ÷ 43.200 ≈ 0,07% do mês.' },
    { id: 'P3', text: 'Para comparar as opções: a versão nova traz um defeito que faz falhar 1 em 5 agendamentos. Com ele em todos os clientes, 5 × 20% = 1 agendamento com erro por minuto.' },
    { id: 'P4', text: 'O alarme do total toca 30 min depois que o defeito chega a todos os clientes. Trocar instância por instância leva 8 min (2 min cada); voltar do mesmo jeito, outros 8.' },
  ],
  metrics: [metricasMudar.comErro, metricasMudar.fora, metricasMudar.instancias],
  steps: [
    {
      id: 'preco',
      kind: 'problema',
      short: 'Preço',
      title: 'Três minutos fora a cada versão',
      body: [
        'O novo cálculo de preço do banho, a versão 3.8, vai ao ar terça às 14h. O build está verde e a homologação aprovou.',
        'Hoje, cada deploy para as 4 instâncias e sobe a versão nova: 3 min com o site fora do ar. São 10 deploys por mês: 30 min, ≈0,07% do mês, sempre no meio da tarde.',
        'Toda forma de trocar a versão responde quatro perguntas: como os pedidos passam da velha para a nova; quantos clientes um defeito atinge antes de alguém ver; quanto custa voltar; e se a velha e a nova ficam no ar juntas.',
      ],
      diff: [{ op: '+', text: 'Hoje: para tudo, sobe a 3.8, 3 min fora do ar' }],
      hud: { fora: 30, instancias: 4 },
      hudTargets: { 'com-erro': 5, fora: 0 },
      scene: {
        ...loja,
        add: [...loja.add.map((e) => (e.id === 'app' ? { ...e, meta: '3.7 → 3.8', state: 'falha' as const } : e))],
        trace: [
          { link: 'clientes-bal', kind: 'req' },
          { link: 'bal-app', kind: 'falha', note: '3 min fora' },
        ],
      },
      aprofundar: ['entrega-continua/08-estrategias-de-implantacao'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Integração contínua?',
      prompt: 'O build da 3.8 está verde. Então a versão pode ir para todos os clientes de uma vez?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'sim',
          label: 'Sim: verde quer dizer que todos os testes passaram',
          consequence: 'Passaram os testes que existem. O defeito que nenhum teste confere passa verde do mesmo jeito.',
          hud: {},
        },
        {
          id: 'nao',
          label: 'Não: verde só diz que passou nos testes que existem',
          consequence: 'Isso: o build verde é o mínimo para ir ao ar, não a prova de que nada vai quebrar. O resto se descobre com clientes de verdade, e a pergunta é com quantos.',
          hud: {},
        },
        {
          id: 'homolog',
          label: 'Sim, se também passou na homologação, que é igual à produção',
          consequence: 'A homologação tem paridade, mas não tem os 40 mil clientes, os horários de pico nem os pets de verdade.',
          hud: {},
        },
      ],
      recommended: 'nao',
      explanation: [
        'Nenhum teste prova que não há defeito. Por isso o jeito de trocar a versão importa: ele decide quantos clientes veem o defeito que passou.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'duas-formas',
      kind: 'solucao',
      short: 'Sem parar',
      title: 'Duas formas de trocar sem parar',
      body: [
        'A primeira: trocar **uma instância por vez**. Sobe uma 3.8, o balanceador passa a mandar pedidos para ela, e só então uma 3.7 sai. Em 8 min, as 4 estão trocadas, sem o site parar. Se der errado, volta do mesmo jeito, em outros 8.',
        'A segunda: subir **4 instâncias 3.8 ao lado** das 4 que estão no ar e, quando estiverem prontas, trocar o balanceador de uma vez. Voltar é trocar de novo: ≈1 min. O preço é pagar 8 instâncias durante a troca, e todos os clientes passam para a 3.8 no mesmo segundo.',
      ],
      conceitos: [
        {
          id: 'atualizacao-gradual',
          termo: 'Atualização gradual',
          texto: 'Trocar a versão instância por instância, sem parar o site: sobe uma nova, sai uma velha, até trocar todas. Barata, mas o defeito chega a todos em minutos se ninguém parar para olhar.',
          formas: ['atualizações graduais'],
        },
        {
          id: 'azul-verde',
          termo: 'Azul-verde',
          texto: 'Dois conjuntos completos de instâncias, um com a versão no ar (azul) e outro com a nova (verde). O balanceador troca de um para o outro de uma vez, e volta do mesmo jeito, em segundos. Custa o dobro durante a troca.',
        },
      ],
      diff: [
        { op: '+', text: 'Uma por vez: 8 min, sem parar' },
        { op: '+', text: 'Dois conjuntos: troca e volta em ≈1 min, 8 instâncias na troca' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: 'troca uma a uma', state: undefined }],
        trace: [{ link: 'bal-app', kind: 'req', note: '3.7 e 3.8' }],
      },
      aprofundar: ['entrega-continua/08-estrategias-de-implantacao'],
      objetivo: 0,
    },
    {
      id: 'como-trocar',
      kind: 'decisao',
      short: 'Trocar',
      title: 'Como pôr a 3.8 no ar',
      prompt: 'Como pôr a versão 3.8 no ar às 14h?',
      body: [
        'O painel mostra quantos agendamentos dão erro até alguém perceber o defeito e voltar (P3 e P4), os minutos fora do ar por mês e quantas instâncias ficam no ar durante a troca.',
      ],
      conceitos: [
        {
          id: 'deploy-canario',
          termo: 'Canário',
          texto: 'Pôr a versão nova numa fatia pequena dos pedidos (uma instância com 10%, por exemplo) por um tempo, comparar os números dela com os da versão velha e só então crescer. O nome vem do passarinho que os mineiros levavam para sentir o gás antes deles.',
          formas: ['deploy canário', 'canários'],
        },
        {
          id: 'grupo-de-controle',
          termo: 'Grupo de controle',
          texto: 'As instâncias que seguem na versão velha durante o canário, no mesmo horário e com os mesmos clientes. Comparar com elas, e não com a semana passada, separa o efeito da versão do efeito da hora.',
          formas: ['grupos de controle'],
        },
      ],
      options: [
        {
          id: 'gradual',
          label: 'Atualização gradual: instância por instância, uma a cada 2 min',
          consequence: 'Em 8 min, o defeito está em todos. O alarme do total toca 30 min depois, e voltar leva outros 8. Na troca e na volta, metade dos clientes em média: 4 + 30 + 4 = 38 agendamentos com erro.',
          hud: { 'com-erro': 38, fora: 0, instancias: 5 },
          scene: { update: [{ id: 'app', meta: '3.8 em todas', state: 'falha' }] },
        },
        {
          id: 'azul-verde',
          label: 'Azul-verde: 4 instâncias novas ao lado e trocar todas de uma vez',
          consequence: 'Todos os clientes recebem o defeito no mesmo segundo. Voltar leva ≈1 min, mas só depois de alguém notar: 30 + 1 = 31 agendamentos com erro, e 8 instâncias pagas durante a troca.',
          hud: { 'com-erro': 31, fora: 0, instancias: 8 },
          scene: {
            add: [{ id: 'verde', kind: 'servico', label: 'App 3.8', col: 2, row: 0, meta: '4 instâncias', state: 'falha' }],
            addLinks: [{ id: 'bal-verde', from: 'bal', to: 'verde', label: '100%' }],
            update: [{ id: 'app', meta: 'de reserva' }],
          },
        },
        {
          id: 'noite',
          label: 'Do jeito de hoje, parando as 4 instâncias, mas às 3h da manhã, sem clientes',
          consequence: 'Às 3h quase ninguém agenda, mas alguém fica acordado, e os 30 min por mês fora do ar continuam. O defeito chega aos clientes da manhã, todos de uma vez: 30 agendamentos com erro até o alarme, e voltar é parar o site de novo por 3 min.',
          hud: { 'com-erro': 30 },
          scene: { update: [{ id: 'app', meta: 'para às 3h', state: 'adiado' }] },
        },
        {
          id: 'fatia',
          label: 'Uma 3.8 com 10% dos pedidos por 1 h, comparada às outras, antes de crescer',
          consequence: 'Na fatia de 10%, o defeito dá 0,1 erro por minuto. Comparando com as 3.7 a cada 10 min, aos 30 min a diferença é clara (3 erros em 15 agendamentos, contra quase nenhum nos outros 135), e a fatia sai em 1 min: ≈3 agendamentos com erro.',
          hud: { 'com-erro': 3, fora: 0, instancias: 5 },
        },
      ],
      recommended: 'fatia',
      explanation: [
        'É o **canário**: uma instância nova com 10% dos pedidos, um alarme próprio para ela e uma pergunta só: a 3.8 erra mais que a 3.7? As três instâncias que seguem na 3.7, no mesmo horário, são o **grupo de controle**. Se a 3.8 se comporta igual por 1 h, ela cresce para 50% e depois 100%.',
        'O canário pega o defeito com ≈3 clientes em vez de 30. O azul-verde volta mais rápido, mas mostra o defeito a todos primeiro; a troca gradual sem pausa é um canário que não para para olhar.',
      ],
      diff: [
        { op: '+', text: 'Canário: 1 instância 3.8 com 10% dos pedidos por 1 h' },
        { op: '+', text: 'Alarme próprio: 3.8 contra 3.7 no mesmo horário' },
        { op: '~', text: 'Fora do ar: 30 → 0 min por mês' },
      ],
      hud: { 'com-erro': 3, fora: 0, instancias: 5 },
      scene: {
        add: [{ id: 'canario', kind: 'servico', label: 'App 3.8', col: 2, row: 0, meta: '10% dos pedidos' }],
        addLinks: [
          { id: 'bal-canario', from: 'bal', to: 'canario', label: '10%' },
          { id: 'canario-banco', from: 'canario', to: 'banco' },
        ],
        update: [{ id: 'app', label: 'App 3.7', meta: '90% · controle' }],
        trace: [
          { link: 'bal-canario', kind: 'req' },
          { link: 'canario-banco', kind: 'falha', note: '3 em 15: erro' },
          { link: 'bal-app', kind: 'req', note: '0 em 135' },
        ],
      },
      aprofundar: ['entrega-continua/08-estrategias-de-implantacao', 'entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao'],
      objetivo: 1,
    },
    {
      id: 'raio',
      kind: 'tradeoff',
      short: 'Raio',
      title: 'Uma fatia pequena, mas não pequena demais',
      body: [
        'Por que o canário precisa de alarme próprio? Um defeito que falha 20% dos agendamentos numa fatia de 10% aparece como **2%** no total. Diluído assim, o alarme do total nem percebe. Só a comparação da fatia com o grupo de controle mostra a diferença.',
        'E por que não uma fatia de 1%, mais segura? Com 5 agendamentos por minuto à tarde, 1% dá 3 agendamentos numa hora: com 20% de falha, menos de 1 erro esperado. Pouco para separar defeito de azar. 10% dá 30 agendamentos na hora e ≈6 erros contra quase nenhum: dá para decidir.',
        'O início do canário também vira uma marca de mudança no painel: se algo piorar às 14h03, a marca mostra o que mudou às 14h.',
      ],
      conceitos: [
        {
          id: 'raio-de-impacto',
          termo: 'Raio de impacto',
          texto: 'Quantos clientes um defeito atinge antes de alguém perceber e voltar. A fatia do canário limita o raio; o alarme próprio dela decide quanto tempo o raio dura.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Fatia pequena demais não protege: com pouco movimento, o defeito não aparece nos números, e a versão cresce com ele.' },
      diff: [
        { op: '+', text: '10% da tarde: 30 agendamentos por hora, o bastante para comparar' },
        { op: '+', text: 'Marca de mudança no painel ao começar o canário' },
      ],
      hud: {},
      scene: {
        trace: [
          { link: 'bal-canario', kind: 'req', note: '30 por hora' },
          { link: 'bal-app', kind: 'req', note: '270 por hora' },
        ],
      },
      aprofundar: ['entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao'],
      objetivo: 1,
    },
    {
      id: 'duas-versoes',
      kind: 'solucao',
      short: 'Juntas',
      title: 'A velha e a nova no mesmo banco',
      body: [
        'Durante o canário, e também durante a troca uma a uma, a 3.7 e a 3.8 atendem clientes ao mesmo tempo. O banco é um só: um agendamento gravado pela 3.8 pode ser lido pela 3.7 um segundo depois, e o contrário.',
        'A 3.8 grava o preço com o desconto do pacote num campo novo. A 3.7 não conhece o campo e o ignora, sem erro. Se a 3.8 tivesse mudado o formato do preço antigo, a 3.7 mostraria valores errados enquanto as duas estivessem no ar.',
      ],
      conceitos: [
        {
          id: 'versoes-convivendo',
          termo: 'Duas versões no ar ao mesmo tempo',
          texto: 'Durante a troca, a versão velha e a nova atendem juntas e usam o mesmo banco. Cada uma precisa entender o que a outra grava, ou a troca quebra quem ainda está na velha.',
          formas: ['duas versões no ar'],
        },
      ],
      callout: { tone: 'ideia', text: 'Antes de cada versão, pergunte: a versão de agora lê, sem erro, tudo o que a nova vai gravar?' },
      diff: [{ op: '+', text: '3.8 grava o desconto num campo novo; a 3.7 o ignora' }],
      hud: {},
      scene: {
        update: [{ id: 'banco', parts: ['agendamentos', 'pets', 'desconto (3.8)'] }],
        trace: [
          { link: 'canario-banco', kind: 'req', note: 'grava desconto' },
          { link: 'app-banco', kind: 'res', reverse: true, note: '3.7 ignora' },
        ],
      },
      aprofundar: ['entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'O sistema de matrícula de uma faculdade só é usado em duas semanas por semestre. Fora delas, quase ninguém entra. Como trocar a versão em julho?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'canario',
          label: 'Canário com 10% por 1 h, como na Bicho Feliz',
          consequence: 'Em julho, 10% de quase ninguém é ninguém: o canário passa 1 h sem dado para comparar.',
          hud: {},
        },
        {
          id: 'parar',
          label: 'Parar e subir às 3h, testando tudo antes da matrícula',
          consequence: 'Isso: fora da matrícula, 3 min fora do ar não atingem ninguém, e há semanas para achar o defeito antes de o movimento voltar.',
          hud: {},
        },
        {
          id: 'azul-verde',
          label: 'Azul-verde, pagando o dobro de instâncias o semestre todo',
          consequence: 'Volta em segundos, mas paga o dobro para proteger um sistema que, em julho, ninguém está usando.',
          hud: {},
        },
      ],
      recommended: 'parar',
      explanation: [
        'A estratégia segue o movimento: o canário precisa de gente para comparar. Na semana da matrícula, a faculdade não troca versão nenhuma.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Poucos clientes primeiro',
      body: [
        'A **atualização gradual** troca sem parar; o **azul-verde** volta em segundos, pagando o dobro na troca. O **canário** põe a versão nova numa fatia de 10%, compara com o **grupo de controle** no mesmo horário e limita o **raio de impacto**: ≈3 agendamentos com erro em vez de 30 a 38, e o site não sai mais do ar. Durante a troca, há **duas versões no ar** usando o mesmo banco.',
        'Mas mesmo sem parar o site, cada troca de instância ainda derruba alguns pedidos no meio do caminho. A próxima lição é sobre isso.',
      ],
      callout: { tone: 'ideia', text: 'Para cada versão, decida antes: quem vê primeiro, que número decide se cresce e como se volta.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const saudeEDesligamentoGracioso = {
  id: 'saude-e-desligamento-gracioso',
  locale: 'pt-br',
  title: 'Saúde e desligamento gracioso',
  summary: 'Só receber pedido quando pronto, e sair sem derrubar ninguém.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Separar "pode receber pedidos?" de "travou?", sem pôr o banco nas perguntas',
    'Tirar a instância do balanceador antes de ela parar de atender',
    'Terminar os pedidos em andamento antes de sair',
  ],
  premises: [
    { id: 'P1', text: 'À tarde, hora dos deploys, a Bicho Feliz recebe ≈2 requisições por segundo: ≈0,5 por segundo em cada uma das 4 instâncias.' },
    { id: 'P2', text: 'Ao trocar uma instância, a plataforma pede que ela desligue e avisa o balanceador ao mesmo tempo; o aviso leva ≈10 s para fazer efeito. O balanceador também pergunta a cada instância, a cada 5 s, se ela está bem.' },
    { id: 'P3', text: 'A instância nova abre a porta logo ao iniciar, mas leva ≈10 s a mais para abrir as conexões com o banco e ficar pronta. Uma requisição leva até ≈20 s, no pior caso.' },
    { id: 'P4', text: 'Depois de pedir que uma instância desligue, a plataforma que roda as instâncias espera até 40 s; passou disso, encerra à força.' },
  ],
  metrics: [metricasMudar.errosDeploy, metricasMudar.bancoLento],
  steps: [
    {
      id: 'troca',
      kind: 'problema',
      short: 'Troca',
      title: 'Erros a cada troca de instância',
      body: [
        'Com a troca uma a uma, o site não sai mais do ar. Mas a cada deploy, ≈20 clientes ainda veem uma tela de erro. Quando a plataforma pede que uma instância velha desligue, ela fecha na hora. O balanceador só para de mandar pedidos para ela ≈10 s depois (P2), e até lá eles caem: 0,5 por segundo × 10 s × 4 instâncias = **20 erros por deploy**.',
        'E na semana passada, o banco ficou lento por 1 min. O balanceador pergunta a cada instância "está tudo bem?", e a resposta inclui "consigo falar com o banco?". As 4 disseram "não" ao mesmo tempo, e o balanceador tirou as 4: 1 min com o site fora do ar, por causa de um banco que só estava lento.',
      ],
      conceitos: [
        {
          id: 'verificacao-de-saude',
          termo: 'Verificação de saúde',
          texto: 'Uma pergunta que o balanceador ou a plataforma fazem a cada instância, de tempos em tempos, e que dispara uma ação automática: tirar do balanceador, ou reiniciar. O que se pergunta decide o que acontece.',
          formas: ['verificações de saúde'],
        },
      ],
      diff: [
        { op: '+', text: 'Instância velha fecha na hora: 20 erros por deploy' },
        { op: '+', text: 'Verificação inclui o banco: banco lento tira as 4' },
      ],
      hud: { 'erros-deploy': 20, 'banco-lento': 1 },
      hudTargets: { 'erros-deploy': 0, 'banco-lento': 0 },
      scene: {
        add: [
          { id: 'clientes', kind: 'cliente', label: 'Clientes', col: 0, row: 1 },
          { id: 'bal', kind: 'balanceador', label: 'Balanceador', col: 1, row: 1, meta: 'a cada 5 s' },
          { id: 'velha', kind: 'servico', label: 'Instância velha', col: 2, row: 0, meta: 'fecha na hora', state: 'falha' },
          { id: 'app', kind: 'servico', label: 'App', col: 2, row: 1, meta: '3 instâncias' },
          { id: 'nova', kind: 'servico', label: 'Instância nova', col: 2, row: 2, meta: 'abrindo conexões' },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 3, row: 1, parts: ['agendamentos', 'pets'] },
        ],
        addLinks: [
          { id: 'clientes-bal', from: 'clientes', to: 'bal', label: 'agendamentos' },
          { id: 'bal-velha', from: 'bal', to: 'velha' },
          { id: 'bal-app', from: 'bal', to: 'app' },
          { id: 'bal-nova', from: 'bal', to: 'nova' },
          { id: 'velha-banco', from: 'velha', to: 'banco' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'nova-banco', from: 'nova', to: 'banco' },
        ],
        trace: [
          { link: 'clientes-bal', kind: 'req' },
          { link: 'bal-velha', kind: 'falha', note: 'já fechou' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Estratégias de deploy?',
      prompt: 'Durante a atualização gradual da 3.8, quantas versões do App atendem clientes?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'uma',
          label: 'Uma: cada instância troca de versão em segundos',
          consequence: 'Cada instância troca rápido, mas a troca de todas leva minutos, e nesse tempo há instâncias velhas e novas.',
          hud: {},
        },
        {
          id: 'duas',
          label: 'Duas, até a última instância ser trocada',
          consequence: 'Isso: a 3.7 e a 3.8 atendem juntas até a última 3.7 sair, e as duas usam o mesmo banco.',
          hud: {},
        },
        {
          id: 'quatro',
          label: 'Quatro: uma versão diferente em cada instância',
          consequence: 'As instâncias são cópias. Há só duas versões: a que sai e a que entra.',
          hud: {},
        },
      ],
      recommended: 'duas',
      explanation: [
        'E a cada instância trocada, uma sai e outra entra. É nessas duas pontas, a saída e a entrada, que os 20 erros acontecem.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'duas-perguntas',
      kind: 'decisao',
      short: 'Perguntas',
      title: 'O que perguntar a cada instância',
      prompt: 'Que perguntas o balanceador e a plataforma devem fazer a cada instância?',
      body: [
        'O painel mostra os erros por deploy e quanto tempo o site fica fora do ar quando o banco fica lento por 1 min.',
      ],
      conceitos: [
        {
          id: 'prontidao',
          termo: 'Prontidão',
          texto: '"Pode receber pedidos agora?". Só passa depois que a instância abriu as conexões e aqueceu, e volta a falhar quando ela vai desligar. Falhou, o balanceador para de mandar pedidos para ela, sem reiniciar nada.',
        },
        {
          id: 'vivacidade',
          termo: 'Vivacidade',
          texto: '"Travou de um jeito que só reiniciar resolve?". Confere só o próprio processo, nunca o banco: se o banco estiver lento, reiniciar as instâncias não o conserta, e todas reiniciariam juntas.',
        },
      ],
      options: [
        {
          id: 'uma-com-banco',
          label: 'Uma pergunta só, que também testa o banco e reinicia a instância se ela falhar',
          consequence: 'Na próxima lentidão do banco, as 4 falham juntas e reiniciam juntas. Voltam todas ao mesmo tempo, abrindo conexões num banco que já estava lento: 6 min fora do ar em vez de 1.',
          hud: { 'banco-lento': 6 },
          scene: { update: [{ id: 'app', meta: 'reiniciando as 4', state: 'falha' }] },
        },
        {
          id: 'porta',
          label: 'Só conferir se a porta da instância responde',
          consequence: 'Sem o banco na pergunta, a lentidão dele não tira mais ninguém. Mas a instância nova recebe pedidos assim que a porta abre, ≈10 s antes das conexões com o banco (P3): 20 + 4 × 10 × 0,5 = 40 erros por deploy.',
          hud: { 'erros-deploy': 40, 'banco-lento': 0 },
          scene: { update: [{ id: 'nova', meta: 'recebe cedo', state: 'falha' }] },
        },
        {
          id: 'duas',
          label: 'Duas: pode receber pedidos agora? E travou, olhando só o próprio processo?',
          consequence: 'Banco lento deixa as instâncias lentas, mas no balanceador: o site fica devagar por 1 min, não fora. A instância nova só recebe pedidos depois de aquecer. Os 20 erros da saída continuam.',
          hud: { 'banco-lento': 0 },
        },
      ],
      recommended: 'duas',
      explanation: [
        'A primeira pergunta é a **prontidão**: falhou, a instância sai do balanceador e espera, sem reiniciar. A segunda é a **vivacidade**: só falha se o próprio processo travou, e aí a plataforma reinicia. Nenhuma das duas pergunta pelo banco, que é o mesmo para as 4: uma lentidão nele faria todas tomarem a mesma decisão ao mesmo tempo.',
        'Falta a saída: a instância velha ainda fecha na hora. A prontidão ajuda, mas sozinha não resolve.',
      ],
      diff: [
        { op: '+', text: 'Prontidão: aqueceu e não está saindo?' },
        { op: '+', text: 'Vivacidade: o processo travou? (sem banco)' },
        { op: '~', text: 'Banco lento 1 min: 1 → 0 min fora do ar' },
      ],
      hud: { 'banco-lento': 0 },
      scene: {
        update: [
          { id: 'nova', meta: 'pronta? ainda não', state: 'adiado' },
          { id: 'bal', meta: 'pronta?' },
        ],
        trace: [
          { link: 'bal-nova', kind: 'req', note: 'pronta?' },
          { link: 'bal-nova', kind: 'res', reverse: true, note: 'ainda não' },
          { link: 'bal-app', kind: 'req' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao'],
      objetivo: 0,
    },
    {
      id: 'saida',
      kind: 'solucao',
      short: 'Saída',
      title: 'Sair em ordem',
      body: [
        'Quando a plataforma pede que a instância velha desligue, ela não fecha na hora. Segue uma ordem: (1) **continua atendendo** normalmente por ≈10 s, o tempo de o aviso da plataforma chegar ao balanceador (P2); (2) para de aceitar pedidos novos; (3) termina os que estão no meio, até ≈20 s; (4) fecha as conexões com o banco; (5) sai sozinha, antes dos 40 s em que a plataforma a encerraria à força.',
        'Ela também passa a responder "não" na prontidão, mas não é isso que a tira do balanceador: a retirada começou com o pedido para desligar e chega com atraso. Se a instância parasse de atender ao dizer "não", os pedidos desses 10 s cairiam do mesmo jeito.',
        'Com isso, nenhum pedido chega a uma instância fechada nem é cortado no meio: **20 → 0 erros por deploy**.',
      ],
      conceitos: [
        {
          id: 'desligamento-gracioso',
          termo: 'Desligamento gracioso',
          texto: 'Sair sem derrubar ninguém: ao receber o pedido para desligar, a instância sai do balanceador, termina o que estava fazendo, fecha o que abriu e só então encerra, dentro do prazo da plataforma.',
        },
        {
          id: 'espera-de-propagacao',
          termo: 'Esperar o balanceador saber',
          texto: 'Os segundos em que a instância que vai sair ainda atende normalmente, depois do pedido para desligar, até o balanceador parar de mandar pedidos. A retirada começa com o pedido e chega com atraso.',
        },
        {
          id: 'drenar-conexoes',
          termo: 'Drenar',
          texto: 'Parar de aceitar pedidos novos e terminar os que já estão no meio antes de sair, como um caixa que fecha a fila mas atende quem já está nela.',
          formas: ['drena', 'drenagem'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Os 40 s da plataforma são o teto. Esperar + drenar + fechar precisa caber neles, senão a instância é encerrada com pedidos no meio.' },
      diff: [
        { op: '+', text: 'Saída: atende mais 10 s → para de aceitar → drena até 20 s → fecha o banco → sai' },
        { op: '~', text: 'Erros por deploy: 20 → 0' },
      ],
      hud: { 'erros-deploy': 0 },
      scene: {
        update: [
          { id: 'velha', meta: 'drena e sai', state: 'adiado' },
          { id: 'nova', meta: 'pronta', state: 'ok' },
        ],
        trace: [
          { link: 'bal-velha', kind: 'req', note: 'ainda atende' },
          { link: 'velha-banco', kind: 'res', reverse: true, note: 'termina o pedido' },
          { link: 'bal-nova', kind: 'req', note: 'pronta' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/11-desligamento-gracioso', 'infraestrutura-e-runtime/09-inicializacao-do-processo-e-sinais'],
      objetivo: 2,
    },
    {
      id: 'prazo',
      kind: 'tradeoff',
      short: 'Prazo',
      title: 'Quanto esperar',
      body: [
        'A saída em ordem custa tempo: até ≈30 s por instância (10 de espera + 20 de drenagem), ou ≈2 min a mais num deploy de 4 instâncias, trocadas uma a uma. É barato perto de 20 clientes com erro a cada versão.',
        'O limite é o pedido mais longo. Se um relatório do gerente levasse 60 s, ele seria cortado no meio pelos 40 s da plataforma. Aumentar o prazo de todos por causa dele deixaria cada deploy mais lento; o melhor é tirar o relatório da requisição e mandá-lo para a fila de tarefas, que tem a sua própria forma de parar.',
      ],
      diff: [{ op: '~', text: 'Deploy: ≈2 min mais longo; pedidos longos vão para a fila' }],
      hud: {},
      scene: {
        trace: [
          { link: 'bal-app', kind: 'req' },
          { link: 'app-banco', kind: 'req', note: 'até 20 s' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/11-desligamento-gracioso'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'O trabalhador da fila de lembretes recebe o pedido para desligar no meio de um envio. O que ele deve fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'sair',
          label: 'Sair na hora, para não atrasar o deploy de ninguém',
          consequence: 'O lembrete fica pela metade: se a fila não souber que ele não terminou, o cliente nunca recebe.',
          hud: {},
        },
        {
          id: 'pegar-mais',
          label: 'Pegar as tarefas que faltam na fila e enviar todas antes de sair',
          consequence: 'Com 300 lembretes na fila, ele passa dos 40 s e é encerrado à força no meio de um deles.',
          hud: {},
        },
        {
          id: 'terminar',
          label: 'Parar de pegar tarefas, terminar a atual ou devolvê-la à fila',
          consequence: 'Isso: o envio atual termina dentro do prazo ou volta para a fila, e outro trabalhador o faz. Como a tarefa é idempotente, repetir não manda dois lembretes.',
          hud: {},
        },
      ],
      recommended: 'terminar',
      explanation: [
        'A mesma saída em ordem, com a fila no lugar do balanceador: para de pegar trabalho novo, termina ou devolve o que está no meio, e sai dentro do prazo. A idempotência cobre o caso em que a tarefa é repetida.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Entrar pronto, sair em ordem',
      body: [
        'Cada instância responde a duas **verificações de saúde**: a **prontidão** (pode receber pedidos?) e a **vivacidade** (travou?), nenhuma delas sobre o banco. Ao sair, faz o **desligamento gracioso**: diz que não está pronta, **espera o balanceador saber**, **drena** os pedidos e sai. Erros por deploy caíram de 20 para 0, e um banco lento não tira mais o site do ar.',
        'Agora a versão nova entra e sai sem ninguém ver. Mas pôr o código no ar não precisa significar mostrar a novidade a todos. É a próxima lição.',
      ],
      callout: { tone: 'ideia', text: 'Para cada verificação, pergunte: se ela falhar nas 4 instâncias ao mesmo tempo, o que acontece?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const liberacaoGradual = {
  id: 'liberacao-gradual',
  locale: 'pt-br',
  title: 'Liberação gradual',
  summary: 'Ligar uma mudança aos poucos.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Separar pôr o código no ar de mostrar a novidade aos clientes',
    'Abrir a novidade aos poucos, sempre para os mesmos clientes',
    'Ter um jeito de desligar a novidade em segundos, e tirá-lo do código quando não servir mais',
  ],
  premises: [
    { id: 'P1', text: 'A Bicho Feliz tem 40 mil clientes cadastrados. O "banho recorrente" (o mesmo banho a cada 15 dias) está no código desde a versão 3.9, sem botão na tela.' },
    { id: 'P2', text: 'Na primeira hora em que veem a novidade, 1 em 100 clientes cria um banho recorrente. Com o e-mail de lançamento, 1 em 40.' },
    { id: 'P3', text: 'Para comparar as opções: a novidade traz um defeito que cria em dobro 1 em 5 banhos recorrentes.' },
    { id: 'P4', text: 'Hoje chegam ≈3 chamados por semana ao suporte sobre o agendamento.' },
  ],
  metrics: [metricasMudar.emDobro, metricasMudar.chamados, metricasMudar.exposicao],
  steps: [
    {
      id: 'pronto',
      kind: 'problema',
      short: 'Pronto',
      title: 'No ar, mas ninguém vê',
      body: [
        'O banho recorrente ficou pronto. O código está no ar desde a versão 3.9, que entrou pelo canário na semana passada, mas sem botão na tela: nenhum cliente chega até ele.',
        'Isso não foi acaso. Pôr o código no ar e mostrar a novidade aos clientes são dois passos, e podem acontecer em dias diferentes. O primeiro é técnico e cuida da versão; o segundo é do produto e cuida de quem vê o quê.',
        'Agora falta o segundo: abrir a novidade para os 40 mil clientes.',
      ],
      conceitos: [
        {
          id: 'implantar-e-liberar',
          termo: 'Implantar não é liberar',
          texto: 'Implantar é pôr o código no ar (o deploy); liberar é mostrar a novidade aos clientes. Separados, o deploy deixa de ser o momento de risco do lançamento, e o lançamento pode ser desfeito sem novo deploy.',
        },
      ],
      diff: [{ op: '+', text: 'Banho recorrente no ar desde a 3.9, sem botão na tela' }],
      hud: { chamados: 3, exposicao: 0 },
      hudTargets: { 'em-dobro': 10, chamados: 3, exposicao: 0 },
      scene: {
        add: [
          { id: 'func', kind: 'pessoas', label: 'Funcionários', col: 0, row: 0, meta: '30 lojas' },
          ...loja.add.map((e) =>
            e.id === 'clientes' ? { ...e, meta: '40 mil' } : e.id === 'app' ? { ...e, meta: '3.9 · sem botão' } : e,
          ),
        ],
        addLinks: [...loja.addLinks],
        trace: [
          { link: 'clientes-bal', kind: 'req' },
          { link: 'bal-app', kind: 'res', reverse: true, note: 'sem botão' },
        ],
      },
      aprofundar: ['entrega-continua/01-fundamentos-de-entrega-continua', 'entrega-continua/07-feature-flags'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Saúde e desligamento gracioso?',
      prompt: 'Uma instância nova da 3.9 acabou de iniciar. A partir de quando ela deve receber pedidos?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'porta',
          label: 'Assim que a porta dela responder',
          consequence: 'A porta abre antes das conexões com o banco: os primeiros pedidos dão erro.',
          hud: {},
        },
        {
          id: 'prontidao',
          label: 'Quando a prontidão passar, depois de aquecer',
          consequence: 'Isso: ela só entra no balanceador quando abriu as conexões e está pronta para atender.',
          hud: {},
        },
        {
          id: 'banco',
          label: 'Quando ela e o banco responderem, juntos, que está tudo bem',
          consequence: 'Com o banco na pergunta, uma lentidão nele tira todas as instâncias de uma vez.',
          hud: {},
        },
      ],
      recommended: 'prontidao',
      explanation: [
        'Entrar pronto vale para a instância. Para a novidade, a pergunta é parecida: a partir de quando, e para quem, ela aparece?',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'como-abrir',
      kind: 'decisao',
      short: 'Abrir',
      title: 'Como abrir para 40 mil clientes',
      prompt: 'Como mostrar o banho recorrente aos 40 mil clientes?',
      body: [
        'O painel mostra quantos agendamentos sairiam em dobro na primeira hora, se a novidade tiver o defeito de P3, os chamados por semana no suporte e se a novidade fica exposta antes da hora.',
      ],
      conceitos: [
        {
          id: 'chave-de-funcionalidade',
          termo: 'Chave de funcionalidade',
          texto: 'Um ponto do código que escolhe entre o comportamento velho e o novo, conforme uma regra que se muda sem novo deploy ("ligado para funcionários e 5% dos clientes"). Desligada, quer dizer "como era antes".',
          formas: ['chaves de funcionalidade'],
        },
        {
          id: 'percentual-estavel',
          termo: 'Percentual estável por cliente',
          texto: 'Cada cliente cai sempre no mesmo grupo, por uma conta feita sobre o número dele. Quem está nos 5% continua neles, e aumentar para 25% só acrescenta gente, sem tirar ninguém.',
          formas: ['percentual estável'],
        },
      ],
      options: [
        {
          id: 'todos',
          label: 'Ligar para os 40 mil clientes às 10h, junto com o e-mail de lançamento',
          consequence: 'O e-mail puxa 1 em 40 na primeira hora: 1.000 banhos recorrentes, e o defeito duplica 200 deles. São 200 clientes com dois banhos no mesmo horário, e 30 lojas ligando para desmarcar.',
          hud: { 'em-dobro': 200 },
          scene: { update: [{ id: 'clientes', meta: '40 mil de uma vez', state: 'falha' }] },
        },
        {
          id: 'sortear',
          label: 'Sortear a cada pedido, com 5% de chance de ver',
          consequence: 'O mesmo cliente vê o botão numa tela e não vê na seguinte; começa um banho recorrente e não acha onde terminar. Chamados: 3 → 40 por semana.',
          hud: { 'em-dobro': 4, chamados: 40 },
          scene: { update: [{ id: 'app', meta: 'aparece e some', state: 'falha' }] },
        },
        {
          id: 'pagina',
          label: 'Deixar a página, no navegador do cliente, decidir se mostra a novidade',
          consequence: 'A regra vai junto com a página, e qualquer cliente que mexa nela liga o botão antes da hora, inclusive quem não devia ver.',
          hud: { exposicao: 1 },
          scene: { update: [{ id: 'clientes', meta: 'ligam sozinhos', state: 'sobrecarga' }] },
        },
        {
          id: 'etapas',
          label: 'Funcionários, depois 5%, 25% e 100% dos clientes, sempre os mesmos',
          consequence: 'Os funcionários testam por um dia. Nos 5%, 2.000 clientes: 20 banhos recorrentes na primeira hora, e o defeito duplica 4. O erro aparece no painel, e a novidade é desligada antes de crescer.',
          hud: { 'em-dobro': 4, chamados: 3, exposicao: 0 },
        },
      ],
      recommended: 'etapas',
      explanation: [
        'O código consulta uma **chave de funcionalidade** antes de mostrar o botão: o servidor decide, não a página. A regra diz para quem fica ligado, e muda sem deploy. O grupo de cada cliente sai de uma conta sobre o número dele, um **percentual estável**: quem viu o botão continua vendo, e 25% são os 5% de antes mais outros 20%.',
        'Ligar para todos junto com o e-mail mistura duas coisas: o risco da novidade e a maior onda de clientes do mês.',
      ],
      diff: [
        { op: '+', text: 'Chave de funcionalidade: funcionários → 5% → 25% → 100%' },
        { op: '+', text: 'Grupo de cada cliente fixo, pelo número dele' },
      ],
      hud: { 'em-dobro': 4, chamados: 3, exposicao: 0 },
      scene: {
        add: [{ id: 'chaves', kind: 'arquivo', label: 'Chaves', col: 2, row: 0, meta: 'recorrente: 5%' }],
        addLinks: [{ id: 'app-chaves', from: 'app', to: 'chaves', label: 'lê' }],
        update: [{ id: 'app', meta: '3.9' }],
        trace: [
          { link: 'clientes-bal', kind: 'req' },
          { link: 'bal-app', kind: 'req' },
          { link: 'app-chaves', kind: 'req', note: 'cliente 18.204?' },
          { link: 'app-chaves', kind: 'res', reverse: true, note: 'nos 5%: mostra' },
        ],
      },
      aprofundar: ['entrega-continua/07-feature-flags', 'entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao'],
      objetivo: 1,
    },
    {
      id: 'desligar',
      kind: 'solucao',
      short: 'Desligar',
      title: 'Um botão para desligar, criado antes',
      body: [
        'Às 10h40, com 5% ligados, o painel mostra banhos recorrentes em dobro. Quem está de plantão desliga a novidade em 10 s, sem deploy: os 2.000 clientes voltam a ver a tela antiga, e o defeito para de duplicar.',
        'Isso só funciona porque a chave para **desligar** foi criada antes do lançamento, é separada da que abre aos poucos (que o produto controla) e o plantão sabe onde ela fica. Cada mudança nela também aparece como marca de mudança no painel.',
      ],
      conceitos: [
        {
          id: 'chave-de-desligamento',
          termo: 'Chave de desligamento',
          texto: 'Uma chave que apaga a novidade para todos em segundos, sem deploy. É criada antes do lançamento, fica separada da chave que abre aos poucos e pode ser usada por quem está de plantão.',
          formas: ['chaves de desligamento'],
        },
      ],
      callout: { tone: 'cuidado', text: '"Desligado" precisa ser exatamente o comportamento de antes. Se a novidade mudou o caminho velho, desligar não volta ao que era.' },
      diff: [{ op: '+', text: 'Chave de desligamento: plantão apaga em 10 s' }],
      hud: {},
      scene: {
        update: [{ id: 'chaves', meta: 'recorrente: não' }],
        trace: [
          { link: 'app-chaves', kind: 'req' },
          { link: 'app-chaves', kind: 'res', reverse: true, note: 'desligado' },
        ],
      },
      aprofundar: ['entrega-continua/07-feature-flags'],
      objetivo: 2,
    },
    {
      id: 'esquecida',
      kind: 'tradeoff',
      short: 'Esquecida',
      title: 'Toda chave tem prazo',
      body: [
        'O defeito foi corrigido, e o banho recorrente chegou a 100% em duas semanas. A chave de liberação agora sempre responde "ligado". Se ninguém a tirar, o código guarda dois caminhos, o velho e o novo, para sempre, e cada mudança no agendamento precisa funcionar nos dois.',
        'Com 20 chaves esquecidas, são milhares de combinações que ninguém testa. Por isso cada chave nasce com dono e prazo ("sai do código 2 semanas depois de 100%"), e tirá-la é uma tarefa como outra qualquer.',
      ],
      conceitos: [
        {
          id: 'chave-esquecida',
          termo: 'Chave esquecida',
          texto: 'Chave que ficou no código depois de cumprir o papel: guarda um caminho que ninguém usa e multiplica os casos a testar. Toda chave de liberação nasce com dono e data para sair.',
          formas: ['chaves esquecidas'],
        },
      ],
      diff: [{ op: '+', text: 'Cada chave: dono e prazo para sair do código' }],
      hud: {},
      scene: {
        update: [{ id: 'chaves', meta: 'sai em 2 semanas' }],
      },
      aprofundar: ['entrega-continua/07-feature-flags'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um banco digital vai mudar o cálculo dos juros mostrado no extrato. O código novo já está no ar. Como abrir?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'virada',
          label: 'Para todos os clientes no dia 1º, junto com o extrato do mês, que todo mundo abre',
          consequence: 'Se o cálculo tiver defeito, todos os extratos do mês saem errados no mesmo dia.',
          hud: {},
        },
        {
          id: 'etapas',
          label: 'Funcionários, depois uma parte fixa dos clientes, com o antigo como "desligado"',
          consequence: 'Isso: os funcionários conferem os próprios extratos, a porcentagem cresce sempre com os mesmos clientes, e desligar volta ao cálculo antigo em segundos.',
          hud: {},
        },
        {
          id: 'escolher',
          label: 'Deixar cada cliente escolher no app qual cálculo prefere ver no extrato',
          consequence: 'Dois cálculos para sempre, escolhidos pelo cliente: a chave nunca sai, e o suporte nunca sabe qual extrato o cliente está vendo.',
          hud: {},
        },
      ],
      recommended: 'etapas',
      explanation: [
        'O mesmo caminho: o código no ar desligado, a chave abre aos poucos para um grupo estável, e desligado é o comportamento de antes.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Ligar aos poucos, desligar num segundo',
      body: [
        '**Implantar não é liberar**: o código entra desligado. A **chave de funcionalidade** abre a novidade para funcionários, depois para um **percentual estável** de clientes, e a **chave de desligamento** apaga tudo em segundos. Uma **chave esquecida** sai do código no prazo. Com o defeito de P3, 4 agendamentos em dobro em vez de 200.',
        'Até aqui, cada mudança foi no código. Mas e quando a mudança é numa tabela de 3 milhões de linhas, com o site aberto? É a próxima lição.',
      ],
      callout: { tone: 'ideia', text: 'Antes de lançar, responda: quem vê primeiro, quem decide crescer e quem pode desligar às 3h.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const migracaoDeEsquemaSemParar = {
  id: 'migracao-de-esquema-sem-parar',
  locale: 'pt-br',
  title: 'Migração de esquema sem parar',
  summary: 'Mudar a tabela com a versão velha e a nova no ar.',
  minutes: 12,
  formato: 'licao',
  modulo,
  objetivos: [
    'Mudar uma tabela grande em passos pequenos, cada um sem travar o site',
    'Não deixar o comando de mudança esperar na frente dos pedidos',
    'Preencher o histórico aos poucos, com o site aberto',
  ],
  premises: [
    { id: 'P1', text: 'A tabela de agendamentos tem 3 milhões de linhas. À tarde, hora do deploy, o App faz ≈2 requisições por segundo que leem ou gravam nela.' },
    { id: 'P2', text: 'Na homologação, com 5 mil agendamentos inventados, criar a coluna nova levou 200 ms.' },
    { id: 'P3', text: 'A latência p99 do agendamento hoje é 300 ms. O time muda tabelas ≈2 vezes por mês.' },
  ],
  metrics: [metricasMudar.falham, metricasMudar.fora, metricasMudar.p99],
  steps: [
    {
      id: 'porte',
      kind: 'problema',
      short: 'Porte',
      title: 'Uma coluna nova numa tabela enorme',
      body: [
        'O preço do banho passa a depender do porte do animal (pequeno, médio, grande), e todo agendamento precisa dizer qual é. Hoje, o tamanho fica num campo de texto livre, "tamanho", que a versão no ar lê. A tabela de agendamentos ganha a coluna "porte", obrigatória e ligada à tabela de portes, para substituí-lo.',
        'Mudanças assim na estrutura do banco são escritas como pequenos scripts numerados (`0042_porte.sql`) e aplicadas pelo pipeline, uma vez em cada banco, num passo próprio antes do deploy. Nunca na partida de cada instância: com 4 instâncias, seriam 4 tentativas ao mesmo tempo.',
        'Na homologação, o script levou 200 ms. Em produção, a tabela tem 3 milhões de linhas e recebe ≈2 requisições por segundo.',
      ],
      conceitos: [
        {
          id: 'migracao-de-esquema',
          termo: 'Migração de esquema',
          texto: 'Um script pequeno e numerado que muda a estrutura do banco (cria coluna, tabela, índice). É aplicado uma vez em cada banco, por um passo próprio do pipeline, e não se edita depois de rodar: corrigir é escrever o próximo.',
          formas: ['migrações de esquema', 'migração', 'migrações'],
        },
      ],
      diff: [
        { op: '+', text: 'Script 0042: coluna "porte", obrigatória, ligada a portes' },
        { op: '+', text: 'Homologação: 200 ms com 5 mil linhas' },
      ],
      hud: { fora: 0, p99: 300 },
      hudTargets: { falham: 0, fora: 0, p99: 500 },
      scene: {
        add: [
          ...loja.add.map((e) => (e.id === 'banco' ? { ...e, meta: '3 mi de linhas' } : e)),
          { id: 'pipeline', kind: 'servico', label: 'Pipeline', col: 2, row: 0 },
          { id: 'script', kind: 'arquivo', label: 'Script 0042', col: 3, row: 0, meta: 'coluna porte' },
        ],
        addLinks: [
          ...loja.addLinks,
          { id: 'pipe-app', from: 'pipeline', to: 'app', label: 'deploy' },
          { id: 'pipe-script', from: 'pipeline', to: 'script' },
          { id: 'script-banco', from: 'script', to: 'banco', label: 'aplica' },
        ],
        trace: [
          { link: 'pipe-script', kind: 'req' },
          { link: 'script-banco', kind: 'req', note: '3 mi de linhas' },
        ],
      },
      aprofundar: ['banco-de-dados/15-migrations-de-schema'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Liberação gradual?',
      prompt: 'A chave do banho recorrente está em 100% há 6 semanas, sem problema. O que fazer com ela?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'deixar',
          label: 'Deixar como está, para o caso de precisar desligar um dia',
          consequence: 'O caminho velho fica no código sem ninguém usar, e cada mudança no agendamento precisa funcionar nos dois.',
          hud: {},
        },
        {
          id: 'tirar',
          label: 'Tirar do código, como estava planejado',
          consequence: 'Isso: a chave cumpriu o papel. O caminho velho sai, e o código volta a ter um caminho só.',
          hud: {},
        },
        {
          id: 'trocar',
          label: 'Trocar a regra para "ligado para todos, exceto funcionários"',
          consequence: 'Uma chave a mais, com uma regra que ninguém vai lembrar por que existe.',
          hud: {},
        },
      ],
      recommended: 'tirar',
      explanation: [
        'Tirar o caminho velho só no fim, quando ninguém mais o usa: a mesma ideia vai valer para colunas de banco.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'como-mudar',
      kind: 'decisao',
      short: 'Mudar',
      title: 'Como mudar a tabela',
      prompt: 'Como criar a coluna "porte", obrigatória, com o site aberto?',
      body: [
        'O painel mostra quantas requisições falham durante a mudança, os minutos fora do ar por mês e a latência p99 do agendamento.',
      ],
      conceitos: [
        {
          id: 'bloqueio-da-tabela',
          termo: 'Bloqueio da tabela inteira',
          texto: 'Algumas mudanças de estrutura fecham a tabela toda enquanto rodam: até a leitura espera. É o primo grande do bloqueio de linha, e numa tabela de milhões de linhas pode durar minutos.',
          formas: ['bloqueio da tabela', 'bloqueios da tabela'],
        },
        {
          id: 'expandir-migrar-contrair',
          termo: 'Expandir, migrar, contrair',
          texto: 'Mudar o banco em três tempos, cada um no seu deploy: acrescentar o novo ao lado do velho (expandir), mover os dados e o código aos poucos (migrar) e só no fim remover ou exigir (contrair). Antes de contrair, a versão anterior ainda funciona.',
        },
      ],
      options: [
        {
          id: 'um-comando',
          label: 'Um comando só, que cria a coluna já obrigatória, rodando no deploy das 14h',
          consequence: 'Na homologação foram 200 ms; aqui, criar a coluna já obrigatória reescreve a tabela inteira, travada por ≈4 min. Os pedidos param esperando, as conexões do App acabam esperando junto, e o site inteiro para: 2 por segundo × 240 s ≈ 480 requisições com erro, e 4 min fora do ar no mês.',
          hud: { falham: 480, fora: 4 },
          scene: { update: [{ id: 'banco', meta: 'travado 4 min', state: 'falha' }] },
        },
        {
          id: 'fechar',
          label: 'Fechar o site à 1h da manhã e fazer a mudança inteira de uma vez, com calma',
          consequence: 'Ninguém agenda à 1h, mas fechar, mudar com calma e conferir leva ≈20 min fora do ar a cada mudança de tabela, 2 vezes por mês: 40 min por mês, e alguém acordado para isso.',
          hud: { falham: 0, fora: 40 },
          scene: { update: [{ id: 'app', meta: 'fechado à 1h', state: 'adiado' }] },
        },
        {
          id: 'copiar',
          label: 'Criar uma tabela nova, já com a coluna, e copiar tudo para ela num comando só',
          consequence: 'A cópia não trava a tabela velha, mas ocupa o banco por ≈30 min: todo agendamento fica lento nesse tempo, p99 de 300 para ≈4.000 ms. E o que foi gravado durante a cópia fica de fora.',
          hud: { falham: 0, p99: 4000 },
          scene: { update: [{ id: 'banco', meta: 'copiando 30 min', state: 'sobrecarga' }] },
        },
        {
          id: 'passos',
          label: 'Em passos: coluna opcional, gravar nela, preencher o antigo, só então exigir',
          consequence: 'Quatro passos, cada um no seu deploy. Criar a coluna opcional é instantâneo; a versão nova grava o porte; o histórico é preenchido aos poucos; e só no fim a coluna vira obrigatória. Nenhum passo trava a tabela por mais que uma fração de segundo.',
          hud: { falham: 0, fora: 0, p99: 300 },
        },
      ],
      recommended: 'passos',
      explanation: [
        'Criar uma coluna já obrigatória reescreve a tabela e faz um **bloqueio da tabela inteira**: até a leitura espera. Com 5 mil linhas são 200 ms; com 3 milhões, minutos. O teste na homologação mediu a velocidade, não o tamanho.',
        'A saída é **expandir, migrar, contrair**: a coluna nasce opcional (expandir), o código e o histórico passam a usá-la (migrar), e ela vira obrigatória só no fim (contrair). Enquanto não contrair, a versão anterior continua funcionando com a tabela nova.',
      ],
      diff: [
        { op: '+', text: '1) coluna opcional · 2) versão grava o porte' },
        { op: '+', text: '3) preencher o histórico · 4) só então obrigatória' },
      ],
      hud: { falham: 0, fora: 0, p99: 300 },
      scene: {
        update: [{ id: 'script', label: 'Scripts 0042-45', meta: 'um por deploy' }],
        trace: [
          { link: 'script-banco', kind: 'req', note: '0042: opcional' },
          { link: 'app-banco', kind: 'req', note: 'grava o porte' },
        ],
      },
      aprofundar: ['entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao', 'banco-de-dados/15-migrations-de-schema'],
      objetivo: 0,
    },
    {
      id: 'fila',
      kind: 'solucao',
      short: 'Fila',
      title: 'Até o passo instantâneo pode travar',
      body: [
        'Criar a coluna opcional é instantâneo, mas precisa da tabela só para si por um instante. Se um relatório do gerente estiver lendo a tabela há 3 min, o comando espera. E, enquanto espera, todo pedido que chega depois para atrás dele, até os que só leem: o site trava sem o comando nem ter começado.',
        'Por isso todo script de mudança recebe um timeout curto, de 2 s, para conseguir a tabela. Não conseguiu, desiste sem estrago e tenta de novo daqui a pouco. Melhor 5 tentativas de 2 s do que uma espera de 3 min com o site parado.',
      ],
      conceitos: [
        {
          id: 'fila-atras-do-bloqueio',
          termo: 'Fila atrás do bloqueio',
          texto: 'O comando que pede a tabela inteira entra na fila e, enquanto espera a vez, faz todos os pedidos que chegam depois esperarem atrás dele. Basta esperar para travar tudo; por isso ele recebe timeout curto e tenta de novo.',
        },
      ],
      callout: { tone: 'cuidado', text: 'A mudança mais rápida trava o site se ficar esperando atrás de uma consulta longa. O que importa é quanto ela espera, não quanto ela dura.' },
      diff: [{ op: '+', text: 'Todo script: timeout de 2 s para pegar a tabela, e tenta de novo' }],
      hud: {},
      scene: {
        add: [{ id: 'relatorio', kind: 'arquivo', label: 'Relatório', col: 4, row: 1, meta: 'lendo há 3 min' }],
        trace: [
          { link: 'script-banco', kind: 'falha', note: '2 s: desiste' },
          { link: 'script-banco', kind: 'req', note: 'tenta de novo' },
        ],
      },
      aprofundar: ['entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao'],
      objetivo: 1,
    },
    {
      id: 'lotes',
      kind: 'solucao',
      short: 'Lotes',
      title: 'Três milhões de linhas, mil por vez',
      body: [
        'O histórico precisa de porte. Um comando que atualiza 3 milhões de linhas de uma vez seguraria a tabela por minutos. Em vez disso, um trabalho em segundo plano atualiza **1.000 linhas por vez**: ≈50 ms de trabalho, 100 ms de pausa, e o próximo lote. São 3.000 lotes × 0,15 s = 450 s, ≈8 min, com o site aberto e o p99 em 300 ms.',
        'O lote é idempotente: só pega linhas ainda sem porte. Se parar no meio, recomeça de onde estava.',
        'A ligação com a tabela de portes, a chave estrangeira, também vai em dois tempos: primeiro é registrada só para as linhas novas, sem conferir as antigas; depois, o banco confere as antigas sem travar a escrita. Por último, a coluna vira obrigatória, também conferida sem travar. O porte do histórico sai do campo "tamanho". E o campo "tamanho", que a versão anterior lia, só sai semanas depois: removido, a versão anterior não volta mais.',
      ],
      conceitos: [
        {
          id: 'preencher-em-lotes',
          termo: 'Preencher em lotes',
          texto: 'Atualizar uma tabela grande em pedaços pequenos (1.000 linhas), com pausa entre eles, por um trabalho que pode parar e recomeçar. Leva mais tempo e não segura a tabela.',
          formas: ['preenchimento em lotes'],
        },
      ],
      diff: [
        { op: '+', text: 'Histórico: 3.000 lotes de 1.000, ≈8 min, site aberto' },
        { op: '+', text: 'Chave estrangeira e obrigatória: registrar agora, conferir depois' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'banco', meta: '1.000 por vez' }],
        trace: [
          { link: 'app-banco', kind: 'req', note: 'lote 1.204' },
          { link: 'app-banco', kind: 'res', reverse: true },
        ],
      },
      aprofundar: ['entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao', 'entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma clínica quer trocar o nome da coluna "telefone" para "celular" na tabela de pacientes, com o sistema no ar. Como fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'renomear',
          label: 'Renomear a coluna de uma vez e publicar a versão que usa "celular" logo depois',
          consequence: 'Entre a mudança e o fim do deploy, as instâncias velhas procuram "telefone" e dão erro. E voltar à versão de antes quebra do mesmo jeito.',
          hud: {},
        },
        {
          id: 'em-passos',
          label: 'Coluna nova, gravar nas duas, preencher, ler da nova, apagar a velha',
          consequence: 'Isso: a cada passo, a versão de antes e a de depois funcionam com o banco. A coluna velha só sai quando nenhuma versão no ar a usa mais.',
          hud: {},
        },
        {
          id: 'domingo',
          label: 'Renomear no domingo às 3h, com o sistema fechado por alguns minutos',
          consequence: 'Funciona, ao preço de fechar o sistema e de alguém acordado, para uma mudança que dá para fazer com ele aberto.',
          hud: {},
        },
      ],
      recommended: 'em-passos',
      explanation: [
        'Renomear é trocar uma coluna por outra. Em passos, nenhuma versão no ar fica sem a coluna que procura.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Acrescentar, mover, remover por último',
      body: [
        'A **migração de esquema** de uma tabela grande não pode fazer um **bloqueio da tabela inteira** nem entrar numa **fila atrás do bloqueio** sem timeout. O caminho é **expandir, migrar, contrair**: a coluna nasce opcional, o código passa a gravá-la, o histórico é preenchido em lotes (**preencher em lotes**, ≈8 min) e só no fim ela vira obrigatória. Zero requisições com erro, zero minutos fora do ar.',
        'Tudo isso deu certo. Mas e quando uma versão vai ao ar e dá errado? É a última lição do módulo.',
      ],
      callout: { tone: 'ideia', text: 'Antes de cada mudança de tabela, pergunte: a versão que está no ar agora continua funcionando depois deste passo?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const voltarAtras = {
  id: 'voltar-atras',
  locale: 'pt-br',
  title: 'Voltar atrás',
  summary: 'Desfazer o deploy ou corrigir para frente.',
  minutes: 12,
  formato: 'licao',
  modulo,
  objetivos: [
    'Diante de uma versão ruim, voltar primeiro e investigar depois',
    'Escolher a saída mais rápida que resolve, na ordem certa',
    'Saber quando voltar não é mais possível, e o pipeline voltar sozinho quando é',
  ],
  premises: [
    { id: 'P1', text: 'A versão 4.2 passou 1 h no canário, das 13h às 14h, e às 14h chegou às 4 instâncias. Ela mudou o pagamento do agendamento e não mexeu no banco.' },
    { id: 'P2', text: 'À tarde, 5 agendamentos por minuto. Com o pagamento lento, 1 em 5 clientes desiste: 1 agendamento perdido por minuto até voltar ao normal.' },
    { id: 'P3', text: 'O pipeline guarda os artefatos das versões anteriores. Há uma cópia do banco feita às 14h.' },
    { id: 'P4', text: 'Entre 14h e 14h20 entraram 20 × 5 = 100 tentativas de agendamento, das quais 80 deram certo (1 em 5 desistiu).' },
  ],
  metrics: [metricasMudar.recuperar, metricasMudar.perdidos, metricasMudar.apagados],
  steps: [
    {
      id: 'lento',
      kind: 'problema',
      short: '14h20',
      title: 'O pagamento ficou lento',
      body: [
        'Terça, 14h20. Desde as 14h, quando a versão 4.2 chegou às 4 instâncias, o p99 do pagamento foi de 300 para **2.500 ms**. A marca de mudança no painel cai exatamente às 14h.',
        'No canário, com 10% dos pedidos, ninguém notou nada. Com todos os pedidos, apareceu: a 4.2 abre uma conexão nova com o serviço de pagamento a cada agendamento, e o serviço passou a responder devagar.',
        'A cada minuto, 1 cliente desiste do agendamento (P2). A Lia, de plantão, precisa decidir o que fazer primeiro.',
      ],
      diff: [
        { op: '+', text: '14h: versão 4.2 em todas as instâncias' },
        { op: '+', text: '14h20: p99 do pagamento 300 → 2.500 ms' },
      ],
      hud: { recuperar: null, perdidos: null, apagados: 0 },
      hudTargets: { recuperar: 10, perdidos: 10, apagados: 0 },
      scene: {
        add: [
          { id: 'lia', kind: 'ator', label: 'Lia', col: 0, row: 0, meta: 'plantão' },
          { id: 'clientes', kind: 'cliente', label: 'Clientes', col: 0, row: 1 },
          { id: 'bal', kind: 'balanceador', label: 'Balanceador', col: 1, row: 1 },
          { id: 'app', kind: 'servico', label: 'App 4.2', col: 2, row: 1, meta: 'p99 2.500 ms', state: 'sobrecarga' },
          { id: 'pagamento', kind: 'externo', label: 'Pagamento', col: 3, row: 1, state: 'sobrecarga' },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 2, row: 2, parts: ['agendamentos', 'pets'] },
          { id: 'pipeline', kind: 'servico', label: 'Pipeline', col: 2, row: 0 },
          { id: 'artefatos', kind: 'arquivo', label: 'Artefatos', col: 3, row: 0, meta: '4.0 · 4.1 · 4.2' },
        ],
        addLinks: [
          { id: 'clientes-bal', from: 'clientes', to: 'bal', label: 'agendamentos' },
          { id: 'bal-app', from: 'bal', to: 'app' },
          { id: 'app-pag', from: 'app', to: 'pagamento', label: 'conexão nova' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'pipe-app', from: 'pipeline', to: 'app' },
          { id: 'pipe-art', from: 'pipeline', to: 'artefatos' },
        ],
        trace: [
          { link: 'clientes-bal', kind: 'req' },
          { link: 'bal-app', kind: 'req' },
          { link: 'app-pag', kind: 'falha', note: '2.500 ms' },
        ],
      },
      aprofundar: ['entrega-continua/12-rollback-e-roll-forward'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Migração de esquema sem parar?',
      prompt: 'O campo velho "tamanho" já foi apagado, no último passo da troca pelo porte. Ainda dá para voltar à versão de antes da troca?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'sim',
          label: 'Sim: o artefato daquela versão continua guardado',
          consequence: 'O artefato está lá, mas ele lê o campo "tamanho", que não existe mais: volta e dá erro em todo agendamento.',
          hud: {},
        },
        {
          id: 'nao',
          label: 'Não: a versão de antes lia o campo que não existe mais',
          consequence: 'Isso: depois de contrair, o banco não serve mais à versão de antes. Por isso o campo velho só sai semanas depois, quando ninguém pensa em voltar.',
          hud: {},
        },
        {
          id: 'backup',
          label: 'Sim, desde que se restaure antes o campo a partir do backup',
          consequence: 'Restaurar o campo traz os valores de quando o backup foi feito, e tudo o que mudou depois some.',
          hud: {},
        },
      ],
      recommended: 'nao',
      explanation: [
        'Voltar uma versão só funciona se o banco ainda serve à versão de antes. A 4.2 de hoje não mexeu no banco: guarde isso.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'o-que-fazer',
      kind: 'decisao',
      short: 'Decidir',
      title: 'O que fazer primeiro',
      prompt: 'São 14h20. O que a Lia deve fazer primeiro?',
      body: [
        'O painel mostra o tempo para voltar ao normal, contado a partir de agora, os agendamentos perdidos desde as 14h20 e os agendamentos legítimos que seriam apagados.',
      ],
      conceitos: [
        {
          id: 'reverter-o-deploy',
          termo: 'Voltar à versão anterior (rollback)',
          texto: 'Pôr no ar de novo o artefato da versão de antes, o mesmo que já rodou, guardado pelo pipeline e não recompilado. Só é seguro se o banco ainda serve a ela.',
          formas: ['voltar à versão anterior', 'volta à versão anterior'],
        },
        {
          id: 'corrigir-para-frente',
          termo: 'Corrigir para frente',
          texto: 'Consertar o defeito e publicar uma versão nova com a correção. É o caminho quando voltar não é seguro, e passa pelo mesmo pipeline e pelo mesmo canário, sem atalho.',
          formas: ['corrige para frente', 'correção para frente'],
        },
      ],
      options: [
        {
          id: 'corrigir',
          label: 'Achar o defeito no código e publicar a correção, pelo canário de sempre',
          consequence: 'Achar, corrigir, testar e passar pelo canário: ≈70 min com o pagamento lento, 1 perdido por minuto: 70 agendamentos perdidos, e uma correção escrita às pressas indo ao ar.',
          hud: { recuperar: 70, perdidos: 70 },
          scene: { update: [{ id: 'lia', meta: 'caçando o defeito' }] },
        },
        {
          id: 'backup',
          label: 'Restaurar a cópia do banco feita antes do deploy das 14h, com tudo como era',
          consequence: 'Restaurar leva ≈45 min com o site fora do ar (45 perdidos, 1 em 5 de quem tentou) e apaga os 80 agendamentos feitos depois das 14h (P4). E, no fim, a 4.2 continua no ar, lenta: falta voltar a versão, mais 5 min.',
          hud: { recuperar: 50, perdidos: 50, apagados: 80 },
          scene: {
            add: [{ id: 'backup', kind: 'armazem', label: 'Backup', col: 3, row: 2, meta: 'cópia das 14h' }],
            addLinks: [{ id: 'backup-banco', from: 'backup', to: 'banco', label: 'restaura' }],
            update: [{ id: 'banco', state: 'falha' }],
          },
        },
        {
          id: 'voltar',
          label: 'Voltar já para a 4.1, que continua guardada, e investigar depois',
          consequence: 'O pipeline põe no ar o artefato da 4.1 em ≈5 min. O p99 volta a 300 ms às 14h25: 5 agendamentos perdidos. A investigação começa com o site normal.',
          hud: { recuperar: 5, perdidos: 5, apagados: 0 },
        },
      ],
      recommended: 'voltar',
      explanation: [
        'Com a 4.2 sem mudança no banco, **voltar à versão anterior** é o caminho mais curto: o mesmo artefato da 4.1, que já rodou ontem, volta em minutos. **Corrigir para frente** fica para quando voltar não é seguro; aqui, é só mais lento.',
        'O backup protege dados, não versões: restaurar o banco não tira a 4.2 do ar, e apaga agendamentos que estavam certos.',
      ],
      diff: [
        { op: '~', text: 'App: 4.2 → 4.1 (artefato guardado) em ≈5 min' },
        { op: '~', text: 'p99 do pagamento: 2.500 → 300 ms às 14h25' },
      ],
      hud: { recuperar: 5, perdidos: 5, apagados: 0 },
      scene: {
        update: [
          { id: 'app', label: 'App 4.1', meta: 'p99 300 ms', state: 'ok' },
          { id: 'pagamento', state: 'ok' },
          { id: 'lia', meta: 'voltou às 14h25' },
        ],
        trace: [
          { link: 'pipe-art', kind: 'req', note: 'artefato 4.1' },
          { link: 'pipe-app', kind: 'req', note: 'volta' },
          { link: 'app-pag', kind: 'res', reverse: true, note: '300 ms' },
        ],
      },
      aprofundar: ['entrega-continua/12-rollback-e-roll-forward'],
      objetivo: 0,
    },
    {
      id: 'ordem',
      kind: 'solucao',
      short: 'Ordem',
      title: 'Do mais rápido ao mais amplo',
      body: [
        'Diante de uma versão ruim, as saídas têm uma ordem, da mais rápida para a mais ampla: (1) **desligar a chave** da novidade, se ela tiver uma (segundos); (2) **tirar os pedidos da versão nova**, se a velha ainda estiver no ar, como no canário (≈1 min); (3) **voltar o artefato** (minutos); (4) só por último, **corrigir para frente**.',
        'Hoje, os dois primeiros não existiam: o pagamento novo não tinha chave, e a 4.2 já estava em todas as instâncias. Por isso a Lia foi direto ao 3. É a mesma regra do incidente: mitigar antes de entender.',
      ],
      conceitos: [
        {
          id: 'ordem-da-mitigacao',
          termo: 'Do mais rápido ao mais amplo',
          texto: 'A ordem das saídas diante de uma versão ruim: desligar a chave, mandar os pedidos para a versão velha ainda no ar, voltar o artefato e, por último, corrigir para frente. Cada degrau custa mais tempo e mais risco que o anterior.',
          formas: ['ordem da mitigação'],
        },
      ],
      diff: [{ op: '+', text: 'Ordem: chave → versão velha no ar → artefato → corrigir' }],
      hud: {},
      scene: {
        trace: [
          { link: 'pipe-art', kind: 'req' },
          { link: 'pipe-app', kind: 'req' },
        ],
      },
      aprofundar: ['entrega-continua/12-rollback-e-roll-forward', 'entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao'],
      objetivo: 1,
    },
    {
      id: 'dois-sentidos',
      kind: 'tradeoff',
      short: 'Sentidos',
      title: 'Quando voltar não dá',
      body: [
        'Voltar à 4.1 foi seguro porque a 4.2 não gravou nada que a 4.1 não entende. A regra é a das duas versões no ar: a nova lê o que a velha grava, e a velha lê o que a nova grava. Os dois sentidos.',
        'Se a 4.2 tivesse passado a gravar o pagamento num formato novo, os 80 agendamentos das 14h às 14h20 estariam nesse formato, e a 4.1 daria erro em cada um. Voltar quebraria mais do que ficar.',
        'Algumas mudanças fecham a porta atrás de si: apagar o campo velho, mandar um e-mail, gravar dado que a versão de antes não lê. Antes de cada uma, o time se pergunta se está pronto para não poder voltar.',
      ],
      conceitos: [
        {
          id: 'compatibilidade-nos-dois-sentidos',
          termo: 'Compatível nos dois sentidos',
          texto: 'A versão nova lê o que a velha grava, e a velha lê o que a nova grava. É o que permite as duas no ar juntas durante a troca e a volta à versão de antes sem quebrar nada.',
          formas: ['compatibilidade nos dois sentidos'],
        },
        {
          id: 'porta-de-mao-unica',
          termo: 'Porta de mão única',
          texto: 'A mudança que, depois de feita, não se desfaz sem perder dado ou incomodar o cliente: coluna apagada, dado num formato que a versão velha não lê, e-mail enviado. Merece mais cuidado e vai sozinha, no fim.',
          formas: ['portas de mão única'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Antes de publicar, confira o que a versão grava: se a de antes não lê, voltar deixou de ser uma opção.' },
      diff: [{ op: '+', text: 'Antes de cada versão: a anterior lê tudo o que esta grava?' }],
      hud: {},
      scene: {
        trace: [
          { link: 'app-banco', kind: 'req', note: 'formato de sempre' },
          { link: 'app-banco', kind: 'res', reverse: true, note: '4.1 lê' },
        ],
      },
      aprofundar: ['entrega-continua/10-compatibilidade-entre-versoes-durante-a-implantacao', 'entrega-continua/12-rollback-e-roll-forward'],
      objetivo: 2,
    },
    {
      id: 'automatica',
      kind: 'solucao',
      short: 'Sozinho',
      title: 'O pipeline volta sozinho',
      body: [
        'Na próxima versão, o canário ganha um segundo papel: se o alarme dele disparar (a fatia nova erra mais ou fica mais lenta que o grupo de controle), o pipeline tira a fatia e volta sozinho, sem esperar alguém acordar.',
        'Uma vez só. Se o alarme continuar depois da volta, o problema não era a versão, e voltar de novo não adianta: o pipeline para e chama quem está de plantão.',
      ],
      conceitos: [
        {
          id: 'reversao-automatica',
          termo: 'Reversão automática',
          texto: 'O pipeline volta sozinho para a versão de antes quando o alarme do canário dispara. Volta uma vez só e, se o alarme continuar, chama alguém em vez de insistir.',
          formas: ['reversões automáticas'],
        },
      ],
      diff: [{ op: '+', text: 'Alarme do canário → pipeline volta sozinho, uma vez' }],
      hud: {},
      scene: {
        update: [{ id: 'pipeline', meta: 'volta sozinho' }],
        trace: [{ link: 'pipe-app', kind: 'req', note: 'alarme: volta' }],
      },
      aprofundar: ['entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao', 'entrega-continua/12-rollback-e-roll-forward'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma loja de roupas publicou a versão que grava o tamanho num formato novo ("M" virou "tam-m"). 300 pedidos já foram gravados assim, e a versão velha não os lê. O checkout está com erro em 5% dos pedidos. O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'voltar',
          label: 'Voltar já à versão de antes, como manda a ordem',
          consequence: 'A versão velha encontra os 300 pedidos em "tam-m" e dá erro em cada um: o erro sai dos 5% e vai para todos os que abrem esses pedidos.',
          hud: {},
        },
        {
          id: 'frente',
          label: 'Corrigir para frente, pelo mesmo pipeline e pelo mesmo canário',
          consequence: 'Isso: a porta já foi atravessada. Uma correção pequena, testada com os pedidos em "tam-m", vai pelo canário como qualquer versão.',
          hud: {},
        },
        {
          id: 'banco',
          label: 'Corrigir os 300 pedidos à mão no banco e então voltar à versão velha',
          consequence: 'Mexer à mão em 300 pedidos com o checkout no ar, sem revisão, pode criar um problema maior que o de agora.',
          hud: {},
        },
      ],
      recommended: 'frente',
      explanation: [
        'A ordem começa por voltar, mas só quando voltar é seguro. Com dado gravado num formato que a versão velha não lê, a saída é corrigir para frente, sem pular o canário.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Voltar primeiro, entender depois',
      body: [
        'Diante de uma versão ruim, a saída vai **do mais rápido ao mais amplo**. **Voltar à versão anterior** trouxe o pagamento de volta em 5 min, com 5 agendamentos perdidos em vez de 70; **corrigir para frente** fica para quando voltar não é seguro. Voltar só funciona se as versões são **compatíveis nos dois sentidos**, e uma **porta de mão única** fecha esse caminho. Com a **reversão automática**, o pipeline volta sozinho quando o canário acusa.',
        'O módulo termina aqui. O caso a seguir junta tudo numa noite de promoção.',
      ],
      callout: { tone: 'ideia', text: 'Antes de cada deploy, saiba responder: como volto, em quantos minutos, e o que voltar não desfaz?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const licoesMudar = [
  ambientesIguais,
  integracaoContinua,
  estrategiasDeDeploy,
  saudeEDesligamentoGracioso,
  liberacaoGradual,
  migracaoDeEsquemaSemParar,
  voltarAtras,
];
