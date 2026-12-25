import type { Case, MetricDef } from './types';

// Lições do módulo 08. Fio condutor: a Quadra Livre, plataforma de reserva de quadras que abre a API para apps parceiros.
// Roteiro em docs/planejamento/modulos/08-abrir-a-api-para-outros.md.
// Números que se repetem entre as lições (as contas de cada uma partem deles):
// - 120 clubes, 600 quadras, 15 horários por dia em cada, 60% reservados: 600 × 15 × 0,6 = 5.400 reservas por dia.
// - 30 apps parceiros: o Racha (peladas), um app de torneios e academias. Sem limite, o app de torneios faz 300 pedidos
//   por segundo e os outros 29 somam 30; com o teto da lição 5, o total fica em ≈40 por segundo.
// - O maior clube tem 20 quadras: 180 reservas por dia, 131.400 em 2 anos.
// - O App roda em 3 instâncias, com banco; a partir da lição 8, em três serviços atrás de uma porta.

const modulo = '08-abrir-a-api-para-outros';

// Uma definição por métrica, para o mesmo número ter o mesmo nome em todas as lições.
export const metricasApi = {
  fantasmas: { id: 'fantasmas', curto: 'Fantasmas', label: 'Reservas fantasmas por semana', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  quebradas: { id: 'quebradas', curto: 'Quebradas', label: 'Integrações de parceiros quebradas', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'alvo' },
  repetidas: { id: 'repetidas', curto: 'Repetidas', label: 'Chamadas repetidas que não têm como dar certo, por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'atividade' },
  p99Pagina: { id: 'p99-pagina', curto: 'p99 página', label: 'Tempo de cada página da lista (p99)', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  puladas: { id: 'puladas', curto: 'Puladas', label: 'Reservas puladas ou repetidas por sincronização', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'alvo' },
  falham: { id: 'falham', curto: 'Falham', label: 'Sincronizações do histórico que falham', unit: '%', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
  quemChamou: { id: 'quem-chamou', curto: 'Quem chamou', label: 'Sabemos qual sistema chamou?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  expostas: { id: 'expostas', curto: 'Expostas', label: 'Credenciais que um vazamento do banco entrega', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'escudo' },
  cortar: { id: 'cortar', curto: 'Cortar', label: 'Tempo para cortar o acesso de um parceiro', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  senhas: { id: 'senhas', curto: 'Senhas', label: 'Senhas de jogadores guardadas por apps', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'escudo' },
  contaAlheia: { id: 'conta-alheia', curto: 'Conta alheia', label: 'Um app pode agir numa conta que não o autorizou?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  vazada: { id: 'vazada', curto: 'Vazada vale', label: 'Permissão vazada continua valendo?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  carga: { id: 'carga', curto: 'Carga', label: 'Carga do serviço de horários', unit: '%', origem: 'calculado', better: 'down', format: 'int', icon: 'nivel' },
  p99Outros: { id: 'p99-outros', curto: 'p99 outros', label: 'Tempo de resposta para os outros parceiros (p99)', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  recusados: { id: 'recusados', curto: 'Recusados', label: 'Pedidos legítimos recusados por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  versoes: { id: 'versoes', curto: 'Versões', label: 'Versões no ar ao mesmo tempo', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'pecas' },
  manutencao: { id: 'manutencao', curto: 'Manutenção', label: 'Horas de manutenção da API por semana', unit: 'h', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  perdidos: { id: 'perdidos', curto: 'Perdidos', label: 'Avisos perdidos por semana', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  p99Cancelar: { id: 'p99-cancelar', curto: 'p99 cancelar', label: 'Tempo para o clube cancelar (p99)', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  atraso: { id: 'atraso', curto: 'Atraso', label: 'Atraso dos avisos aos outros parceiros', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'relogio' },
  semConferencia: { id: 'sem-conferencia', curto: 'Sem conferir', label: 'Rotas sem conferência de chave e limite', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
  acessoIndevido: { id: 'acesso-indevido', curto: 'Indevido', label: 'Acesso indevido possível?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  acrescimo: { id: 'acrescimo', curto: 'A mais', label: 'Tempo a mais em cada pedido', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  entregas: { id: 'entregas', curto: 'Entregas', label: 'Mudanças no ar por semana', unit: '', origem: 'ilustrativo', better: 'up', format: 'int', icon: 'atividade' },
  tratadas: { id: 'tratadas', curto: 'Tratadas', label: 'Ameaças com decisão e dono', unit: '', origem: 'ilustrativo', better: 'up', format: 'int', icon: 'escudo' },
  abuso: { id: 'abuso', curto: 'Abuso', label: 'Abuso do negócio possível?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'bandeira' },
  diasCorrigir: { id: 'dias-corrigir', curto: 'Corrigir', label: 'Dias para corrigir uma falha achada', unit: 'dias', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
} satisfies Record<string, MetricDef>;

// Diagrama comum: os apps parceiros chamam o App da Quadra Livre, que grava no banco.
const quadra = {
  add: [
    { id: 'parceiros', kind: 'externo' as const, label: 'Apps parceiros', col: 0, row: 1, meta: '30' },
    { id: 'app', kind: 'servico' as const, label: 'App', col: 1, row: 1, meta: '3 instâncias' },
    { id: 'banco', kind: 'banco' as const, label: 'Banco', col: 1, row: 2, parts: ['quadras', 'reservas'] },
  ],
  addLinks: [
    { id: 'parceiros-app', from: 'parceiros', to: 'app', label: 'API' },
    { id: 'app-banco', from: 'app', to: 'banco' },
  ],
};

export const desenhoDeApi = {
  id: 'desenho-de-api',
  locale: 'pt-br',
  title: 'Desenho de API',
  summary: 'O contrato que outro sistema vai usar, erros incluídos.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Decidir o que é promessa antes de abrir a API',
    'Desenhar os endereços pelo que o parceiro faz, não pelas tabelas',
    'Responder erros que um programa entende sem ler a frase',
  ],
  premises: [
    { id: 'P1', text: 'A Quadra Livre reserva quadras de society, tênis e areia em 120 clubes: 600 quadras, 15 horários por dia em cada, 60% deles reservados. São 600 × 15 × 0,6 = 5.400 reservas por dia.' },
    { id: 'P2', text: '30 apps parceiros querem reservar pela API: o Racha, que organiza peladas, um app de torneios e algumas academias.' },
    { id: 'P3', text: 'O App roda em 3 instâncias, com banco. Hoje só o site e o app da própria Quadra Livre o chamam.' },
  ],
  metrics: [metricasApi.fantasmas, metricasApi.quebradas, metricasApi.repetidas],
  steps: [
    {
      id: 'tabelas',
      kind: 'problema',
      short: 'Tabelas',
      title: 'Abrir as tabelas para 30 apps',
      body: [
        'Trinta apps querem reservar quadra na Quadra Livre sem passar pelo site: o Racha, que organiza peladas, um app de torneios e algumas academias. A proposta do time é a mais rápida: abrir as tabelas que já existem, do jeito que estão. `GET /tabela_reservas?id=48213` devolve a linha inteira, com as colunas de hoje, e o erro sai como o banco devolve.',
        'Só que, a partir do primeiro parceiro, tudo o que ele consegue ver vira promessa: o nome de cada coluna, o número da reserva em sequência, a ordem da lista, até o texto de um erro. Renomear uma coluna, coisa que o time faz toda semana, passa a quebrar sistemas que ele não controla e nem sabe como foram escritos.',
      ],
      conceitos: [
        {
          id: 'contrato-da-api',
          termo: 'Contrato da API',
          texto: 'Tudo o que o outro sistema consegue observar na API: endereços, nomes e formatos dos campos, códigos de resposta, a ordem de uma lista, até o texto de um erro. O que ele observa, ele usa; por isso se decide por escrito, antes de abrir, o que é garantido.',
          formas: ['contratos da API'],
        },
      ],
      diff: [
        { op: '+', text: '30 apps parceiros querem reservar pela API' },
        { op: '+', text: 'Proposta: abrir as tabelas como estão' },
      ],
      hud: { fantasmas: null, quebradas: null, repetidas: null },
      hudTargets: { fantasmas: 0, quebradas: 0, repetidas: 0 },
      scene: {
        add: quadra.add,
        addLinks: quadra.addLinks,
        trace: [
          { link: 'parceiros-app', kind: 'req', note: '/tabela_reservas' },
          { link: 'app-banco', kind: 'req', note: 'a linha inteira' },
        ],
      },
      aprofundar: ['apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Erros que ajudam?',
      prompt: 'A dona Lúcia pediu 4 sacolas quando só restavam 2, e digitou um CEP que não existe. O servidor recusou as duas coisas. O que a tela mostra?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'geral',
          label: 'Um aviso só: "Não foi possível processar o pedido"',
          consequence: 'Ela não sabe o que corrigir, se o problema é com ela ou com o site. Liga para o suporte, ou desiste.',
          hud: {},
        },
        {
          id: 'juntos',
          label: 'Os dois problemas de uma vez, cada um no seu campo da tela',
          consequence: 'Isso: ela corrige a quantidade e o CEP numa ida só, sem perder o que já tinha digitado.',
          hud: {},
        },
        {
          id: 'primeiro',
          label: 'O primeiro problema; o segundo aparece quando ela corrigir esse',
          consequence: 'Ela corrige a quantidade, envia e só então descobre o CEP. Duas idas onde bastava uma.',
          hud: {},
        },
      ],
      recommended: 'juntos',
      explanation: ['Ali, quem lia o erro era uma pessoa. Agora quem lê é um programa, que não entende frase: precisa de algo que ele possa comparar.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'recursos',
      kind: 'solucao',
      short: 'Recursos',
      title: 'Desenhar pelo que o parceiro faz',
      body: [
        'Em vez das tabelas, o time desenha a API pelo que o parceiro quer fazer: ver os horários livres de uma quadra e reservar um. Cada coisa do negócio ganha um endereço, `/quadras/{id}/horarios` e `/reservas`, e o método do HTTP diz a ação: `GET /quadras/q_81/horarios?data=2027-03-12` lista, `POST /reservas` cria, `DELETE /reservas/rsv_8f3k2` cancela. A tabela pode virar duas por dentro sem mudar nenhum desses endereços.',
        'O número da reserva também muda. Hoje é 48213, e a próxima será 48214: quem tem uma reserva testa a do vizinho, o acesso a objeto alheio do módulo 2, e ainda dá para contar quantas reservas a Quadra Livre faz por dia. O número público passa a ser `rsv_8f3k2`, sorteado, que o parceiro só guarda e devolve.',
      ],
      conceitos: [
        {
          id: 'recurso-da-api',
          termo: 'Recurso da API',
          texto: 'Uma coisa do negócio com endereço próprio na API (`/reservas`, `/quadras/{id}/horarios`), desenhada a partir do que quem chama quer fazer, e não das tabelas. O método do HTTP diz a ação: `GET` lê, `POST` cria, `DELETE` apaga.',
          formas: ['recursos da API'],
        },
        {
          id: 'identificador-opaco',
          termo: 'Identificador opaco',
          texto: 'Um número público sem significado (`rsv_8f3k2`) que quem chama só guarda e devolve. Não segue sequência, então não dá para adivinhar o do vizinho, e não carrega nada que o parceiro possa interpretar.',
          formas: ['identificadores opacos'],
        },
      ],
      diff: [
        { op: '~', text: 'Endereços pelo negócio: /quadras/{id}/horarios e /reservas' },
        { op: '~', text: 'Reserva 48213 vira rsv_8f3k2' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: '/reservas' }],
        trace: [
          { link: 'parceiros-app', kind: 'req', note: 'POST /reservas' },
          { link: 'app-banco', kind: 'req' },
          { link: 'parceiros-app', kind: 'res', reverse: true, note: 'rsv_8f3k2' },
        ],
      },
      aprofundar: ['apis-e-contratos/03-apis-orientadas-a-recursos', 'apis-e-contratos/02-estilos-de-api-e-criterios-de-escolha'],
      objetivo: 1,
    },
    {
      id: 'erro',
      kind: 'decisao',
      short: 'Erro',
      title: 'Quando a reserva não dá certo',
      prompt: 'O Racha tenta reservar a quadra 3 às 19h, que outro app acabou de reservar. O que a resposta leva?',
      body: [
        'Quem lê a resposta agora é um programa, que decide sozinho o que fazer: avisar o jogador, oferecer outro horário ou tentar de novo. O painel mostra as reservas fantasmas por semana (o app acha que reservou e não reservou), as integrações de parceiros quebradas e as chamadas repetidas que não têm como dar certo.',
      ],
      conceitos: [
        {
          id: 'codigo-de-erro',
          termo: 'Código de erro para máquinas',
          texto: 'Um código curto e estável no corpo da resposta (`horario_ocupado`, `quadra_inexistente`) que o programa do outro lado compara para decidir. Faz parte do contrato e não muda; a frase para quem programa pode melhorar à vontade.',
          formas: ['código de erro', 'códigos de erro'],
        },
        {
          id: 'formato-unico-de-erro',
          termo: 'Formato único de erro',
          texto: 'Toda recusa da API sai no mesmo molde: o status do HTTP, o código para máquinas, uma frase para quem programa e o número da ocorrência. Vale também para as recusas que não passam pelo código do negócio: rota que não existe, falta de permissão, pedidos demais.',
        },
      ],
      options: [
        {
          id: '200',
          label: 'Código 200, com `ok: false` e a mensagem dentro do corpo',
          consequence: 'O 200 diz "deu certo". Os apps que olham só o status, como fazem com qualquer resposta, contam a reserva como feita, e o jogador chega à quadra ocupada: ≈45 reservas fantasmas por semana. E nenhum gráfico de erro sobe, porque para o App todas as respostas foram 200.',
          hud: { fantasmas: 45, quebradas: 0, repetidas: 0 },
        },
        {
          id: 'frase',
          label: 'O status certo, e no corpo só a frase "Horário ocupado"',
          consequence: 'Para saber o motivo, os parceiros comparam o texto. Quando alguém melhora a frase para "Esse horário já foi reservado", 11 dos 30 apps deixam de reconhecer o caso e mostram "erro desconhecido" ao jogador.',
          hud: { fantasmas: 0, quebradas: 11, repetidas: 0 },
        },
        {
          id: '500',
          label: 'Código 500 para toda recusa, para o parceiro tratar igual',
          consequence: 'O 500 quer dizer "falha nossa, pode valer repetir", e os apps repetem. Há cerca de uma recusa por horário ocupado a cada reserva feita, 5.400 por dia; com 3 tentativas a mais em cada, são ≈16.000 chamadas por dia que nunca vão dar certo.',
          hud: { fantasmas: 0, quebradas: 0, repetidas: 16000 },
        },
        {
          id: '409',
          label: 'Código 409, e no corpo padrão o motivo `horario_ocupado`',
          consequence: 'O 409 diz "conflito com o que já existe; repetir igual não adianta". O app lê `horario_ocupado`, avisa o jogador e oferece o horário seguinte.',
          hud: { fantasmas: 0, quebradas: 0, repetidas: 0 },
        },
      ],
      recommended: '409',
      explanation: [
        'O status separa os dois mundos, como no módulo 1: **4xx**, o pedido tem um problema e repetir igual não adianta; **5xx**, a falha é nossa e pode valer tentar de novo. O 409 é "conflito": o horário existe, mas já foi tomado.',
        'O motivo vai no **código de erro para máquinas**, `horario_ocupado`, que é contrato e não muda. A frase continua lá, para quem está programando a integração, e o número da ocorrência é o protocolo do erro do módulo 3: o suporte o usa para achar o detalhe no log.',
        'E o molde é um só, o **formato único de erro**: `{"type": "/erros/horario-ocupado", "status": 409, "code": "horario_ocupado", "title": "Horário já reservado", "instance": "oc_3k9"}` para toda recusa, inclusive as que saem antes do código da reserva. Os nomes em inglês são os do padrão da internet para erros de API (RFC 9457); só o `code` é acréscimo da Quadra Livre.',
      ],
      diff: [
        { op: '+', text: '409 com o código horario_ocupado' },
        { op: '+', text: 'Um formato de erro para a API inteira' },
      ],
      hud: { fantasmas: 0, quebradas: 0, repetidas: 0 },
      scene: {
        update: [{ id: 'app', meta: 'um formato de erro' }],
        trace: [
          { link: 'parceiros-app', kind: 'req', note: 'POST /reservas' },
          { link: 'app-banco', kind: 'hit', note: 'já reservado' },
          { link: 'parceiros-app', kind: 'falha', reverse: true, note: '409 · ocupado' },
        ],
      },
      aprofundar: ['apis-e-contratos/10-formato-de-erro'],
      objetivo: 2,
    },
    {
      id: 'promessas',
      kind: 'tradeoff',
      short: 'Promessas',
      title: 'Escrever o que é garantido',
      body: [
        'Os campos seguem regras que o módulo 3 já ensinou: o horário vai como instante em UTC (`2027-03-12T22:00:00Z`), e o app de outro estado não precisa adivinhar se "19h" é de Brasília.',
        'O que não está escrito também vira contrato, se o parceiro conseguir ver. Se a lista de horários sempre saiu em ordem de hora, algum app vai contar com isso. Por isso a documentação diz o que é garantido e o que não é: "a lista vem em ordem de hora; campos novos podem aparecer a qualquer momento". O que é promessa ganha teste; o resto, o parceiro sabe que pode mudar.',
      ],
      callout: { tone: 'cuidado', text: 'Ordem da lista, nome de campo, texto de erro: se o parceiro consegue ver, ele vai usar. Escreva o que é garantido.' },
      diff: [
        { op: '+', text: 'Horário como instante em UTC' },
        { op: '+', text: 'Documentação diz o que é garantido e o que pode mudar' },
      ],
      hud: {},
      scene: {
        trace: [
          { link: 'parceiros-app', kind: 'req', note: 'GET /horarios' },
          { link: 'parceiros-app', kind: 'res', reverse: true, note: '2027-03-12T22:00Z' },
        ],
      },
      aprofundar: ['apis-e-contratos/07-convencoes-de-representacao-de-dados', 'apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis'],
      pratica: {
        text: 'Formatos para descrever o contrato e o erro:',
        techs: ['OpenAPI', 'Problem Details (RFC 9457)'],
      },
      objetivo: 0,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'A prefeitura abre os horários de vacina para apps de saúde. Um app pede vaga num posto que já lotou. Que resposta dar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: '200',
          label: 'Código 200, com a lista dos postos que ainda têm vaga',
          consequence: 'O app que não lê a lista acha que agendou, e a pessoa vai ao posto lotado.',
          hud: {},
        },
        {
          id: '409',
          label: 'Código 409, com o motivo `posto_sem_vaga` no corpo de sempre',
          consequence: 'Isso: o app sabe que repetir não adianta e oferece outro posto, sem ler frase nenhuma.',
          hud: {},
        },
        {
          id: '503',
          label: 'Código 503, serviço indisponível, até o posto ter vaga de novo',
          consequence: 'O app entende falha da prefeitura, repete sem parar e mostra "sistema fora do ar".',
          hud: {},
        },
      ],
      recommended: '409',
      explanation: ['Status 4xx com um código estável, no formato de sempre: o programa do outro lado decide sem ler frase.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'O contrato antes do código',
      body: [
        'O **contrato da API** é tudo o que o parceiro consegue ver. Ele é desenhado por **recursos da API**, com **identificadores opacos**, e toda recusa sai no **formato único de erro**, com o status certo e um **código de erro para máquinas**. Reservas fantasmas, integrações quebradas e chamadas repetidas ficaram em zero.',
        'Com o contrato pronto, o app de torneios pede o histórico de dois anos de um clube. A próxima lição é sobre listas longas.',
      ],
      callout: { tone: 'ideia', text: 'Para cada resposta da API, pergunte: um programa, sem ler a frase, sabe o que fazer com ela?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Diagrama da lição 2: o app de torneios baixa o histórico do maior clube.
const historico = {
  add: [
    { id: 'torneios', kind: 'externo' as const, label: 'App de torneios', col: 0, row: 1 },
    { id: 'app', kind: 'servico' as const, label: 'App', col: 1, row: 1, meta: '3 instâncias' },
    { id: 'banco', kind: 'banco' as const, label: 'Banco', col: 1, row: 2, parts: ['reservas', '131.400 do clube'] },
  ],
  addLinks: [
    { id: 'torneios-app', from: 'torneios', to: 'app', label: 'histórico' },
    { id: 'app-banco', from: 'app', to: 'banco' },
  ],
};

export const paginacaoPorCursor = {
  id: 'paginacao-por-cursor',
  locale: 'pt-br',
  title: 'Paginação por cursor',
  summary: 'Listas longas sem pular itens.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Entregar uma lista longa em pedaços de tempo previsível',
    'Continuar de onde parou sem pular nem repetir, mesmo com a lista mudando',
    'Saber quando a lista acabou',
  ],
  premises: [
    { id: 'P1', text: 'O maior clube tem 20 quadras: 20 × 15 × 0,6 = 180 reservas por dia. Em 2 anos, 180 × 730 = 131.400 reservas.' },
    { id: 'P2', text: 'Cada reserva ocupa ≈0,5 KB na resposta.' },
    { id: 'P3', text: 'O app de torneios baixa o histórico de 2 anos do clube toda semana, no sábado à tarde, para refazer o ranking dos jogadores. Ele desiste de uma resposta depois de 30 s.' },
    { id: 'P4', text: 'Enquanto ele baixa, o clube continua reservando e cancelando.' },
  ],
  metrics: [metricasApi.p99Pagina, metricasApi.puladas, metricasApi.falham],
  steps: [
    {
      id: 'historico',
      kind: 'problema',
      short: 'Histórico',
      title: 'Dois anos de reservas num pedido',
      body: [
        'O app de torneios quer o histórico do maior clube para refazer o ranking: 131.400 reservas. A ≈0,5 KB cada, uma resposta com tudo teria 131.400 × 0,5 KB ≈ 66 MB, montados de uma vez na memória do App e enviados de uma vez pela rede.',
        'O jeito comum de entregar uma lista assim é em pedaços: a resposta traz uma parte, e quem chama pede a seguinte até acabar. A pergunta é como dizer "a seguinte" sem pular nem repetir, com o clube reservando e cancelando enquanto o app baixa.',
      ],
      conceitos: [
        {
          id: 'paginacao',
          termo: 'Paginação',
          texto: 'Entregar uma lista longa em pedaços (páginas), um pedido por vez. Quem chama pede a página seguinte até acabar, e nenhuma resposta carrega a lista inteira.',
          formas: ['paginar', 'paginada', 'paginadas'],
        },
      ],
      diff: [{ op: '+', text: 'Pedido: 131.400 reservas, ≈66 MB' }],
      hud: { 'p99-pagina': null, puladas: null, falham: null },
      hudTargets: { 'p99-pagina': 100, puladas: 0, falham: 0 },
      scene: {
        add: historico.add,
        addLinks: historico.addLinks,
        trace: [
          { link: 'torneios-app', kind: 'req', note: 'GET /reservas' },
          { link: 'app-banco', kind: 'req', note: '131.400 linhas' },
        ],
      },
      aprofundar: ['apis-e-contratos/09-paginacao'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Desenho de API?',
      prompt: 'O Racha pede a reserva rsv_8f3k3, um número que não existe: o app trocou um dígito. O que a API responde?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: '200',
          label: 'Código 200, com o corpo vazio, já que não há nada para mostrar',
          consequence: 'O app não sabe se errou o número ou se a resposta veio vazia por defeito, e segue como se estivesse tudo certo.',
          hud: {},
        },
        {
          id: '404',
          label: 'Código 404, com `reserva_inexistente` no formato de sempre',
          consequence: 'Isso: o pedido é que tem um problema, a reserva não existe. O app confere o número que guardou.',
          hud: {},
        },
        {
          id: '500',
          label: 'Código 500, porque a busca no banco não achou nada',
          consequence: 'O app entende falha da Quadra Livre e repete, à toa: o número continua não existindo.',
          hud: {},
        },
      ],
      recommended: '404',
      explanation: ['4xx com um código de erro estável, no formato único. Agora, a lista de reservas inteira.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'lista',
      kind: 'decisao',
      short: 'Lista',
      title: 'Como entregar 131.400 reservas',
      prompt: 'O app de torneios baixa os 2 anos de reservas do clube no sábado à tarde, enquanto chegam reservas novas. Como entregar a lista?',
      body: ['O painel mostra o tempo de cada página da lista (p99), as reservas puladas ou repetidas por sincronização e quantas sincronizações falham.'],
      conceitos: [
        {
          id: 'cursor-da-lista',
          termo: 'Cursor da lista',
          texto: 'Um marcador que a resposta devolve com a página, e que quem chama manda de volta para pedir a seguinte. Diz onde a página parou ("depois da reserva criada às 14:02:07, número rsv_8f3k2"), e o banco vai direto a esse ponto pelo índice.',
          formas: ['cursor', 'cursores', 'cursores da lista'],
        },
        {
          id: 'ordem-com-desempate',
          termo: 'Ordem com desempate',
          texto: 'A ordem da lista precisa ser única: quando duas reservas têm o mesmo instante de criação, um segundo campo que nunca se repete, o número da reserva, decide quem vem antes. Sem ele, o corte da página cai no meio de um empate e itens somem.',
        },
      ],
      options: [
        {
          id: 'tudo',
          label: 'Todas as reservas numa resposta só, de uma vez',
          consequence: 'Montar e enviar 66 MB leva ≈40 s no p99, e o app desiste em 30 s. Toda sincronização falha, e o App gasta memória à toa a cada tentativa.',
          hud: { 'p99-pagina': 40000, puladas: 0, falham: 100 },
        },
        {
          id: 'livro',
          label: 'Página N de 100 itens, como as páginas de um livro',
          consequence: 'A página 1.300 faz o banco ler e descartar 129.900 linhas antes de entregar 100: p99 de 1.800 ms. E a lista vem da mais nova para a mais antiga: cada reserva nova no meio da sincronização empurra tudo uma posição, e cada reserva apagada por engano de cadastro puxa. ≈7 reservas puladas ou repetidas por sincronização, no sábado à tarde.',
          hud: { 'p99-pagina': 1800, puladas: 7, falham: 0 },
        },
        {
          id: 'segundo',
          label: 'Marcador de onde continuar, ordenado pelo segundo da criação',
          consequence: 'Quase sempre funciona. Mas quando entrou na Quadra Livre o clube importou 400 reservas da planilha antiga, todas gravadas no mesmo segundo. A página corta no meio delas, e "depois desse segundo" pula o resto: ≈300 reservas a menos em toda sincronização.',
          hud: { 'p99-pagina': 30, puladas: 300, falham: 0 },
        },
        {
          id: 'cursor',
          label: 'Páginas de 100, com marcador e ordem por criação e número',
          consequence: 'Cada página leva 30 ms no p99, da primeira à última, e nenhuma reserva é pulada nem repetida, mesmo com o clube reservando no meio.',
          hud: { 'p99-pagina': 30, puladas: 0, falham: 0 },
        },
      ],
      recommended: 'cursor',
      explanation: [
        'O marcador é o **cursor da lista**: a resposta traz 100 reservas e `"proximo": "c3Jz..."`, e o app o devolve para pedir a página seguinte. Ele diz "depois da reserva criada às 14:02:07, número rsv_8f3k2", e o índice composto do módulo 3, em (clube, criada em, número), leva o banco direto a esse ponto: a página 1.300 custa o mesmo que a primeira.',
        'A ordem é **ordem com desempate**: pela hora da criação e, no empate, pelo número da reserva, que nunca se repete. As 400 reservas importadas no mesmo segundo ficam em fila pelo número, e o corte da página cai sempre num lugar exato.',
      ],
      diff: [
        { op: '+', text: 'Páginas de até 100, com cursor' },
        { op: '+', text: 'Ordem: criada em, depois número da reserva' },
      ],
      hud: { 'p99-pagina': 30, puladas: 0, falham: 0 },
      scene: {
        update: [{ id: 'banco', parts: ['reservas', 'índice: clube, criada, nº'] }],
        trace: [
          { link: 'torneios-app', kind: 'req', note: 'página 1' },
          { link: 'app-banco', kind: 'hit', note: '100 pelo índice' },
          { link: 'torneios-app', kind: 'res', reverse: true, note: '100 + cursor' },
          { link: 'torneios-app', kind: 'req', note: 'cursor' },
        ],
      },
      aprofundar: ['apis-e-contratos/09-paginacao', 'apis-e-contratos/08-filtragem-ordenacao-e-projecao'],
      objetivo: 1,
    },
    {
      id: 'pular',
      kind: 'solucao',
      short: 'Pular',
      title: 'Por que a página 1.300 sai cara',
      body: [
        '"Página 1.300 de 100 itens" quer dizer, para o banco, "pule 129.900 e traga 100". Ele não tem como saltar direto: lê e descarta as 129.900, a varredura que o módulo 3 mostrou na consulta lenta. Quanto mais fundo, mais caro.',
        'E a lista se mexe por baixo. Com a mais nova primeiro, uma reserva que entra empurra todas uma posição: a última da página 12 vira a primeira da 13 e chega duas vezes. Uma reserva apagada por engano de cadastro puxa todas, e a primeira da página seguinte some. O cursor não sofre disso, porque não conta posições: lembra o último item entregue.',
      ],
      conceitos: [
        {
          id: 'paginacao-por-deslocamento',
          termo: 'Paginação por deslocamento',
          texto: 'Pedir "pule N itens e traga 100", como página 1, 2, 3. O banco lê e descarta tudo o que pula, e cada item que entra ou sai antes do ponto empurra a lista: um item aparece duas vezes, ou some.',
          formas: ['paginações por deslocamento'],
        },
      ],
      diff: [{ op: '-', text: 'Nada de "pule 129.900"' }],
      hud: {},
      scene: {
        trace: [
          { link: 'torneios-app', kind: 'req', note: 'página 1.300' },
          { link: 'app-banco', kind: 'falha', note: 'lê 129.900 à toa' },
        ],
      },
      aprofundar: ['apis-e-contratos/09-paginacao'],
      objetivo: 1,
    },
    {
      id: 'fim',
      kind: 'tradeoff',
      short: 'Fim',
      title: 'Quantos por página, e quando acaba',
      body: [
        'O app de torneios pediu 10 mil por página, para terminar logo. O servidor entrega 100 mesmo assim, e o tempo de cada página fica previsível para todos os parceiros. Com 131.400 reservas, são 1.314 páginas de ≈30 ms.',
        'E quando acabou? A página 2 de outro pedido, só com as reservas confirmadas, veio com 37 itens: o filtro descartou as canceladas daquele trecho, mas a lista continua. O fim é a resposta que volta sem cursor; o número de itens não diz nada.',
      ],
      conceitos: [
        {
          id: 'tamanho-maximo-da-pagina',
          termo: 'Tamanho máximo da página',
          texto: 'O teto de itens por página que o servidor impõe (aqui, 100), mesmo que peçam mais. Protege o banco e a resposta, e deixa o tempo de cada página previsível.',
        },
        {
          id: 'fim-da-lista',
          termo: 'Fim da lista é a falta do cursor',
          texto: 'A última página é a que volta sem cursor. Uma página com menos itens que o máximo não quer dizer que acabou: um filtro pode ter descartado itens daquele trecho.',
        },
      ],
      callout: { tone: 'cuidado', text: 'O cursor diz onde continuar, não quem pode ver. O servidor confere a permissão a cada página, e o cursor é opaco: o parceiro não o decodifica nem o monta sozinho.' },
      diff: [
        { op: '+', text: 'No máximo 100 por página, peça o que pedir' },
        { op: '+', text: 'Última página: a que volta sem cursor' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: 'máx. 100/página' }],
        trace: [
          { link: 'torneios-app', kind: 'req', note: 'pede 10 mil' },
          { link: 'torneios-app', kind: 'res', reverse: true, note: '100 + cursor' },
          { link: 'torneios-app', kind: 'res', reverse: true, note: 'última: sem cursor' },
        ],
      },
      aprofundar: ['apis-e-contratos/09-paginacao'],
      pratica: {
        text: 'APIs públicas que paginam com cursor, para comparar:',
        techs: ['Stripe (starting_after)', 'Slack (next_cursor)', 'GitHub (cabeçalho Link)'],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'O extrato do banco no celular carrega mais lançamentos ao rolar, e lançamentos novos chegam a qualquer hora. Como pedir o próximo pedaço?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'pagina',
          label: '"Página 7", de 20 lançamentos cada, contando do mais recente',
          consequence: 'Um Pix que chega enquanto a pessoa rola empurra a lista, e um lançamento aparece duas vezes na tela.',
          hud: {},
        },
        {
          id: 'cursor',
          label: 'Um marcador do último lançamento visto, por data e número',
          consequence: 'Isso: o próximo pedaço começa depois do último que a pessoa viu, e o lançamento novo não empurra nada.',
          hud: {},
        },
        {
          id: 'tudo',
          label: 'O extrato do ano inteiro, guardado no celular',
          consequence: 'A primeira tela demora, gasta o plano de dados de quem só queria ver ontem, e o lançamento novo não aparece.',
          hud: {},
        },
      ],
      recommended: 'cursor',
      explanation: ['Cursor por (data, número do lançamento): ordem única, sem contar posições.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Lembrar onde parou, não contar posições',
      body: [
        'A **paginação** entrega a lista em pedaços. A **paginação por deslocamento** lê o que pula e se perde quando a lista muda; o **cursor da lista**, com **ordem com desempate**, vai direto ao ponto e não pula nada. O servidor impõe o **tamanho máximo da página**, e o **fim da lista é a falta do cursor**. Cada página custa 30 ms, e nenhuma reserva some.',
        'A lista está certa, mas qualquer um pode pedi-la: a API ainda não sabe quem está chamando. É a próxima lição.',
      ],
      callout: { tone: 'ideia', text: 'Para cada lista da API, pergunte: a página 1.000 custa o mesmo que a primeira, e o que acontece se a lista mudar no meio?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const chaveDeApi = {
  id: 'chave-de-api',
  locale: 'pt-br',
  title: 'Chave de API',
  summary: 'Saber qual sistema está chamando.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Identificar cada sistema que chama a API, sem senha de pessoa',
    'Guardar a credencial de um jeito que um vazamento do banco não entregue',
    'Dar a cada chave só o que ela precisa, e trocá-la sem parar o parceiro',
  ],
  premises: [
    { id: 'P1', text: 'Os 30 apps chamam a API do servidor deles, sem uma pessoa na frente.' },
    { id: 'P2', text: 'O app de torneios quer começar a integrar amanhã. Os clubes o usam para montar campeonatos.' },
    { id: 'P3', text: 'As contas de pessoas na Quadra Livre têm senha e segundo fator, como no módulo 2.' },
  ],
  metrics: [metricasApi.quemChamou, metricasApi.expostas, metricasApi.cortar],
  steps: [
    {
      id: 'quem',
      kind: 'problema',
      short: 'Quem',
      title: 'Qual dos 30 está chamando?',
      body: [
        'A API está desenhada, mas ainda não sabe quem está do outro lado. Isso importa por três motivos: cada parceiro só pode mexer no que é dele, o limite de uso é por parceiro, e quando um deles fizer besteira às 3h da manhã a Quadra Livre precisa saber qual cortar.',
      ],
      diff: [{ op: '+', text: 'O app de torneios começa amanhã' }],
      hud: { 'quem-chamou': null, expostas: null, cortar: null },
      hudTargets: { 'quem-chamou': 0, expostas: 0, cortar: 1 },
      scene: {
        add: [
          { id: 'torneios', kind: 'externo', label: 'App de torneios', col: 0, row: 1 },
          { id: 'outros', kind: 'externo', label: 'Outros 29 apps', col: 0, row: 2 },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1, meta: '3 instâncias' },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 2, row: 1, parts: ['reservas', 'parceiros'] },
        ],
        addLinks: [
          { id: 'torneios-app', from: 'torneios', to: 'app', label: 'API' },
          { id: 'outros-app', from: 'outros', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco' },
        ],
        trace: [
          { link: 'torneios-app', kind: 'req', note: 'quem é você?' },
          { link: 'outros-app', kind: 'req' },
        ],
      },
      aprofundar: ['identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Paginação por cursor?',
      prompt: 'A página 2 da lista de reservas confirmadas veio com 37 itens, e não 100. A lista acabou?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'sim',
          label: 'Acabou: veio menos do que o máximo da página',
          consequence: 'O app para no meio e o ranking fica sem as reservas das páginas seguintes.',
          hud: {},
        },
        {
          id: 'cursor',
          label: 'Depende: só acabou se a resposta veio sem cursor',
          consequence: 'Isso: o filtro pode ter descartado itens daquele trecho. O fim é a falta do cursor.',
          hud: {},
        },
        {
          id: 'contar',
          label: 'Pedir o total de reservas e comparar com o que já veio',
          consequence: 'Contar o total custa uma consulta cara, e ele muda enquanto o app baixa. O cursor já responde.',
          hud: {},
        },
      ],
      recommended: 'cursor',
      explanation: ['O tamanho da página não diz nada sobre o fim. Agora, quem está pedindo essas páginas.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'identificar',
      kind: 'decisao',
      short: 'Chave',
      title: 'Como o App reconhece cada parceiro',
      prompt: 'Como a Quadra Livre sabe qual dos 30 sistemas está chamando?',
      body: ['O painel mostra se a Quadra Livre sabe qual sistema chamou, quantas credenciais um vazamento do banco entregaria e quanto tempo leva para cortar o acesso de um parceiro.'],
      conceitos: [
        {
          id: 'chave-de-api',
          termo: 'Chave de API',
          texto: 'Um código aleatório e longo que identifica um sistema, não uma pessoa. Vai em cada chamada, num cabeçalho, e o servidor descobre de quem é. É mostrado uma vez só, na criação.',
          formas: ['chaves de API'],
        },
        {
          id: 'resumo-da-chave',
          termo: 'Guardar só o resumo da chave',
          texto: 'O banco guarda o resumo da chave (o resultado de uma função de resumo rápida), nunca a chave. A cada chamada, resume-se o que chegou e compara-se. Um vazamento do banco não entrega chave que funcione.',
          formas: ['resumo da chave', 'resumos das chaves'],
        },
      ],
      options: [
        {
          id: 'nome',
          label: 'O parceiro manda o próprio nome num campo de cada pedido',
          consequence: 'Qualquer um escreve qualquer nome. Um app concorrente se diz o app de torneios e reserva por ele, e não há o que cortar: o nome é de todos.',
          hud: { 'quem-chamou': 2, expostas: 0, cortar: null },
          scene: { add: [{ id: 'impostor', kind: 'externo', label: 'Impostor', col: 0, row: 0 }], addLinks: [{ id: 'impostor-app', from: 'impostor', to: 'app', label: '"sou o torneios"' }] },
        },
        {
          id: 'joana',
          label: 'Login e senha da Joana, do clube, como ela faz no site',
          consequence: 'As chamadas aparecem como a Joana, não como o app. O segundo fator pede um código no celular dela a cada login do servidor, e a integração trava. Quando ela sai do clube e a conta é desativada, o app para; para cortar só o app, alguém precisa trocar a senha dela e avisar todo mundo: ≈1 dia.',
          hud: { 'quem-chamou': 1, expostas: 0, cortar: 1440 },
        },
        {
          id: 'inteira',
          label: 'Um código aleatório por parceiro, guardado inteiro para reenviar',
          consequence: 'Cada chamada é reconhecida e cortar é apagar uma linha. Mas o banco guarda os 30 códigos como são: um vazamento, um backup esquecido ou alguém do suporte com acesso de leitura leva as 30 chaves prontas para usar.',
          hud: { 'quem-chamou': 0, expostas: 30, cortar: 1 },
        },
        {
          id: 'resumo',
          label: 'Um código aleatório por parceiro, e no banco só um resumo',
          consequence: 'Cada chamada é reconhecida, cortar um parceiro é marcar a linha dele, e o que o banco guarda não serve para chamar a API.',
          hud: { 'quem-chamou': 0, expostas: 0, cortar: 1 },
        },
      ],
      recommended: 'resumo',
      explanation: [
        'Do outro lado não há uma pessoa digitando senha: é um programa, num servidor, chamando a qualquer hora. O login do módulo 2, com tela e segundo fator, foi feito para gente. O código aleatório é a **chave de API**: `ql_prod_8Hk2...`, com 40 caracteres sorteados, mostrada ao parceiro uma vez, na criação. Ele a manda em cada chamada, e o App descobre de quem é.',
        'O banco faz **guardar só o resumo da chave**: a chave passa por uma função de resumo, e só o resultado fica na tabela. Diferente da senha, a chave é longa e sorteada: ninguém a acha testando palpites, então um resumo rápido basta. O hash lento de senha do módulo 2 só atrasaria cada uma das chamadas, sem ganho. Perdeu a chave? Gera-se outra; a antiga nunca é reenviada.',
      ],
      diff: [
        { op: '+', text: 'Uma chave de API por parceiro' },
        { op: '+', text: 'No banco, só o resumo da chave' },
      ],
      hud: { 'quem-chamou': 0, expostas: 0, cortar: 1 },
      scene: {
        update: [{ id: 'banco', parts: ['reservas', 'chaves · resumo'] }],
        trace: [
          { link: 'torneios-app', kind: 'req', note: 'chave ql_prod_8Hk2' },
          { link: 'app-banco', kind: 'hit', note: 'resumo confere' },
          { link: 'torneios-app', kind: 'res', reverse: true, note: '200' },
        ],
      },
      aprofundar: ['identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina'],
      objetivo: 1,
    },
    {
      id: 'prefixo',
      kind: 'solucao',
      short: 'Prefixo',
      title: 'Teste de um lado, produção do outro',
      body: [
        'O app de torneios precisa testar a integração sem tomar quadra de ninguém. Recebe duas chaves: uma de teste, que reserva num ambiente de mentira com clubes inventados, e uma de produção. É o ambiente de teste do parceiro do módulo 7, agora do lado de quem oferece a API.',
        'As duas começam diferente: `ql_teste_` e `ql_prod_`. O App recusa chave de teste em produção, e o desenvolvedor sabe de relance qual está usando. E o começo fixo deixa a chave fácil de achar: plataformas de código procuram esse formato em repositórios públicos e avisam a Quadra Livre, que revoga a chave e emite outra antes de alguém usá-la.',
      ],
      conceitos: [
        {
          id: 'prefixo-da-chave',
          termo: 'Prefixo da chave',
          texto: 'O começo fixo da chave, que diz de quem ela é e de que tipo: `ql_prod_`, `ql_teste_`. Um varredor reconhece a chave num repositório público, e o servidor recusa chave do ambiente errado.',
          formas: ['prefixos da chave'],
        },
        {
          id: 'chave-de-teste',
          termo: 'Chave de teste separada da de produção',
          texto: 'Cada parceiro recebe duas chaves: a de teste, que age num ambiente de mentira, e a de produção. Ele integra e erra à vontade sem mexer em dado de verdade.',
          formas: ['chave de teste', 'chaves de teste'],
        },
      ],
      diff: [
        { op: '+', text: 'Duas chaves por parceiro: ql_teste_ e ql_prod_' },
        { op: '+', text: 'Chave achada em repositório público: revogada e trocada' },
      ],
      hud: {},
      scene: {
        add: [{ id: 'teste', kind: 'servico', label: 'Ambiente de teste', col: 1, row: 0, meta: 'clubes inventados' }],
        addLinks: [{ id: 'torneios-teste', from: 'torneios', to: 'teste', label: 'ql_teste_' }],
        trace: [
          { link: 'torneios-teste', kind: 'req', note: 'reserva de mentira' },
          { link: 'torneios-app', kind: 'falha', note: 'ql_teste_? 401' },
        ],
      },
      aprofundar: ['identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina', 'apis-e-contratos/23-documentacao-e-experiencia-do-desenvolvedor'],
      objetivo: 1,
    },
    {
      id: 'escopo',
      kind: 'tradeoff',
      short: 'Escopo',
      title: 'O que cada chave pode fazer',
      body: [
        'Saber quem chamou é metade. A chave do app de torneios lê horários e reserva; não tem por que ver pagamentos nem dados dos clubes. Cada chave nasce com a lista do que pode, e só isso: o menor privilégio do módulo 2, aplicado a um sistema.',
        'E as duas recusas se separam, no formato único de erro: **401** quando a chave falta ou não existe ("não sei quem você é"), **403** quando a chave é válida mas não tem aquela permissão ("sei quem você é, e você não pode isso").',
      ],
      conceitos: [
        {
          id: 'escopo-de-acesso',
          termo: 'Escopo de acesso',
          texto: 'A lista do que uma chave pode fazer: "ler horários", "reservar", "ver pagamentos". Cada chave recebe só os escopos de que o parceiro precisa; o pedido fora deles recebe 403.',
          formas: ['escopos de acesso'],
        },
      ],
      diff: [
        { op: '+', text: 'Torneios: ler horários e reservar' },
        { op: '+', text: '401 sem chave; 403 sem escopo' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: 'confere escopo' }],
        trace: [
          { link: 'torneios-app', kind: 'req', note: 'GET /pagamentos' },
          { link: 'torneios-app', kind: 'falha', reverse: true, note: '403' },
        ],
      },
      aprofundar: ['identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina'],
      objetivo: 2,
    },
    {
      id: 'trocar',
      kind: 'solucao',
      short: 'Trocar',
      title: 'Trocar a chave sem parar o parceiro',
      body: [
        'Chaves se trocam: por rotina, como os segredos do módulo 4, ou porque alguém da equipe do parceiro saiu. Se a nova entrasse e a antiga morresse no mesmo instante, o parceiro teria de trocar nos servidores dele no segundo exato.',
        'Então a nova entra, e a antiga vale mais 7 dias. A Quadra Livre registra quando cada chave foi usada pela última vez; quando a antiga passa 7 dias sem uso, ou o parceiro confirma a troca, ela é revogada.',
      ],
      conceitos: [
        {
          id: 'troca-com-sobreposicao',
          termo: 'Troca com duas chaves ativas',
          texto: 'Na troca, a chave nova e a antiga valem juntas por um prazo (aqui, 7 dias). O registro do último uso mostra quando a antiga parou de ser usada, e ela é revogada.',
        },
      ],
      diff: [
        { op: '+', text: 'Troca: as duas valem por 7 dias' },
        { op: '+', text: 'Último uso de cada chave registrado' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'banco', parts: ['reservas', 'chaves · resumo · último uso'] }],
        trace: [
          { link: 'torneios-app', kind: 'req', note: 'chave nova' },
          { link: 'torneios-app', kind: 'req', note: 'antiga até o dia 7' },
        ],
      },
      aprofundar: ['identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina'],
      pratica: {
        text: 'Onde ver chaves com prefixo, escopo e troca na prática:',
        techs: ['Stripe (sk_live_, sk_test_)', 'GitHub (ghp_)', 'GitHub secret scanning'],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'A prefeitura tem 50 estações que medem chuva e mandam leituras ao servidor a cada minuto. Como o servidor sabe que a leitura veio de uma estação?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'uma',
          label: 'Uma chave só para as 50 estações, para trocar tudo num lugar',
          consequence: 'Uma estação roubada entrega a chave de todas, e cortar uma é cortar as 50.',
          hud: {},
        },
        {
          id: 'cada',
          label: 'Uma chave por estação, só com o escopo de enviar leitura',
          consequence: 'Isso: cada leitura diz de que estação veio, a roubada é cortada sozinha e a chave dela não lê nada.',
          hud: {},
        },
        {
          id: 'tecnico',
          label: 'Login e senha do técnico que instalou cada estação',
          consequence: 'O técnico muda de emprego, a senha muda, e as estações dele param de mandar leitura.',
          hud: {},
        },
      ],
      recommended: 'cada',
      explanation: ['Uma chave por sistema, com o menor escopo, guardada só como resumo e trocada com as duas valendo por um tempo.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Um sistema, uma chave',
      body: [
        'A **chave de API** identifica o sistema que chama, e o banco faz **guardar só o resumo da chave**. O **prefixo da chave** a torna fácil de achar quando vaza, a **chave de teste separada da de produção** deixa o parceiro errar à vontade, o **escopo de acesso** limita o que ela pode, e a **troca com duas chaves ativas** não para ninguém. A Quadra Livre sabe quem chamou, e cortar um parceiro leva 1 min.',
        'O próximo parceiro não quer agir em nome dele mesmo, mas dos jogadores que já têm conta. É a próxima lição.',
      ],
      callout: { tone: 'ideia', text: 'Para cada credencial de sistema, pergunte: se o banco vazar hoje, o que dá para fazer com o que está nele?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Diagrama da lição 4: o jogador usa o Racha, que chama a API da Quadra Livre.
const racha = {
  add: [
    { id: 'jogador', kind: 'ator' as const, label: 'Jogador', col: 0, row: 0 },
    { id: 'racha', kind: 'externo' as const, label: 'Racha', col: 0, row: 1, meta: 'app de peladas' },
    { id: 'app', kind: 'servico' as const, label: 'App', col: 1, row: 1, meta: '3 instâncias' },
    { id: 'banco', kind: 'banco' as const, label: 'Banco', col: 1, row: 2, parts: ['contas', 'reservas'] },
  ],
  addLinks: [
    { id: 'jogador-racha', from: 'jogador', to: 'racha', label: 'usa' },
    { id: 'racha-app', from: 'racha', to: 'app', label: 'API' },
    { id: 'app-banco', from: 'app', to: 'banco' },
  ],
};

export const acessoDelegado = {
  id: 'acesso-delegado',
  locale: 'pt-br',
  title: 'Acesso delegado',
  summary: 'Um app age em nome do usuário sem saber a senha dele.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Deixar um app agir em nome de alguém sem receber a senha dessa pessoa',
    'Fazer a permissão chegar ao app certo, e só a ele',
    'Dar à permissão prazo curto, e à pessoa um jeito de tirá-la',
  ],
  premises: [
    { id: 'P1', text: 'O Racha organiza peladas. 3.000 dos jogadores dele já têm conta na Quadra Livre, com cartão guardado.' },
    { id: 'P2', text: 'O Racha quer reservar, cancelar e pagar a quadra em nome de quem organiza a pelada, pela API.' },
    { id: 'P3', text: 'As contas da Quadra Livre têm senha e segundo fator, como no módulo 2.' },
  ],
  metrics: [metricasApi.senhas, metricasApi.contaAlheia, metricasApi.vazada],
  steps: [
    {
      id: 'em-nome',
      kind: 'problema',
      short: 'Em nome',
      title: 'Reservar em nome de 3.000 jogadores',
      body: [
        'Com a chave da lição anterior, o Racha age em nome dele mesmo: lê horários, reserva para o próprio Racha. Agora ele quer mais. Quem organiza a pelada escolhe o horário no Racha, e o Racha reserva e paga na conta Quadra Livre dessa pessoa, com o cartão que ela já guardou lá.',
        'A reserva passa a ser do jogador, não do Racha. Então a Quadra Livre precisa saber duas coisas a cada chamada: qual app está pedindo, e se aquele jogador deixou esse app agir por ele. E o jogador precisa poder mudar de ideia.',
      ],
      diff: [{ op: '+', text: 'O Racha quer agir na conta de cada jogador' }],
      hud: { senhas: null, 'conta-alheia': null, vazada: null },
      hudTargets: { senhas: 0, 'conta-alheia': 0, vazada: 0 },
      scene: {
        add: racha.add,
        addLinks: racha.addLinks,
        trace: [
          { link: 'jogador-racha', kind: 'req', note: 'reserva sábado 9h' },
          { link: 'racha-app', kind: 'req', note: 'em nome de quem?' },
        ],
      },
      aprofundar: ['identidade-e-acesso/13-autorizacao-delegada'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Chave de API?',
      prompt: 'A chave de produção do app de torneios apareceu num repositório público. Qual é o primeiro passo?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'investigar',
          label: 'Descobrir primeiro quem publicou e o que já foi feito com ela',
          consequence: 'Enquanto se investiga, a chave continua valendo para qualquer um que a copiou.',
          hud: {},
        },
        {
          id: 'revogar',
          label: 'Revogar a chave na hora e emitir outra; investigar depois',
          consequence: 'Isso: a chave vazada para de funcionar na hora, e o parceiro segue com a nova.',
          hud: {},
        },
        {
          id: 'apagar',
          label: 'Pedir ao parceiro que apague o arquivo do repositório',
          consequence: 'O arquivo some, mas quem copiou a chave antes continua com ela, e ela continua valendo.',
          hud: {},
        },
      ],
      recommended: 'revogar',
      explanation: ['Credencial vazada se revoga primeiro. Guarde a ideia: o jogador também vai precisar revogar o que deu ao Racha.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'delegar',
      kind: 'decisao',
      short: 'Delegar',
      title: 'Como o Racha age pelo jogador',
      prompt: 'O Racha quer reservar e pagar em nome dos 3.000 jogadores que já têm conta na Quadra Livre. Como?',
      body: ['O painel mostra quantas senhas de jogadores ficam guardadas em apps, se um app pode agir numa conta que não o autorizou e se uma permissão vazada continua valendo.'],
      conceitos: [
        {
          id: 'acesso-delegado',
          termo: 'Acesso delegado',
          texto: 'O dono da conta autoriza um app a agir por ele, com limites e por um tempo, sem entregar a senha. Quem confere a senha e o segundo fator continua sendo só a Quadra Livre; o app recebe uma permissão, e a pessoa pode tirá-la.',
          formas: ['acessos delegados'],
        },
        {
          id: 'consentimento',
          termo: 'Tela de consentimento',
          texto: 'A página da própria Quadra Livre, com o jogador já logado, que mostra o que o app pede ("O Racha quer reservar, cancelar e pagar com o cartão guardado, em seu nome") e onde ele aprova ou recusa.',
          formas: ['telas de consentimento'],
        },
      ],
      options: [
        {
          id: 'senha',
          label: 'O app pede e-mail e senha do jogador e entra por ele',
          consequence: 'O Racha passa a guardar 3.000 senhas, que servem também para o resto da vida do jogador na Quadra Livre. O segundo fator vira obstáculo, e o Racha pede que o jogador o desligue. Para tirar o acesso do Racha, o jogador precisa trocar a senha, e a senha que vazar do Racha vale até alguém trocá-la.',
          hud: { senhas: 3000, 'conta-alheia': 0, vazada: 2 },
          scene: { update: [{ id: 'racha', meta: '3.000 senhas' }] },
        },
        {
          id: 'chave',
          label: 'O app usa a própria chave, com permissão para reservar em qualquer conta',
          consequence: 'Nenhuma senha sai da Quadra Livre, mas a chave do Racha pode tudo em qualquer conta. Um defeito no Racha que troca um número reserva e paga na conta errada, e nada impede.',
          hud: { senhas: 0, 'conta-alheia': 2, vazada: 0 },
          scene: { update: [{ id: 'racha', meta: 'pode tudo' }] },
        },
        {
          id: 'eterna',
          label: 'O app recebe, pela barra de endereço, uma permissão para a conta toda',
          consequence: 'O jogador aprova, mas a permissão fica gravada no histórico do navegador e em logs, pode tudo o que o jogador pode e não vence. Quem a copiar age na conta para sempre.',
          hud: { senhas: 0, 'conta-alheia': 0, vazada: 2 },
        },
        {
          id: 'aprova',
          label: 'O jogador entra na página da Quadra Livre e aprova o que o app pode',
          consequence: 'O jogador faz login onde sempre fez, vê o que o Racha pede e aprova. O Racha recebe uma permissão só para aquela conta e só para aquilo, e nunca vê a senha.',
          hud: { senhas: 0, 'conta-alheia': 0, vazada: 0 },
        },
      ],
      recommended: 'aprova',
      explanation: [
        'É **acesso delegado**: o jogador autoriza o Racha a agir por ele, com limites, e a senha nunca sai da Quadra Livre. O segundo fator continua funcionando, porque o login é o de sempre.',
        'O que o Racha pode aparece na **tela de consentimento**: "O Racha quer reservar, cancelar e pagar com o cartão guardado, em seu nome". Ver os cartões não está na lista: para cobrar o cartão guardado, o Racha não precisa ver o número. São os escopos de acesso da lição anterior, agora aprovados pela pessoa.',
      ],
      diff: [
        { op: '+', text: 'Jogador aprova o Racha na página da Quadra Livre' },
        { op: '+', text: 'Racha: reservar, cancelar e pagar, só naquela conta' },
      ],
      hud: { senhas: 0, 'conta-alheia': 0, vazada: 0 },
      scene: {
        addLinks: [{ id: 'jogador-app', from: 'jogador', to: 'app', label: 'aprova' }],
        trace: [
          { link: 'jogador-racha', kind: 'req', note: 'conectar' },
          { link: 'jogador-app', kind: 'req', note: 'login + aprovo' },
          { link: 'racha-app', kind: 'req', note: 'reserva por ele' },
        ],
      },
      aprofundar: ['identidade-e-acesso/13-autorizacao-delegada'],
      objetivo: 0,
    },
    {
      id: 'codigo',
      kind: 'solucao',
      short: 'Código',
      title: 'Como a permissão chega ao Racha',
      body: [
        'Depois da aprovação, a Quadra Livre manda o navegador de volta ao Racha com um código: `racha.app/volta?code=x7Q2`. O código vale 60 s e uma vez só. O servidor do Racha o troca pela permissão numa chamada direta à Quadra Livre, junto com o segredo do Racha. A permissão nunca passa pela barra de endereço.',
        'O endereço de volta foi cadastrado antes pelo Racha e é comparado letra por letra. Se a Quadra Livre aceitasse qualquer endereço que começa com `racha.app`, um link alterado mandaria o código para `racha.app.golpe.com`. E há uma prova a mais: antes de mandar o jogador, o Racha sorteia um valor e envia só o resumo dele; na troca, mostra o valor. Quem roubou o código no caminho não tem o valor.',
      ],
      conceitos: [
        {
          id: 'codigo-de-autorizacao',
          termo: 'Código de autorização',
          texto: 'O que volta ao app pelo navegador depois da aprovação. Vale segundos e uma vez só, e não serve para chamar a API: o servidor do app o troca pela permissão numa chamada direta, com o segredo dele.',
          formas: ['códigos de autorização'],
        },
        {
          id: 'endereco-de-volta-registrado',
          termo: 'Endereço de volta registrado',
          texto: 'O endereço do app para onde o navegador volta com o código, cadastrado antes e comparado letra por letra. Sem isso, um link alterado manda o código para o site de um atacante.',
          formas: ['endereços de volta registrados'],
        },
      ],
      diff: [
        { op: '+', text: 'Código de 60 s, trocado pelo servidor do Racha' },
        { op: '+', text: 'Endereço de volta comparado letra por letra' },
      ],
      hud: {},
      scene: {
        trace: [
          { link: 'jogador-app', kind: 'req', note: 'aprovo' },
          { link: 'jogador-racha', kind: 'req', note: 'volta?code=x7Q2' },
          { link: 'racha-app', kind: 'req', note: 'código + segredo' },
          { link: 'racha-app', kind: 'res', reverse: true, note: 'permissão' },
        ],
      },
      aprofundar: ['identidade-e-acesso/13-autorizacao-delegada'],
      pratica: {
        text: 'O nome do protocolo e da prova extra:',
        techs: ['OAuth 2.0 (fluxo com código de autorização)', 'PKCE'],
      },
      objetivo: 1,
    },
    {
      id: 'validade',
      kind: 'tradeoff',
      short: 'Validade',
      title: 'Permissão curta, renovação que se revoga',
      body: [
        'A permissão que o Racha manda em cada chamada vale 1 hora e só para o que o jogador aprovou. É um token assinado, como no módulo 2: a API confere a assinatura sem consultar o banco, e por isso é rápida. O preço é que ela não se revoga antes de vencer.',
        'Para não pedir aprovação a cada hora, o Racha recebe também uma segunda permissão, guardada no servidor dele, que só serve para buscar outra de 1 hora. Ela vale 30 dias, é trocada por uma nova a cada uso e fica no banco da Quadra Livre: quando o jogador clica em "tirar acesso do Racha", é ela que é revogada. Em no máximo 1 hora, o Racha para.',
      ],
      conceitos: [
        {
          id: 'token-de-acesso',
          termo: 'Token de acesso',
          texto: 'A permissão que o app manda em cada chamada: vale pouco tempo (aqui, 1 hora) e só para os escopos aprovados. A API confere a assinatura dele sem consultar o banco.',
          formas: ['tokens de acesso'],
        },
        {
          id: 'token-de-renovacao',
          termo: 'Token de renovação',
          texto: 'Uma segunda permissão, guardada no servidor do app, que busca um token de acesso novo sem incomodar a pessoa. Vale mais (aqui, 30 dias), é trocada a cada uso, e é ela que se revoga quando a pessoa tira o acesso.',
          formas: ['tokens de renovação'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Quanto mais longo o token de acesso, mais tempo o app continua agindo depois de a pessoa tirar o acesso. Curto na chamada, revogável na renovação.' },
      diff: [
        { op: '+', text: 'Token de acesso: 1 h, conferido sem banco' },
        { op: '+', text: 'Token de renovação: 30 dias, revogável' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'banco', parts: ['contas', 'reservas', 'renovações'] }],
        trace: [
          { link: 'racha-app', kind: 'req', note: 'token de acesso' },
          { link: 'racha-app', kind: 'req', note: 'renova após 1 h' },
          { link: 'app-banco', kind: 'hit', note: 'renovação válida?' },
        ],
      },
      aprofundar: ['identidade-e-acesso/13-autorizacao-delegada'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um app de controle de gastos quer ler o extrato do banco do usuário. Como?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'senha',
          label: 'Pedir a senha do banco e ler o extrato pela página dele',
          consequence: 'O app passa a poder fazer Pix com a senha que guardou, e cortar o acesso é trocar a senha do banco.',
          hud: {},
        },
        {
          id: 'aprovar',
          label: 'O usuário aprova, na página do banco, só a leitura do extrato',
          consequence: 'Isso: o app só lê, pelo tempo aprovado, e o usuário revoga pelo próprio banco quando quiser.',
          hud: {},
        },
        {
          id: 'tudo',
          label: 'O banco dá ao app um acesso de leitura a todas as contas dos clientes',
          consequence: 'Um defeito no app mostra o extrato de um cliente para outro, e nenhum deles autorizou nada.',
          hud: {},
        },
      ],
      recommended: 'aprovar',
      explanation: ['Acesso delegado: escopo mínimo, aprovado pela pessoa na página de quem guarda a conta, revogável lá.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Permissão, não senha',
      body: [
        'Com **acesso delegado**, o jogador aprova o Racha na **tela de consentimento** da Quadra Livre. O **código de autorização** volta ao **endereço de volta registrado** e é trocado pelo servidor do Racha. O **token de acesso** vale 1 hora, e o **token de renovação** é o que o jogador revoga. Nenhuma senha sai da Quadra Livre.',
        'Agora o app de torneios está pedindo horários demais, e os outros parceiros sentem. É a próxima lição.',
      ],
      callout: { tone: 'ideia', text: 'Quando um app age por alguém, pergunte: quem aprovou, o quê, por quanto tempo, e como a pessoa desfaz?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Diagrama da lição 5: o app de torneios e os outros 29 dividem o serviço de horários.
const horarios = {
  add: [
    { id: 'torneios', kind: 'externo' as const, label: 'App de torneios', col: 0, row: 0, meta: '300/s' },
    { id: 'outros', kind: 'externo' as const, label: 'Outros 29 apps', col: 0, row: 2, meta: '30/s' },
    { id: 'app', kind: 'servico' as const, label: 'Horários', col: 1, row: 1, meta: 'satura em 250/s', state: 'sobrecarga' as const },
    { id: 'banco', kind: 'banco' as const, label: 'Banco', col: 2, row: 1, parts: ['quadras', 'reservas'] },
  ],
  addLinks: [
    { id: 'torneios-app', from: 'torneios', to: 'app', label: 'horários' },
    { id: 'outros-app', from: 'outros', to: 'app' },
    { id: 'app-banco', from: 'app', to: 'banco' },
  ],
};

export const limiteDeUsoECotas = {
  id: 'limite-de-uso-e-cotas',
  locale: 'pt-br',
  title: 'Limite de uso e cotas',
  summary: 'Quanto cada cliente pode pedir, e o que acontece quando passa.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Segurar o parceiro que pede demais sem derrubar os outros',
    'Contar o uso de cada parceiro de um jeito que não muda com o número de instâncias',
    'Dizer ao parceiro recusado quando tentar de novo, e ligar a regra sem surpresa',
  ],
  premises: [
    { id: 'P1', text: 'O app de torneios consulta os horários das 600 quadras a cada 2 s, para pegar quem cancela: 600 ÷ 2 = 300 pedidos por segundo.' },
    { id: 'P2', text: 'Os outros 29 parceiros somam 30 pedidos por segundo.' },
    { id: 'P3', text: 'O serviço de horários roda em 3 instâncias e satura em 250 pedidos por segundo.' },
  ],
  metrics: [metricasApi.carga, metricasApi.p99Outros, metricasApi.recusados, metricasApi.repetidas],
  steps: [
    {
      id: 'demais',
      kind: 'problema',
      short: 'Demais',
      title: 'Um parceiro pedindo por 30',
      body: [
        'O app de torneios quer avisar os jogadores quando um horário vaga. Para isso, pergunta os horários das 600 quadras a cada 2 s: 300 pedidos por segundo, dia e noite, ≈26 milhões por dia (300 × 86.400). Os outros 29 parceiros juntos fazem 30 por segundo.',
        'O serviço de horários aguenta 250 por segundo. Com 330 chegando, está a 132% da capacidade: os pedidos fazem fila, e o p99 dos outros parceiros foi de 120 ms para 4.000 ms. Quem paga a conta são os 29 que não fizeram nada.',
      ],
      diff: [
        { op: '+', text: 'Torneios: 300 pedidos/s; os outros 29: 30/s' },
        { op: '+', text: 'Serviço de horários a 132%; p99 dos outros 4.000 ms' },
      ],
      hud: { carga: 132, 'p99-outros': 4000, recusados: 0, repetidas: 0 },
      hudTargets: { carga: 60, 'p99-outros': 200, recusados: 0, repetidas: 0 },
      scene: {
        add: horarios.add,
        addLinks: horarios.addLinks,
        trace: [
          { link: 'torneios-app', kind: 'req', note: '300/s' },
          { link: 'outros-app', kind: 'req', note: '30/s' },
          { link: 'outros-app', kind: 'falha', reverse: true, note: '4.000 ms' },
        ],
      },
      aprofundar: ['apis-e-contratos/18-contrato-de-rate-limiting-e-quotas'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Acesso delegado?',
      prompt: 'Na tela de consentimento, o Racha pediu "reservar em seu nome" e "ver seus cartões". Ele só reserva e cobra o cartão guardado. Precisa do segundo?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'sim',
          label: 'Precisa, para cobrar o cartão guardado do jogador',
          consequence: 'Cobrar o cartão guardado não exige ver o número. O pedido a mais só aumenta o que vaza se o Racha for invadido.',
          hud: {},
        },
        {
          id: 'nao',
          label: 'Não: o app pede só a permissão que vai usar de fato',
          consequence: 'Isso: menor privilégio. "Ver seus cartões" sai do pedido, e o jogador aprova com mais confiança.',
          hud: {},
        },
        {
          id: 'tanto',
          label: 'Tanto faz, o jogador pode recusar o que quiser na tela',
          consequence: 'A maioria aprova tudo sem ler. Quem pede menos é quem protege o jogador.',
          hud: {},
        },
      ],
      recommended: 'nao',
      explanation: ['Cada permissão é do tamanho do uso. Agora o mesmo raciocínio vale para quanto cada parceiro pode pedir.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'teto',
      kind: 'decisao',
      short: 'Teto',
      title: 'Onde pôr o teto',
      prompt: 'O app de torneios faz 300 pedidos por segundo, e o serviço de horários satura em 250. O que fazer?',
      body: ['O painel mostra a carga do serviço de horários, o tempo de resposta para os outros parceiros (p99), os pedidos legítimos recusados por dia e as chamadas repetidas que não têm como dar certo.'],
      conceitos: [
        {
          id: 'limite-por-cliente',
          termo: 'Limite por cliente',
          texto: 'Teto de pedidos por chave de API num período, contado num lugar só para todas as instâncias: um contador compartilhado, num cache. Não importa de que IP o parceiro chama nem que instância o atende: o teto é dele.',
          formas: ['limites por cliente'],
        },
        {
          id: 'rajada',
          termo: 'Rajada permitida',
          texto: 'A folga acima da taxa de fundo, para picos curtos: 10 pedidos por segundo em média, mas até 50 de uma vez. O parceiro que junta pedidos por um instante passa; quem sustenta mais que a taxa é recusado.',
          formas: ['rajada', 'rajadas'],
        },
      ],
      options: [
        {
          id: 'ip',
          label: 'Teto por endereço IP, como foi feito no crescimento do encurtador',
          consequence: 'Com 40 pedidos por segundo por IP, o app de torneios espalha os pedidos por 5 IPs e segue com 200 por segundo: carga 92%. E três parceiros pequenos que saem pelo mesmo IP da nuvem somam mais de 40 nos picos: ≈2.400 pedidos legítimos recusados por dia.',
          hud: { carga: 92, 'p99-outros': 1500, recusados: 2400, repetidas: 0 },
          scene: { update: [{ id: 'app', meta: 'teto por IP', state: 'ok' }] },
        },
        {
          id: 'memoria',
          label: 'Teto por chave, e cada instância conta os pedidos na própria memória',
          consequence: 'Para o teto somar 10, cada uma das 3 instâncias deixa passar 10 ÷ 3 ≈ 3 por segundo, e a conta muda a cada instância que entra ou sai. A carga fica em (10 + 30) ÷ 250 = 16%. Mas quando o balanceador manda vários pedidos seguidos de um parceiro à mesma instância, ele é recusado abaixo dos 10 que contratou: ≈300 por dia.',
          hud: { carga: 16, 'p99-outros': 120, recusados: 300, repetidas: 0 },
          scene: { update: [{ id: 'app', meta: 'conta em cada uma', state: 'ok' }] },
        },
        {
          id: '503',
          label: 'Responder 503, servidor ocupado, a quem passar do teto',
          consequence: 'O teto segura a carga, mas 503 quer dizer "falha nossa, tente de novo". A biblioteca do app de torneios repete cada recusa 3 vezes na hora: 290 × 3 = 870 pedidos por segundo a mais, ≈75 milhões por dia que não têm como dar certo, e o alarme dos parceiros dispara de madrugada como se a Quadra Livre estivesse fora.',
          hud: { carga: 16, 'p99-outros': 120, recusados: 0, repetidas: 75000000 },
        },
        {
          id: 'chave',
          label: 'Teto por chave, contado num lugar só, com folga para picos curtos',
          consequence: 'O app de torneios passa a ter 10 pedidos por segundo, até 50 de uma vez. A carga cai para (10 + 30) ÷ 250 = 16%, e os outros parceiros voltam a 120 ms.',
          hud: { carga: 16, 'p99-outros': 120, recusados: 0, repetidas: 0 },
        },
      ],
      recommended: 'chave',
      explanation: [
        'É o **limite por cliente**: o teto é da chave de API, não do IP nem da instância. As 3 instâncias somam os pedidos num contador compartilhado, num cache, e o teto não muda quando entra uma instância nova.',
        'A folga é a **rajada permitida**: taxa de fundo de 10 por segundo, e até 50 de uma vez. Uma academia que abre a agenda e pede 30 horários num instante passa; quem sustenta 300 por segundo, não. O pedido acima do teto recebe **429**, "pedidos demais", no formato único de erro. Recusar custa uma consulta ao contador, muito menos que montar os horários; por isso a carga conta só o que passa.',
      ],
      diff: [
        { op: '+', text: 'Teto por chave: 10/s, rajada de 50' },
        { op: '+', text: 'Contador compartilhado entre as 3 instâncias' },
        { op: '~', text: 'Carga 132% → 16%; p99 dos outros 4.000 → 120 ms' },
      ],
      hud: { carga: 16, 'p99-outros': 120, recusados: 0, repetidas: 0 },
      scene: {
        add: [{ id: 'contador', kind: 'cache', label: 'Contador', col: 1, row: 0, meta: 'por chave' }],
        addLinks: [{ id: 'app-contador', from: 'app', to: 'contador' }],
        update: [{ id: 'app', meta: '3 instâncias · 16%', state: 'ok' }, { id: 'torneios', meta: '10/s' }],
        trace: [
          { link: 'torneios-app', kind: 'req', note: '11º no segundo' },
          { link: 'app-contador', kind: 'hit', note: 'passou do teto' },
          { link: 'torneios-app', kind: 'falha', reverse: true, note: '429' },
          { link: 'outros-app', kind: 'res', reverse: true, note: '120 ms' },
        ],
      },
      aprofundar: ['apis-e-contratos/18-contrato-de-rate-limiting-e-quotas', 'resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting'],
      objetivo: 1,
    },
    {
      id: 'origem',
      kind: 'solucao',
      short: 'Origem',
      title: 'O teto por IP continua, para quem não tem chave',
      body: [
        'No crescimento do encurtador, o teto por endereço IP valia para quem criava link sem conta, e lá estava certo. Aqui, ele serve para a parte da API que se chama sem chave, como a busca pública de horários e o cadastro de parceiro: 5 pedidos por segundo por IP, para um robô não varrer tudo.',
        'Para parceiros, não serve. Vários saem pelo mesmo IP da nuvem e seriam recusados juntos, e quem quer passar do teto troca de IP quando quer. A chave, que identifica o parceiro, é a medida certa.',
      ],
      conceitos: [
        {
          id: 'limite-por-origem',
          termo: 'Limite por origem',
          texto: 'Teto de pedidos por endereço IP num período; passou, a resposta é 429, "pedidos demais". Serve para quem chama sem chave nem conta. Para parceiros não serve: vários dividem o mesmo IP, e um parceiro troca de IP quando quer.',
          formas: ['limites por origem'],
        },
      ],
      diff: [{ op: '+', text: 'Sem chave: 5 pedidos/s por IP' }],
      hud: {},
      scene: {
        add: [{ id: 'anonimo', kind: 'cliente', label: 'Busca pública', col: 1, row: 2 }],
        addLinks: [{ id: 'anonimo-app', from: 'anonimo', to: 'app', label: 'sem chave' }],
        trace: [
          { link: 'anonimo-app', kind: 'req', note: '6º no segundo' },
          { link: 'anonimo-app', kind: 'falha', reverse: true, note: '429' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/10-algoritmos-de-rate-limiting'],
      objetivo: 1,
    },
    {
      id: 'cota',
      kind: 'tradeoff',
      short: 'Cota',
      title: 'Por segundo e por mês',
      body: [
        'O teto por segundo protege o serviço agora. O uso do mês é outra conta, que depende do plano: no grátis, 300 mil chamadas por mês; no profissional, 5 milhões. A 10 por segundo o dia todo, o app de torneios faria 864.000 chamadas por dia e passaria dos 5 milhões em 6 dias.',
        'As duas recusas são 429, mas pedem reações opostas, e a resposta diz qual é: `limite_de_taxa`, com "tente em 12 s", passa sozinho; `cota_esgotada` só passa no mês seguinte ou com outro plano. O parceiro programa a espera certa em vez de adivinhar.',
      ],
      conceitos: [
        {
          id: 'cota-de-uso',
          termo: 'Cota de uso',
          texto: 'Quanto um parceiro pode usar num período longo, somando as chaves dele, conforme o plano: aqui, 300 mil chamadas por mês no grátis e 5 milhões no profissional. Esgotada, esperar segundos não adianta.',
          formas: ['cotas de uso'],
        },
        {
          id: 'aviso-de-espera',
          termo: 'Aviso de quando tentar de novo',
          texto: 'A resposta 429 diz em quantos segundos tentar (`Retry-After: 12`) e traz um código que separa `limite_de_taxa`, que passa em segundos, de `cota_esgotada`, que não passa. Cada resposta também diz quanto ainda resta.',
        },
      ],
      callout: { tone: 'ideia', text: 'O app de torneios consulta tanto porque não sabe quando um horário vaga. Limitar segura o estrago; a lição Webhook enviado tira o motivo.' },
      diff: [
        { op: '+', text: 'Cota por mês, por plano: 300 mil e 5 milhões' },
        { op: '+', text: '429 diz quando tentar e qual dos dois limites foi' },
      ],
      hud: {},
      scene: {
        trace: [
          { link: 'torneios-app', kind: 'req' },
          { link: 'torneios-app', kind: 'falha', reverse: true, note: '429 · em 12 s' },
        ],
      },
      aprofundar: ['apis-e-contratos/18-contrato-de-rate-limiting-e-quotas'],
      pratica: {
        text: 'Onde o teto costuma ser contado, e o algoritmo mais usado:',
        techs: ['balde de fichas (token bucket)', 'Redis', 'NGINX limit_req'],
      },
      objetivo: 2,
    },
    {
      id: 'observar',
      kind: 'solucao',
      short: 'Observar',
      title: 'Ligar a regra sem surpresa',
      body: [
        'Uma regra nova de limite pode recusar quem não devia. Então ela roda uma semana só registrando quem bloquearia, no log e numa métrica por chave, sem bloquear ninguém.',
        'Na semana de observação apareceram duas academias que pedem 30 horários de uma vez às 7h, quando abrem a agenda do dia: acima de 10 por segundo, mas dentro da rajada de 50. E o app de torneios, avisado com uma semana de antecedência, já tinha baixado o ritmo. Quando a regra liga, nenhum pedido legítimo é recusado.',
      ],
      conceitos: [
        {
          id: 'modo-observacao',
          termo: 'Modo observação',
          texto: 'A regra nova roda um tempo só registrando quem ela bloquearia, sem bloquear. O time confere o log antes de ligar e acha o parceiro legítimo que passaria do teto.',
        },
      ],
      diff: [{ op: '+', text: 'Uma semana registrando antes de bloquear' }],
      hud: {},
      scene: {
        trace: [
          { link: 'outros-app', kind: 'req', note: '30 de uma vez' },
          { link: 'app-contador', kind: 'hit', note: 'dentro da rajada' },
        ],
      },
      aprofundar: ['apis-e-contratos/18-contrato-de-rate-limiting-e-quotas'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma API gratuita de previsão do tempo é usada por milhares de apps, com chave, e por sites que chamam sem chave. Como limitar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'ip',
          label: 'Um teto por IP para todo mundo, com chave ou sem',
          consequence: 'Os apps que rodam na mesma nuvem dividem o teto, e quem tem chave é tratado como anônimo.',
          hud: {},
        },
        {
          id: 'chave',
          label: 'Teto e cota por chave; sem chave, um teto baixo por IP',
          consequence: 'Isso: cada app tem o seu teto, e quem chama sem chave recebe pouco e um aviso de "crie uma chave".',
          hud: {},
        },
        {
          id: 'nada',
          label: 'Nenhum teto, e aumentar os servidores quando a carga subir',
          consequence: 'Um único app mal escrito decide o tamanho da conta da nuvem, e os outros ficam lentos até a máquina nova subir.',
          hud: {},
        },
      ],
      recommended: 'chave',
      explanation: ['Limite por cliente e cota de uso para quem tem chave; limite por origem para quem não tem.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Cada parceiro com o seu teto',
      body: [
        'O **limite por cliente** conta por chave, num lugar só, com uma **rajada permitida** para picos curtos. O **limite por origem** fica para quem chama sem chave. A **cota de uso** é o teto do mês, e o **aviso de quando tentar de novo** diz qual dos dois foi. O **modo observação** liga a regra sem surpresa. A carga caiu de 132% para 16%.',
        'O app de torneios ainda quer saber quando um horário vaga. A próxima mudança é no próprio contrato: um campo que nasceu errado.',
      ],
      callout: { tone: 'ideia', text: 'Para cada limite, pergunte: conta o quê, onde, e o que o parceiro recusado sabe fazer com a resposta?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Diagrama da lição 6: os 30 parceiros leem o campo preco.
const precos = {
  add: [
    { id: 'parceiros', kind: 'externo' as const, label: 'Apps parceiros', col: 0, row: 1, meta: '30 leem preco' },
    { id: 'app', kind: 'servico' as const, label: 'App', col: 1, row: 1, meta: 'preco: "120,00"' },
    { id: 'banco', kind: 'banco' as const, label: 'Banco', col: 1, row: 2, parts: ['quadras', 'reservas'] },
  ],
  addLinks: [
    { id: 'parceiros-app', from: 'parceiros', to: 'app', label: 'API' },
    { id: 'app-banco', from: 'app', to: 'banco' },
  ],
};

export const versionarSemQuebrar = {
  id: 'versionar-sem-quebrar',
  locale: 'pt-br',
  title: 'Versionar sem quebrar',
  summary: 'Mudar a API sem derrubar quem já usa.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Separar a mudança que ninguém percebe da que quebra quem já usa',
    'Trocar um campo com prazo e aviso, sem quebrar os parceiros',
    'Saber quem ainda usa o antigo antes de desligá-lo',
  ],
  premises: [
    { id: 'P1', text: 'Na primeira versão da API, o campo `preco` saiu como texto: "120,00".' },
    { id: 'P2', text: 'O time quer o preço em centavos inteiros com a moeda, como no módulo 7: `{"centavos": 12000, "moeda": "BRL"}`.' },
    { id: 'P3', text: 'Os 30 parceiros leem `preco`. Hoje há uma versão da API no ar, e o time gasta ≈2 h por semana mantendo-a.' },
  ],
  metrics: [metricasApi.quebradas, metricasApi.versoes, metricasApi.manutencao],
  steps: [
    {
      id: 'preco',
      kind: 'problema',
      short: 'Preço',
      title: 'Um campo que nasceu errado',
      body: [
        'O `preco` nasceu como texto, "120,00", do jeito que a tela mostrava. Os parceiros sofrem com ele: cada um converte de um jeito, um app de academia lê "1.200,00" como 1,2 real, e ninguém sabe a moeda.',
        'O time quer `{"centavos": 12000, "moeda": "BRL"}`, centavos inteiros com a moeda, como manda o módulo 7. A mudança em si é uma linha. O difícil é que 30 sistemas, que a Quadra Livre não controla, leem esse campo hoje.',
      ],
      diff: [{ op: '+', text: 'preco: "120,00", lido pelos 30 parceiros' }],
      hud: { quebradas: 0, versoes: 1, manutencao: 2 },
      hudTargets: { quebradas: 0, versoes: 1 },
      scene: {
        add: precos.add,
        addLinks: precos.addLinks,
        trace: [
          { link: 'parceiros-app', kind: 'req', note: 'GET /quadras/q_81' },
          { link: 'parceiros-app', kind: 'res', reverse: true, note: 'preco: "120,00"' },
        ],
      },
      aprofundar: ['apis-e-contratos/07-convencoes-de-representacao-de-dados'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Limite de uso e cotas?',
      prompt: 'Um parceiro recebeu 429 com o código `cota_esgotada`. Tentar de novo daqui a 12 s resolve?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'sim',
          label: 'Resolve: todo 429 passa depois de alguns segundos',
          consequence: 'Só o `limite_de_taxa` passa em segundos. A cota não volta em segundos, e o parceiro vai bater na mesma recusa.',
          hud: {},
        },
        {
          id: 'nao',
          label: 'Não: só no mês seguinte, ou mudando para outro plano',
          consequence: 'Isso: `cota_esgotada` não passa sozinha. O código existe para o parceiro não repetir à toa.',
          hud: {},
        },
        {
          id: 'outra',
          label: 'Resolve se ele trocar de chave antes de tentar de novo',
          consequence: 'A cota é do parceiro e do plano dele, não da chave. Trocar a chave não muda o que ele já gastou.',
          hud: {},
        },
      ],
      recommended: 'nao',
      explanation: ['O código diz ao programa o que fazer. Agora, o que acontece quando é o próprio contrato que muda.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'mudar',
      kind: 'decisao',
      short: 'Mudar',
      title: 'Como trocar o formato do preço',
      prompt: 'O campo `preco` sai hoje como texto ("120,00") e precisa virar centavos com a moeda. Como mudar?',
      body: ['O painel mostra as integrações de parceiros quebradas, quantas versões ficam no ar e as horas de manutenção da API por semana.'],
      conceitos: [
        {
          id: 'mudanca-compativel',
          termo: 'Mudança compatível',
          texto: 'Mudar a API só acrescentando: um campo opcional, uma rota nova, um valor que o cliente já sabe ignorar. Quem não usa a novidade não percebe nada.',
          formas: ['mudanças compatíveis'],
        },
        {
          id: 'prazo-de-desativacao',
          termo: 'Prazo de desativação',
          texto: 'A data, anunciada com meses de antecedência, em que um campo ou uma versão deixa de existir. Vai na documentação, num aviso em cada resposta que ainda usa o antigo e num guia de migração.',
          formas: ['prazos de desativação'],
        },
      ],
      options: [
        {
          id: 'sexta',
          label: 'Trocar o formato de `preco` na sexta, com aviso no blog',
          consequence: 'Ninguém lê o blog a tempo. Na sexta, 19 dos 30 apps recebem um objeto onde esperavam texto e param de mostrar preços, ou mostram "[object Object]".',
          hud: { quebradas: 19, versoes: 1, manutencao: 2 },
          scene: { update: [{ id: 'parceiros', state: 'falha', meta: '19 quebrados' }] },
        },
        {
          id: 'copia',
          label: 'Copiar a API inteira para uma segunda versão, com o campo novo',
          consequence: 'Ninguém quebra, mas agora são duas APIs inteiras no ar. Cada correção é feita duas vezes, e a manutenção vai de 2 para 9 h por semana, por um campo.',
          hud: { quebradas: 0, versoes: 2, manutencao: 9 },
          scene: { add: [{ id: 'v2', kind: 'servico', label: 'Cópia /v2', col: 1, row: 0 }], addLinks: [{ id: 'parceiros-v2', from: 'parceiros', to: 'v2', label: 'v2' }] },
        },
        {
          id: 'email',
          label: 'Avisar por e-mail e trocar o formato daqui a 30 dias',
          consequence: 'Melhor que a sexta, mas 7 parceiros não leem o e-mail ou não têm tempo de mudar em 30 dias. No dia 31, eles quebram.',
          hud: { quebradas: 7, versoes: 1, manutencao: 2 },
          scene: { update: [{ id: 'parceiros', state: 'falha', meta: '7 quebrados' }] },
        },
        {
          id: 'ao-lado',
          label: 'Campo novo ao lado e data marcada para desligar o antigo',
          consequence: 'O campo `preco_em_centavos` entra hoje, e `preco` continua preenchido como sempre. Quem não mudar não quebra; quem mudar já usa o novo. Uma versão no ar.',
          hud: { quebradas: 0, versoes: 1, manutencao: 2 },
        },
      ],
      recommended: 'ao-lado',
      explanation: [
        'Acrescentar `preco_em_centavos` ao lado de `preco` é uma **mudança compatível**: quem lê `preco` continua lendo, e ninguém percebe. É o "expandir, migrar, contrair" da migração de esquema do módulo 6, agora no contrato: expande com o campo novo, os parceiros migram, e o antigo sai depois.',
        'O "depois" tem data: o **prazo de desativação**, 6 meses. Ele vai na documentação, num guia de migração com exemplo, e em cada resposta que ainda traz `preco`, num cabeçalho de aviso que diz a data.',
      ],
      diff: [
        { op: '+', text: 'preco_em_centavos: {"centavos": 12000, "moeda": "BRL"}' },
        { op: '~', text: 'preco continua, com data para sair: 6 meses' },
      ],
      hud: { quebradas: 0, versoes: 1, manutencao: 2 },
      scene: {
        update: [{ id: 'app', meta: 'preco + centavos' }],
        add: [{ id: 'guia', kind: 'arquivo', label: 'Guia de migração', col: 2, row: 0, meta: 'prazo: 6 meses' }],
        trace: [
          { link: 'parceiros-app', kind: 'req', note: 'GET /quadras/q_81' },
          { link: 'parceiros-app', kind: 'res', reverse: true, note: 'preco + centavos' },
        ],
      },
      aprofundar: ['apis-e-contratos/14-compatibilidade-e-evolucao-de-schema', 'apis-e-contratos/17-deprecacao-e-sunset'],
      objetivo: 1,
    },
    {
      id: 'quebra',
      kind: 'solucao',
      short: 'Quebra',
      title: 'O que quebra, e quem não quebra',
      body: [
        'Trocar o tipo de `preco` quebraria; acrescentar `preco_em_centavos`, não. A lista do que quebra é curta e vale decorar: remover ou renomear um campo, mudar o tipo ou o significado dele, e apertar uma validação que antes passava, como passar a exigir um campo que era opcional.',
        'O outro lado também conta. O contrato da Quadra Livre avisa, desde o primeiro dia, que campos novos podem aparecer e que `status` pode ganhar valores. O parceiro bem escrito ignora o que não conhece e trata um `status` estranho como "outro". Com ele, acrescentar é sempre seguro.',
      ],
      conceitos: [
        {
          id: 'mudanca-que-quebra',
          termo: 'Mudança que quebra',
          texto: 'Remover ou renomear um campo, mudar o tipo ou o significado dele, ou apertar uma validação que antes passava. Quem dependia do jeito antigo para de funcionar sem ter mudado nada.',
          formas: ['mudanças que quebram'],
        },
        {
          id: 'leitor-tolerante',
          termo: 'Leitor tolerante',
          texto: 'O cliente que ignora o campo que não conhece e trata um valor novo de uma lista como "outro", em vez de falhar. O contrato avisa desde o início que a resposta pode crescer.',
          formas: ['leitores tolerantes'],
        },
      ],
      diff: [{ op: '+', text: 'Contrato: campos e valores de status podem crescer' }],
      hud: {},
      scene: {
        trace: [{ link: 'parceiros-app', kind: 'res', reverse: true, note: 'campo novo: ignora' }],
      },
      aprofundar: ['apis-e-contratos/14-compatibilidade-e-evolucao-de-schema'],
      objetivo: 0,
    },
    {
      id: 'versao',
      kind: 'tradeoff',
      short: 'Versão',
      title: 'Quando vale uma versão nova',
      body: [
        'Às vezes não dá para acrescentar ao lado. Se "reserva" passar a querer dizer um bloco de horários, e não um horário, o mesmo endereço não pode responder as duas coisas. Aí entra uma versão nova, no endereço: `/v2/reservas`, com a `/v1/` ainda no ar até o prazo dela.',
        'Cada versão viva é código a manter, testar e corrigir duas vezes. Por isso ela é a exceção, para quando o significado muda, e nunca há mais de duas no ar ao mesmo tempo. Um campo com formato novo, como o preço, não vale uma versão.',
      ],
      conceitos: [
        {
          id: 'versao-da-api',
          termo: 'Versão da API',
          texto: 'Uma segunda edição do contrato, no endereço (`/v2/reservas`), para quando o significado muda e não dá para acrescentar ao lado. Cada versão viva custa manutenção: no máximo duas ao mesmo tempo.',
          formas: ['versões da API'],
        },
      ],
      diff: [{ op: '+', text: 'Versão nova só se o significado mudar; no máximo duas' }],
      hud: {},
      scene: {},
      aprofundar: ['apis-e-contratos/16-versionamento-de-api'],
      objetivo: 0,
    },
    {
      id: 'medir',
      kind: 'solucao',
      short: 'Medir',
      title: 'Desligar quando ninguém mais usa',
      body: [
        'No mês 5, quem ainda depende de `preco`? O servidor não vê o que o parceiro lê na resposta, então o palpite não serve: quem migra avisa. O guia pede que, depois de mudar, o parceiro chame com `?sem_preco=1`, e a resposta dele sai sem `preco`. O App registra, em cada chamada, a versão, a chave e se veio esse sinal: no log e numa métrica por parceiro, como no módulo 5.',
        'A métrica mostra 2 parceiros que ainda não mandam o sinal no mês 5. O time liga para os dois, e eles mudam. No dia marcado, o uso está em zero, e o campo sai sem quebrar ninguém.',
      ],
      conceitos: [
        {
          id: 'uso-por-versao',
          termo: 'Uso medido por versão',
          texto: 'A versão de cada chamada, e se quem chamou já pediu o formato novo, vão no log e numa métrica, junto com a chave. Desliga-se quando ninguém mais chama sem o formato novo; antes disso, chama-se quem ainda falta.',
        },
      ],
      diff: [
        { op: '+', text: 'Métrica: quem ainda não pede sem_preco, por parceiro' },
        { op: '-', text: 'preco sai no prazo, com uso zero' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'app', meta: 'mede o sinal' }, { id: 'guia', meta: 'faltam 0' }],
        trace: [{ link: 'parceiros-app', kind: 'req', note: '?sem_preco=1' }],
      },
      aprofundar: ['apis-e-contratos/17-deprecacao-e-sunset', 'apis-e-contratos/16-versionamento-de-api'],
      pratica: {
        text: 'Cabeçalhos que avisam a data em cada resposta:',
        techs: ['Deprecation', 'Sunset (RFC 8594)'],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'A API de dados abertos da prefeitura quer renomear o campo `bairro` para `distrito`. Como?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'renomear',
          label: 'Renomear de uma vez, com aviso no portal da prefeitura',
          consequence: 'Os painéis de jornais e universidades que leem `bairro` param no dia seguinte.',
          hud: {},
        },
        {
          id: 'lado',
          label: '`distrito` ao lado, prazo para `bairro`, medir quem migrou',
          consequence: 'Isso: ninguém quebra, todos têm data, e quem migrou pede a resposta sem `bairro`; a prefeitura sabe quem avisar antes de tirar.',
          hud: {},
        },
        {
          id: 'v2',
          label: 'Uma API nova, `/v2/`, com o campo renomeado e o resto igual',
          consequence: 'Duas APIs inteiras para manter por um nome de campo, e quem nunca usou `bairro` também precisa migrar.',
          hud: {},
        },
      ],
      recommended: 'lado',
      explanation: ['Mudança compatível, prazo de desativação e uso medido: versão nova só quando o significado muda.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Acrescentar, avisar, medir, tirar',
      body: [
        'A **mudança compatível** acrescenta sem quebrar, e o **leitor tolerante** ignora o que não conhece. A **mudança que quebra** entra ao lado, com **prazo de desativação**, e sai quando o **uso medido por versão** chega a zero. Uma **versão da API** nova fica para quando o significado muda. Nenhuma integração quebrou, e há uma versão no ar.',
        'O app de torneios ainda pergunta pelos horários sem parar, porque não sabe quando um vaga. A próxima lição inverte a conversa: a Quadra Livre avisa.',
      ],
      callout: { tone: 'ideia', text: 'Antes de mudar um campo, pergunte: um parceiro que não leu nada continua funcionando amanhã?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Diagrama da lição 7: o clube cancela, e o aviso sai pela caixa de saída e pelo trabalhador.
const avisos = {
  add: [
    { id: 'clubes', kind: 'empresa' as const, label: 'Clubes', col: 0, row: 1 },
    { id: 'app', kind: 'servico' as const, label: 'App', col: 1, row: 1, meta: '3 instâncias' },
    { id: 'banco', kind: 'banco' as const, label: 'Banco', col: 1, row: 2, parts: ['reservas', 'caixa de saída'] },
    { id: 'fila', kind: 'fila' as const, label: 'Fila de tarefas', col: 2, row: 2 },
    { id: 'trab', kind: 'servico' as const, label: 'Trabalhador', col: 3, row: 2 },
    { id: 'parceiros', kind: 'externo' as const, label: 'Apps parceiros', col: 3, row: 1, meta: '30' },
  ],
  addLinks: [
    { id: 'clubes-app', from: 'clubes', to: 'app', label: 'cancela' },
    { id: 'app-banco', from: 'app', to: 'banco' },
    { id: 'banco-fila', from: 'banco', to: 'fila' },
    { id: 'fila-trab', from: 'fila', to: 'trab' },
    { id: 'parceiros-app', from: 'parceiros', to: 'app', label: 'mudou algo?' },
  ],
};

export const webhookEnviado = {
  id: 'webhook-enviado',
  locale: 'pt-br',
  title: 'Webhook enviado',
  summary: 'Avisar o parceiro com assinatura e nova tentativa.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Trocar milhões de perguntas por milhares de avisos',
    'Entregar cada aviso mesmo com o parceiro fora do ar, sem atrasar os outros',
    'Mandar avisos que não vazam dados nem abrem a rede interna',
  ],
  premises: [
    { id: 'P1', text: 'Os 30 parceiros perguntam "mudou alguma coisa?" a cada 30 s, em média para 40 clubes cada: 30 × 40 × 2.880 ≈ 3,5 milhões de perguntas por dia, ≈40 por segundo.' },
    { id: 'P2', text: 'Por dia acontecem ≈600 cancelamentos e remarcações. Cada clube é acompanhado por ≈10 parceiros (30 × 40 ÷ 120).' },
    { id: 'P3', text: 'Um clube cancela uma reserva pelo site da Quadra Livre em 150 ms (p99).' },
  ],
  metrics: [metricasApi.perdidos, metricasApi.p99Cancelar, metricasApi.atraso],
  steps: [
    {
      id: 'perguntas',
      kind: 'problema',
      short: 'Perguntas',
      title: '3,5 milhões de perguntas para 600 novidades',
      body: [
        'Para saber se um horário vagou, cada parceiro pergunta a cada 30 s, para cada clube que acompanha: ≈3,5 milhões de perguntas por dia. Quase todas recebem "nada mudou". Acontecem ≈600 cancelamentos e remarcações por dia, e cada clube é acompanhado por ≈10 parceiros (30 × 40 ÷ 120): ≈6.000 avisos dariam a mesma informação.',
        'No módulo 7, a Cooperativa Raiz recebia o webhook do provedor de pagamento. Agora a Quadra Livre é quem manda: cada parceiro cadastra um endereço e os tipos de aviso que quer, e a Quadra Livre o chama quando uma reserva muda. Do lado de quem manda, as perguntas são outras: e se o parceiro estiver fora do ar?',
      ],
      diff: [
        { op: '+', text: '≈3,5 milhões de perguntas por dia' },
        { op: '+', text: 'A Quadra Livre passa a mandar webhooks' },
      ],
      hud: { perdidos: null, 'p99-cancelar': 150, atraso: null },
      hudTargets: { perdidos: 0, 'p99-cancelar': 150 },
      scene: {
        add: avisos.add,
        addLinks: avisos.addLinks,
        trace: [
          { link: 'parceiros-app', kind: 'req', note: 'mudou algo?' },
          { link: 'parceiros-app', kind: 'res', reverse: true, note: 'nada' },
          { link: 'parceiros-app', kind: 'req', note: 'e agora?' },
        ],
      },
      aprofundar: ['apis-e-contratos/19-webhooks-de-saida'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Versionar sem quebrar?',
      prompt: 'A Quadra Livre quer acrescentar `aguardando_pagamento` aos valores possíveis de `status`. Isso quebra os parceiros?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'sempre',
          label: 'Quebra todos: é mudar o significado de um campo que eles leem',
          consequence: 'O significado de `status` não mudou; a lista cresceu. Quem foi avisado disso desde o início não quebra.',
          hud: {},
        },
        {
          id: 'tolerante',
          label: 'Não quebra quem trata valor desconhecido como "outro"',
          consequence: 'Isso: o contrato avisa desde o primeiro dia que a lista cresce, e o leitor tolerante segue funcionando.',
          hud: {},
        },
        {
          id: 'v2',
          label: 'Só não quebra se o valor entrar numa versão nova da API',
          consequence: 'Uma versão nova por um valor a mais seria a cópia da API que a lição evitou. Acrescentar é compatível.',
          hud: {},
        },
      ],
      recommended: 'tolerante',
      explanation: ['Acrescentar é seguro para o leitor tolerante. Agora, mandar a mudança em vez de esperar a pergunta.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'entregar',
      kind: 'decisao',
      short: 'Entregar',
      title: 'Como entregar o aviso',
      prompt: 'A chuva cancela 80 reservas às 17h, e a Quadra Livre avisa cada parceiro que acompanha aqueles clubes. Um dos parceiros está fora do ar há 2 dias. Como entregar o aviso?',
      body: ['O painel mostra os avisos perdidos por semana, o tempo para o clube cancelar (p99) e o atraso dos avisos aos outros parceiros.'],
      conceitos: [
        {
          id: 'reenvio-com-espera',
          termo: 'Cronograma de reenvio',
          texto: 'As novas tentativas de um aviso que falhou, com pausa crescente (1 min, 5 min, 30 min, 2 h…) até um prazo de dias, aqui 3. Cada pausa leva uma variação aleatória, para os avisos de um parceiro que volta não chegarem todos no mesmo segundo. Se o parceiro responde 410, a Quadra Livre para.',
          formas: ['cronogramas de reenvio'],
        },
        {
          id: 'fila-por-destino',
          termo: 'Fila por destino',
          texto: 'Uma fila de avisos para cada endereço de parceiro, com seu próprio trabalhador. Um parceiro lento ou fora do ar acumula só a fila dele, e os outros recebem no tempo de sempre.',
          formas: ['filas por destino'],
        },
      ],
      options: [
        {
          id: 'uma-vez',
          label: 'Mandar uma vez, logo depois de gravar o cancelamento',
          consequence: 'Todo parceiro sai do ar de vez em quando, nem que seja por um deploy de 2 min. Cada aviso que cai nesses minutos some: ≈25 avisos perdidos por semana, e o app mostra horário livre que já foi reservado.',
          hud: { perdidos: 25, 'p99-cancelar': 150, atraso: 0.1 },
          scene: { update: [{ id: 'trab', meta: 'tenta uma vez' }] },
        },
        {
          id: 'dentro',
          label: 'Mandar dentro do pedido do clube e esperar o parceiro responder',
          consequence: 'O clube espera os parceiros responderem para ver "cancelado": p99 de 150 para 8.000 ms. E quando o parceiro que está fora não responde, o cancelamento do clube falha junto.',
          hud: { perdidos: 0, 'p99-cancelar': 8000, atraso: 0.1 },
          scene: { update: [{ id: 'app', meta: 'espera parceiros', state: 'sobrecarga' }] },
        },
        {
          id: 'dez',
          label: 'Repetir a cada 10 s, sem prazo, na mesma fila para todos os parceiros',
          consequence: 'O parceiro fora há 2 dias é chamado 17.280 vezes por aviso (2 × 86.400 ÷ 10). Essas tentativas ocupam a fila que todos dividem, e o aviso do parceiro que está bem espera atrás: atraso de 0,1 para 45 min.',
          hud: { perdidos: 0, 'p99-cancelar': 150, atraso: 45 },
          scene: { update: [{ id: 'fila', meta: '17.280 tentativas', state: 'sobrecarga' }] },
        },
        {
          id: 'fila',
          label: 'Uma fila por parceiro, repetindo com pausa crescente por até 3 dias',
          consequence: 'O cancelamento grava e responde em 150 ms; o trabalhador entrega depois. O parceiro fora do ar acumula só a fila dele e recebe tudo quando voltar, dentro dos 3 dias. Os outros recebem em segundos.',
          hud: { perdidos: 0, 'p99-cancelar': 150, atraso: 0.1 },
        },
      ],
      recommended: 'fila',
      explanation: [
        'O aviso nasce na mesma transação do cancelamento, na caixa de saída do módulo 7, e sai pelo trabalhador do módulo 4: o clube não espera ninguém. Cada parceiro tem a sua **fila por destino**, então o que está fora atrasa só a si mesmo.',
        'Quando a entrega falha, entra o **cronograma de reenvio**: a retentativa com pausa crescente do módulo 4, agora esticada para dias, 1 min, 5 min, 30 min, 2 h, depois a cada 12 h até 3 dias, cada pausa com um pouco de sorteio. Um 410 do parceiro quer dizer "não mande mais", e a Quadra Livre para.',
        'O resto é o que a Raiz esperava do provedor, agora prometido no contrato: cada aviso leva a assinatura do webhook e o mesmo id do evento em todas as tentativas, e o contrato diz que ele pode chegar duas vezes e fora de ordem, até dias depois. Por isso diz também por quanto tempo o parceiro guarda os ids já recebidos: os 3 dias de reenvio, mais o prazo em que ele pode pedir um reenvio à mão. É entrega pelo menos uma vez.',
      ],
      diff: [
        { op: '+', text: 'Uma fila de avisos por parceiro' },
        { op: '+', text: 'Reenvio: 1 min, 5 min, 30 min… até 3 dias; 410 para' },
        { op: '~', text: '≈3,5 milhões de perguntas por dia viram ≈6.000 avisos' },
      ],
      hud: { perdidos: 0, 'p99-cancelar': 150, atraso: 0.1 },
      scene: {
        update: [{ id: 'fila', label: 'Filas por parceiro' }, { id: 'trab', meta: 'um por fila' }],
        removeLinks: ['parceiros-app'],
        addLinks: [{ id: 'trab-parceiros', from: 'trab', to: 'parceiros', label: 'aviso' }],
        trace: [
          { link: 'clubes-app', kind: 'req', note: 'cancela 80' },
          { link: 'app-banco', kind: 'req', note: 'reserva + aviso' },
          { link: 'banco-fila', kind: 'fila', note: 'fila do parceiro' },
          { link: 'fila-trab', kind: 'fila' },
          { link: 'trab-parceiros', kind: 'req', note: 'reserva.cancelada' },
        ],
      },
      aprofundar: ['apis-e-contratos/19-webhooks-de-saida'],
      objetivo: 1,
    },
    {
      id: 'desativar',
      kind: 'solucao',
      short: 'Desativar',
      title: 'O parceiro que não volta',
      body: [
        'Depois de 3 dias só de falhas, insistir é gastar trabalhador com um endereço morto. O envio àquele destino é desativado, e o dono fica sabendo antes: no 2º dia de falha, um e-mail avisa que o envio vai parar. Os avisos ficam guardados para quando ele voltar. Antes disso, se o destino falha muitas vezes seguidas em minutos, o envio a ele pausa um pouco, sem gastar as tentativas.',
        'O parceiro precisa ver o que aconteceu sem abrir chamado. No painel dele, cada aviso aparece com cada tentativa: hora, status da resposta, próxima tentativa. Dali ele pede o reenvio de um aviso, ou de todos de um período, e pode listar pela API, página por página com cursor, tudo o que perdeu.',
      ],
      conceitos: [
        {
          id: 'desativar-destino',
          termo: 'Desativar destino que só falha',
          texto: 'Depois de dias de falha seguida, o envio àquele endereço é desligado, com o dono avisado por outro canal antes. Os avisos ficam guardados para reenvio quando ele voltar.',
        },
        {
          id: 'historico-de-entregas',
          termo: 'Histórico de entregas',
          texto: 'A lista, que o parceiro vê, de cada tentativa de cada aviso: hora, status da resposta e próxima tentativa. Dali ele pede reenvio e confere o que perdeu.',
          formas: ['históricos de entregas'],
        },
      ],
      diff: [
        { op: '+', text: '3 dias de falha: desativa e avisa o dono' },
        { op: '+', text: 'Painel com cada tentativa e reenvio manual' },
      ],
      hud: {},
      scene: {
        add: [{ id: 'painel', kind: 'arquivo', label: 'Histórico', col: 4, row: 1 }],
        update: [{ id: 'parceiros', meta: '1 desativado' }],
        addLinks: [{ id: 'parceiros-painel', from: 'parceiros', to: 'painel', label: 'confere' }],
        trace: [
          { link: 'trab-parceiros', kind: 'falha', note: 'dia 3: falhou' },
          { link: 'parceiros-painel', kind: 'req', note: 'reenviar' },
        ],
      },
      aprofundar: ['apis-e-contratos/19-webhooks-de-saida'],
      objetivo: 1,
    },
    {
      id: 'enxuto',
      kind: 'tradeoff',
      short: 'Enxuto',
      title: 'O que vai no aviso, e para onde',
      body: [
        'O aviso leva pouco: `{"tipo": "reserva.cancelada", "reserva": "rsv_8f3k2", "revisao": 7}`. Nada do nome do jogador nem do valor. O parceiro que quer o resto busca pela API, com a chave dele, e sempre lê o estado atual: se dois avisos chegarem fora de ordem, a busca resolve. Se o aviso for parar no lugar errado, ele não conta nada.',
        'O endereço de destino é escolhido pelo parceiro, e é aí que mora a armadilha: um parceiro mal-intencionado cadastra `http://10.0.0.5/admin`, um endereço da rede interna da Quadra Livre, e o trabalhador, que está lá dentro, chama o painel de administração por ele. O envio sai por uma saída que só aceita endereço público, conferido na hora de conectar, e não só no cadastro, porque o nome pode passar a apontar para outro lugar depois. Cada destino tem também o seu segredo de assinatura, trocado com duas chaves ativas, como a chave da lição 3.',
      ],
      conceitos: [
        {
          id: 'aviso-enxuto',
          termo: 'Aviso enxuto',
          texto: 'O aviso leva só o tipo, o número do que mudou e quantas vezes ele já mudou (um contador que sobe a cada mudança); o parceiro busca o resto pela API, com a própria chave. Não vaza dado se cair no lugar errado, e o parceiro sempre lê o estado atual.',
          formas: ['avisos enxutos'],
        },
        {
          id: 'destino-interno',
          termo: 'Endereço que aponta para dentro',
          texto: 'Um endereço cadastrado por quem é de fora que leva à rede interna de quem envia (o banco, o painel de administração). O envio sai por uma saída que só aceita endereço público, conferido na hora de conectar.',
          formas: ['endereços que apontam para dentro'],
        },
      ],
      diff: [
        { op: '~', text: 'Aviso: tipo, número da reserva e revisão' },
        { op: '+', text: 'Saída de avisos recusa endereço interno' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'trab', meta: 'recusa IP interno' }],
        trace: [
          { link: 'trab-parceiros', kind: 'req', note: 'rsv_8f3k2 · rev. 7' },
          { link: 'fila-trab', kind: 'falha', note: '10.0.0.5? recusado' },
        ],
      },
      aprofundar: ['apis-e-contratos/19-webhooks-de-saida'],
      pratica: {
        text: 'Serviços e bibliotecas que cuidam do envio de webhooks:',
        techs: ['Svix', 'Hookdeck', 'Standard Webhooks'],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um laboratório avisa o app do paciente quando o exame fica pronto. O que vai no aviso?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'inteiro',
          label: 'O resultado do exame inteiro, para o app mostrar na hora',
          consequence: 'Um endereço mal cadastrado, ou um log do app, passa a guardar o exame de alguém.',
          hud: {},
        },
        {
          id: 'enxuto',
          label: '"Exame pronto" e o número; o app busca o resultado logado',
          consequence: 'Isso: o aviso não carrega nada sensível, e o resultado só sai para quem se identifica.',
          hud: {},
        },
        {
          id: 'email',
          label: 'Um e-mail ao paciente com o resultado anexado, no lugar do aviso',
          consequence: 'O resultado vai parar numa caixa de e-mail que outras pessoas podem ler, e o app nem fica sabendo.',
          hud: {},
        },
      ],
      recommended: 'enxuto',
      explanation: ['Aviso enxuto: o aviso diz o que mudou, e quem pode ver busca o resto, autenticado.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Avisar em vez de responder perguntas',
      body: [
        'A Quadra Livre troca 3,5 milhões de perguntas por ≈6.000 avisos. Cada parceiro tem uma **fila por destino** e um **cronograma de reenvio** de até 3 dias; quem só falha é desativado com aviso (**desativar destino que só falha**), e o **histórico de entregas** mostra cada tentativa. O **aviso enxuto** não vaza nada, e o **endereço que aponta para dentro** é recusado na saída. Nenhum aviso se perde, e o clube cancela em 150 ms.',
        'A API agora tem chave, limite, versões e avisos, e cresceu para três serviços. Cada um confere tudo isso sozinho. É a próxima lição.',
      ],
      callout: { tone: 'ideia', text: 'Para cada aviso que você manda, pergunte: e se o destino estiver fora por dias, for lento, ou apontar para dentro de casa?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Diagrama da lição 8: três serviços, cada um chamado direto pelos parceiros.
const servicos = {
  add: [
    { id: 'parceiros', kind: 'externo' as const, label: 'Apps parceiros', col: 0, row: 1, meta: '30' },
    { id: 'reservas', kind: 'servico' as const, label: 'Reservas', col: 2, row: 0, meta: 'confere chave' },
    { id: 'pagamentos', kind: 'servico' as const, label: 'Pagamentos', col: 2, row: 1, meta: 'confere chave' },
    { id: 'clubes', kind: 'servico' as const, label: 'Serviço de clubes', col: 2, row: 2, meta: 'confere chave' },
  ],
  addLinks: [
    { id: 'parceiros-reservas', from: 'parceiros', to: 'reservas' },
    { id: 'parceiros-pagamentos', from: 'parceiros', to: 'pagamentos' },
    { id: 'parceiros-clubes', from: 'parceiros', to: 'clubes' },
  ],
};
const porta = { id: 'porta', kind: 'balanceador' as const, label: 'Porta', col: 1, row: 1, meta: 'chave e limite' };
const portaLinks = [
  { id: 'parceiros-porta', from: 'parceiros', to: 'porta', label: 'API' },
  { id: 'porta-reservas', from: 'porta', to: 'reservas', label: '/reservas' },
  { id: 'porta-pagamentos', from: 'porta', to: 'pagamentos', label: '/pagamentos' },
  { id: 'porta-clubes', from: 'porta', to: 'clubes', label: '/clubes' },
];
const semDiretos = ['parceiros-reservas', 'parceiros-pagamentos', 'parceiros-clubes'];

export const portaDeEntrada = {
  id: 'porta-de-entrada',
  locale: 'pt-br',
  title: 'Porta de entrada',
  summary: 'Uma porta na frente: chave, limite e roteamento num lugar.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Conferir chave, escopo e limite num lugar só, para toda rota',
    'Deixar a regra do negócio nos serviços, e só o que é comum na frente',
    'Não deixar a peça da frente derrubar tudo',
  ],
  premises: [
    { id: 'P1', text: 'A Quadra Livre separou o App em três serviços: reservas, pagamentos e clubes, cada um com 3 instâncias.' },
    { id: 'P2', text: 'Os parceiros chamam os três direto. Cada serviço confere chave, escopo e limite com código copiado dos outros.' },
    { id: 'P3', text: 'A API tem 40 rotas, e o time põe ≈6 mudanças no ar por semana.' },
  ],
  metrics: [metricasApi.semConferencia, metricasApi.acessoIndevido, metricasApi.acrescimo, metricasApi.entregas],
  steps: [
    {
      id: 'esqueceu',
      kind: 'problema',
      short: 'Esqueceu',
      title: 'A rota que esqueceu a chave',
      body: [
        'Com a API crescendo, o App virou três serviços: reservas, pagamentos e clubes. Cada um confere a chave, o escopo e o limite com o mesmo código, copiado de um para o outro, e cada cópia já está um pouco diferente.',
        'Na semana passada entrou a rota `/pagamentos/devolucoes`, e quem a escreveu esqueceu as conferências. Qualquer um que conheça o endereço pede devolução de qualquer reserva, sem chave e sem limite. Ninguém percebeu, porque cada serviço é responsável por lembrar sozinho.',
      ],
      diff: [
        { op: '+', text: 'Três serviços, cada um conferindo chave e limite' },
        { op: '+', text: '/pagamentos/devolucoes sem conferência' },
      ],
      hud: { 'sem-conferencia': 1, 'acesso-indevido': 2, acrescimo: 0, entregas: 6 },
      hudTargets: { 'sem-conferencia': 0, 'acesso-indevido': 0 },
      scene: {
        add: servicos.add,
        addLinks: servicos.addLinks,
        trace: [
          { link: 'parceiros-pagamentos', kind: 'falha', note: 'sem chave: passa' },
          { link: 'parceiros-reservas', kind: 'req', note: 'chave ok' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/24-gateway-de-api'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Webhook enviado?',
      prompt: 'O endereço de um parceiro devolve erro em todo aviso há 4 dias. O que fazer com o envio a ele?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'insistir',
          label: 'Continuar tentando a cada 12 h até ele voltar, sem prazo',
          consequence: 'O trabalhador gasta tentativas com um endereço morto, e o dono nem sabe que está perdendo avisos.',
          hud: {},
        },
        {
          id: 'desativar',
          label: 'Desativar o envio, avisar o dono e guardar os avisos',
          consequence: 'Isso: passou do cronograma de 3 dias. O dono foi avisado no 2º dia e pede o reenvio quando voltar.',
          hud: {},
        },
        {
          id: 'apagar',
          label: 'Apagar o cadastro do parceiro e os avisos dele',
          consequence: 'Quando o parceiro volta, não há o que reenviar, e ele precisa se cadastrar de novo.',
          hud: {},
        },
      ],
      recommended: 'desativar',
      explanation: ['Desativar com aviso ao dono, sem perder nada. Agora, uma regra que vale para toda chamada, e não só para os avisos.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'conferir',
      kind: 'decisao',
      short: 'Conferir',
      title: 'Onde conferir a chave',
      prompt: 'Os três serviços conferem chave e limite com código copiado, e uma rota nova de pagamentos esqueceu essas conferências. Onde conferir?',
      body: ['O painel mostra as rotas sem conferência de chave e limite, se há acesso indevido possível, o tempo a mais em cada pedido e as mudanças no ar por semana.'],
      conceitos: [
        {
          id: 'gateway-de-api',
          termo: 'Porta de entrada (gateway de API)',
          texto: 'Um ponto na frente de todos os serviços, o único que os parceiros chamam. Confere chave, escopo e limite, registra a chamada e manda cada pedido ao serviço certo.',
          formas: ['gateway de API', 'gateways de API', 'porta de entrada'],
        },
        {
          id: 'so-pela-porta',
          termo: 'Serviços só alcançáveis pela porta',
          texto: 'Os serviços ficam numa rede interna fechada e só aceitam pedidos que vêm da porta, que se identifica para eles. Quem descobre o endereço interno não chega.',
        },
      ],
      options: [
        {
          id: 'biblioteca',
          label: 'Cada serviço continua conferindo, agora com uma biblioteca comum',
          consequence: 'O código deixa de ser copiado, mas a rota esquecida continua esquecida: alguém ainda precisa chamar a biblioteca. E cada serviço roda uma versão dela, atualizada quando dá.',
          hud: { 'sem-conferencia': 1, 'acesso-indevido': 2, acrescimo: 0, entregas: 6 },
          scene: { update: [{ id: 'pagamentos', meta: 'biblioteca 1.2' }, { id: 'reservas', meta: 'biblioteca 1.4' }, { id: 'clubes', meta: 'biblioteca 1.3' }] },
        },
        {
          id: 'preco',
          label: 'Uma porta na frente que também calcula o preço e o desconto',
          consequence: 'A conferência fica certa, mas regra de negócio foi parar na porta. Toda mudança de preço espera o deploy da porta, que é a peça mais arriscada de mexer: as mudanças no ar caem de 6 para 2 por semana.',
          hud: { 'sem-conferencia': 0, 'acesso-indevido': 0, acrescimo: 5, entregas: 2 },
          scene: {
            add: [{ ...porta, meta: 'chave + preço' }, { id: 'fila-mudancas', kind: 'nota', label: 'Fila de mudanças na porta', col: 3, row: 0 }],
            addLinks: portaLinks,
            removeLinks: semDiretos,
          },
        },
        {
          id: 'diretos',
          label: 'A porta na frente, mas os serviços seguem aceitando pedidos diretos',
          consequence: 'Os parceiros passam pela porta, e as 40 rotas são conferidas. Mas quem descobre o endereço de um serviço o chama direto e pula chave e limite.',
          hud: { 'sem-conferencia': 0, 'acesso-indevido': 2, acrescimo: 5, entregas: 6 },
          scene: {
            add: [porta, { id: 'intruso', kind: 'externo', label: 'Intruso', col: 3, row: 1 }],
            addLinks: [...portaLinks, { id: 'intruso-pagamentos', from: 'intruso', to: 'pagamentos', label: 'direto' }],
            removeLinks: semDiretos,
          },
        },
        {
          id: 'porta',
          label: 'Uma porta na frente confere tudo, e só ela chega aos serviços',
          consequence: 'As 40 rotas passam pela mesma conferência, inclusive as que ainda nem existem. Os serviços só aceitam pedidos da porta, e cada pedido leva ≈5 ms a mais.',
          hud: { 'sem-conferencia': 0, 'acesso-indevido': 0, acrescimo: 5, entregas: 6 },
        },
      ],
      recommended: 'porta',
      explanation: [
        'A **porta de entrada (gateway de API)** fica na frente dos três serviços, e é o único endereço que os parceiros conhecem. Ela confere chave, escopo e limite antes de qualquer rota, então a rota nova nasce conferida.',
        'E os serviços ficam numa rede interna fechada, **serviços só alcançáveis pela porta**: aceitam só pedidos que chegam dela, com a identificação dela. A rota esquecida e o endereço descoberto deixam de ser uma porta lateral.',
        'Os ≈5 ms vêm de conferir sem ir ao banco: a porta guarda na memória os resumos das chaves ativas, relidos a cada 30 s (revogar continua levando menos de 1 min), confere o token de acesso pela assinatura e consulta o contador compartilhado do limite.',
      ],
      diff: [
        { op: '+', text: 'Porta na frente: chave, escopo, limite' },
        { op: '+', text: 'Serviços na rede interna, só pela porta' },
        { op: '~', text: 'Rotas sem conferência: 1 → 0' },
      ],
      hud: { 'sem-conferencia': 0, 'acesso-indevido': 0, acrescimo: 5, entregas: 6 },
      scene: {
        add: [porta],
        update: [
          { id: 'reservas', meta: 'só a porta', zona: 'Rede interna' },
          { id: 'pagamentos', meta: 'só a porta', zona: 'Rede interna' },
          { id: 'clubes', meta: 'só a porta', zona: 'Rede interna' },
        ],
        removeLinks: semDiretos,
        addLinks: portaLinks,
        trace: [
          { link: 'parceiros-porta', kind: 'req', note: '/devolucoes' },
          { link: 'parceiros-porta', kind: 'falha', reverse: true, note: '401 sem chave' },
          { link: 'parceiros-porta', kind: 'req', note: 'com chave' },
          { link: 'porta-pagamentos', kind: 'req' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/24-gateway-de-api'],
      objetivo: 0,
    },
    {
      id: 'transversal',
      kind: 'solucao',
      short: 'Na porta',
      title: 'O que fica na porta, e o que não fica',
      body: [
        'Na porta fica o que vale para toda rota e não depende do negócio: conferir chave e escopo, aplicar o limite, registrar a chamada com o id de correlação do módulo 5 e devolver os erros no formato único. Preço, desconto e regra de reserva ficam nos serviços, onde cada time muda no seu ritmo.',
        'E a porta sabe para onde mandar cada pedido pelo começo do endereço: `/reservas/...` vai ao serviço de reservas, `/pagamentos/...` ao de pagamentos. O parceiro não sabe, nem precisa saber, que são três serviços: se amanhã forem quatro, o endereço dele não muda.',
      ],
      conceitos: [
        {
          id: 'funcao-transversal',
          termo: 'Função transversal',
          texto: 'O que vale para todas as rotas e não depende do negócio: conferir chave e escopo, limite, registro, id de correlação. Fica na porta; regra de negócio, nunca.',
          formas: ['funções transversais'],
        },
        {
          id: 'roteamento-por-caminho',
          termo: 'Roteamento por caminho',
          texto: 'A porta olha o começo do endereço para saber a quem entregar o pedido: `/reservas/...` ao serviço de reservas, `/pagamentos/...` ao de pagamentos.',
        },
      ],
      diff: [
        { op: '+', text: 'Na porta: chave, limite, registro, id de correlação' },
        { op: '+', text: '/reservas → reservas; /pagamentos → pagamentos' },
      ],
      hud: {},
      scene: {
        trace: [
          { link: 'parceiros-porta', kind: 'req', note: '/reservas/…' },
          { link: 'porta-reservas', kind: 'req', note: 'pelo caminho' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/24-gateway-de-api'],
      objetivo: 1,
    },
    {
      id: 'dono',
      kind: 'tradeoff',
      short: 'Dono',
      title: 'A porta não sabe de quem é a reserva',
      body: [
        'A porta confere se a chave do Racha pode cancelar reservas. Ela não sabe se a rsv_8f3k2 é de um jogador que aprovou o Racha, porque não conhece reservas. Se a conferência parasse na porta, o Racha cancelaria a reserva de qualquer um, o acesso a objeto alheio do módulo 2.',
        'Então são duas conferências, cada uma onde está o dado: a porta confere o escopo; o serviço de reservas confere o dono, a checagem no servidor do módulo 2. Os serviços não confiam cegamente em quem os chama, mesmo sendo a porta. Reserva de outro recebe **404**, igual a reserva que não existe: um 403 aqui contaria que ela existe.',
      ],
      conceitos: [
        {
          id: 'escopo-na-porta-dono-no-servico',
          termo: 'Escopo na porta, dono no serviço',
          texto: 'A porta confere se a chave pode fazer aquele tipo de coisa; o serviço confere se aquele registro é de quem pediu. Só o serviço conhece o dado, então só ele faz a segunda conferência.',
        },
      ],
      diff: [{ op: '+', text: 'Reservas confere o dono de cada reserva' }],
      hud: {},
      scene: {
        update: [{ id: 'reservas', meta: 'confere o dono' }],
        trace: [
          { link: 'parceiros-porta', kind: 'req', note: 'cancelar rsv_9a' },
          { link: 'porta-reservas', kind: 'req', note: 'escopo ok' },
          { link: 'porta-reservas', kind: 'falha', reverse: true, note: '404 não achei' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/24-gateway-de-api', 'identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina'],
      objetivo: 1,
    },
    {
      id: 'duas',
      kind: 'tradeoff',
      short: 'Duas',
      title: 'Se a porta cai, cai tudo',
      body: [
        'Tudo passa pela porta, então ela não pode ser uma só. Ela roda em pelo menos 2 instâncias, em lugares diferentes, pela conta do N+1 do módulo 4: perde uma e a outra aguenta a carga inteira. E ela é mantida simples, sem regra de negócio, porque cada mudança nela mexe com todas as rotas.',
      ],
      conceitos: [
        {
          id: 'ponto-unico-de-falha',
          termo: 'Ponto único de falha',
          texto: 'Uma peça que, se cair, derruba tudo. A porta é uma delas: por isso roda em pelo menos 2 instâncias, em lugares diferentes, e muda pouco.',
          formas: ['pontos únicos de falha'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Cada função na porta custa milissegundos em todo pedido e risco em toda mudança. Ponha lá só o que é de todas as rotas.' },
      diff: [{ op: '~', text: 'Porta em 2 instâncias, em lugares diferentes' }],
      hud: {},
      scene: {
        update: [{ id: 'porta', meta: '2 instâncias' }],
        trace: [
          { link: 'parceiros-porta', kind: 'req', note: 'se uma cai, segue' },
          { link: 'porta-clubes', kind: 'req' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/24-gateway-de-api'],
      pratica: {
        text: 'Portas de entrada usadas na prática:',
        techs: ['Kong', 'NGINX', 'Envoy', 'AWS API Gateway'],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'A prefeitura junta quatro sistemas (IPTU, saúde, escolas, protocolo) num app único para o cidadão. Onde conferir quem é o cidadão e o que ele pode ver?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'cada',
          label: 'Cada um dos quatro sistemas confere o login do seu jeito',
          consequence: 'Quatro jeitos de errar, e o sistema mais antigo, que confere menos, vira a porta lateral.',
          hud: {},
        },
        {
          id: 'porta',
          label: 'Uma porta confere o login; cada sistema confere se o dado é dele',
          consequence: 'Isso: o login é conferido num lugar só, e o sistema de saúde ainda confere se aquele prontuário é do cidadão.',
          hud: {},
        },
        {
          id: 'so-porta',
          label: 'Uma porta confere o login e o que cada cidadão pode ver nos quatro',
          consequence: 'A porta teria de conhecer prontuários, carnês e matrículas, e toda mudança nos quatro passaria por ela.',
          hud: {},
        },
      ],
      recommended: 'porta',
      explanation: ['Função transversal na porta, dono no serviço: cada conferência onde está o dado.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Uma porta, e só uma entrada',
      body: [
        'A **porta de entrada (gateway de API)** confere toda rota, e os **serviços só alcançáveis pela porta** fecham a entrada lateral. Ela faz só **funções transversais** e **roteamento por caminho**; o negócio fica nos serviços, com **escopo na porta, dono no serviço**. Como é um **ponto único de falha**, roda em 2 instâncias. Nenhuma rota fica sem conferência, por ≈5 ms a mais.',
        'A API abre aos 30 parceiros daqui a um mês. Falta perguntar o que ainda pode dar errado.',
      ],
      callout: { tone: 'ideia', text: 'Para cada regra que você quer na porta, pergunte: vale para toda rota e não depende do negócio?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

// Diagrama da lição 9: o sistema inteiro, com as fronteiras de confiança.
const sistema = {
  add: [
    { id: 'parceiros', kind: 'externo' as const, label: 'Apps parceiros', col: 0, row: 1, meta: '30' },
    { id: 'porta', kind: 'balanceador' as const, label: 'Porta', col: 1, row: 1, meta: '2 instâncias' },
    { id: 'reservas', kind: 'servico' as const, label: 'Reservas', col: 2, row: 1, zona: 'Rede interna' },
    { id: 'pagamentos', kind: 'servico' as const, label: 'Pagamentos', col: 2, row: 2, zona: 'Rede interna' },
    { id: 'banco', kind: 'banco' as const, label: 'Banco', col: 3, row: 1, zona: 'Rede interna' },
    { id: 'avisos', kind: 'servico' as const, label: 'Envio de avisos', col: 2, row: 0, zona: 'Rede interna' },
    { id: 'destinos', kind: 'externo' as const, label: 'Destinos dos avisos', col: 3, row: 0 },
  ],
  addLinks: [
    { id: 'parceiros-porta', from: 'parceiros', to: 'porta', label: 'API' },
    { id: 'porta-reservas', from: 'porta', to: 'reservas' },
    { id: 'porta-pagamentos', from: 'porta', to: 'pagamentos' },
    { id: 'reservas-banco', from: 'reservas', to: 'banco' },
    { id: 'pagamentos-banco', from: 'pagamentos', to: 'banco' },
    { id: 'reservas-avisos', from: 'reservas', to: 'avisos' },
    { id: 'avisos-destinos', from: 'avisos', to: 'destinos', label: 'internet' },
  ],
};

export const pensarComoAtacante = {
  id: 'pensar-como-atacante',
  locale: 'pt-br',
  title: 'Pensar como atacante',
  summary: 'Listar ameaças antes de abrir a porta.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Achar o que pode dar errado antes de abrir, pelo desenho do sistema',
    'Ver o abuso que usa o sistema do jeito certo contra o negócio',
    'Dar a cada ameaça uma decisão, um dono e uma data',
  ],
  premises: [
    { id: 'P1', text: 'A API abre para os 30 parceiros daqui a um mês.' },
    { id: 'P2', text: 'O sistema: a porta na frente, os serviços na rede interna, o banco e o envio de avisos para endereços dos parceiros.' },
    { id: 'P3', text: 'O dono pergunta ao time: "está seguro?".' },
  ],
  metrics: [metricasApi.tratadas, metricasApi.abuso, metricasApi.diasCorrigir],
  steps: [
    {
      id: 'seguro',
      kind: 'problema',
      short: 'Seguro?',
      title: '"Está seguro?"',
      body: [
        'Um mês antes de abrir, o dono pergunta se está seguro. Ninguém sabe responder, porque a pergunta é grande demais: seguro contra quem, fazendo o quê? O time tem um mês e quatro pessoas.',
      ],
      diff: [{ op: '+', text: 'Abertura em 1 mês; "está seguro?" sem resposta' }],
      hud: { tratadas: 0, abuso: null, 'dias-corrigir': null },
      hudTargets: { abuso: 0 },
      scene: {
        add: sistema.add,
        addLinks: sistema.addLinks,
        trace: [
          { link: 'parceiros-porta', kind: 'req' },
          { link: 'porta-reservas', kind: 'req' },
          { link: 'reservas-avisos', kind: 'fila' },
          { link: 'avisos-destinos', kind: 'req' },
        ],
      },
      aprofundar: ['seguranca-por-design/02-modelagem-de-ameacas'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Porta de entrada?',
      prompt: 'Um serviço atrás da porta aceita pedidos de qualquer máquina da rede interna, sem conferir de onde vêm. Tem problema?',
      body: ['Uma pergunta de uma lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'nao',
          label: 'Não: a rede interna é nossa, e só tem máquinas confiáveis lá',
          consequence: 'Basta uma máquina interna invadida, ou um aviso que aponta para dentro, para pular chave e limite.',
          hud: {},
        },
        {
          id: 'sim',
          label: 'Tem: quem chega à rede interna pula a chave e o limite',
          consequence: 'Isso: o serviço aceita só a porta, que se identifica, e ainda confere o dono do dado.',
          hud: {},
        },
        {
          id: 'porta',
          label: 'Só se a porta cair, porque aí os pedidos vão direto',
          consequence: 'Com a porta fora, os pedidos param; não vão direto. O risco é o caminho lateral, com a porta funcionando.',
          hud: {},
        },
      ],
      recommended: 'sim',
      explanation: ['Cada lição fechou um caminho. Agora, como achar os que ninguém pensou ainda.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'antes',
      kind: 'decisao',
      short: 'Antes',
      title: 'O que fazer antes de abrir',
      prompt: 'A API abre para os 30 parceiros em um mês. O que fazer antes?',
      body: ['O painel mostra quantas ameaças têm decisão e dono, se há abuso do negócio possível e quantos dias leva para corrigir uma falha achada.'],
      conceitos: [
        {
          id: 'modelagem-de-ameacas',
          termo: 'Modelagem de ameaças',
          texto: 'Quatro perguntas, por escrito, sobre o desenho do sistema: o que estamos construindo, o que pode dar errado, o que vamos fazer e se fizemos direito. As fronteiras de confiança marcadas no desenho dizem onde perguntar.',
          formas: ['modelo de ameaças'],
        },
        {
          id: 'caso-de-abuso',
          termo: 'Caso de abuso',
          texto: 'O uso válido de uma função legítima contra o negócio: reservar todos os sábados e cancelar de graça na sexta, consultar milhares de horários para revender. Não há defeito técnico a achar, por isso só aparece quando alguém pergunta.',
          formas: ['casos de abuso'],
        },
      ],
      options: [
        {
          id: 'invasao',
          label: 'Lançar e contratar um teste de invasão daqui a três meses',
          consequence: 'O teste acha problemas, mas o que ele achar exige mudar o contrato com parceiros já integrados: corrigir leva ≈30 dias, negociando com cada parceiro já integrado. E até lá, o abuso do negócio fica aberto, porque o teste procura defeito técnico.',
          hud: { tratadas: 0, abuso: 2, 'dias-corrigir': 30 },
        },
        {
          id: 'lista',
          label: 'Conferir a lista dos dez riscos mais comuns da web e marcar o que já existe',
          consequence: 'Os riscos técnicos aparecem, e 10 ganham decisão. Mas a lista não fala do parceiro que reserva todos os sábados e cancela de graça na sexta: ele continua possível.',
          hud: { tratadas: 10, abuso: 2, 'dias-corrigir': 4 },
        },
        {
          id: 'reuniao',
          label: 'Uma reunião para listar tudo o que pode dar errado',
          consequence: 'Sai uma lista de 80 itens, do meteoro ao estagiário, sem ligação com o desenho e sem dono. Um mês depois, nenhum tem decisão.',
          hud: { tratadas: 0, abuso: 1, 'dias-corrigir': 30 },
        },
        {
          id: 'desenhar',
          label: 'Desenhar o sistema e, em cada fronteira, perguntar o que pode dar errado',
          consequence: 'Em duas tardes saem 23 ameaças, cada uma com decisão e dono, inclusive a reserva em massa dos sábados. O que se acha agora muda antes de abrir, em ≈4 dias.',
          hud: { tratadas: 23, abuso: 0, 'dias-corrigir': 4 },
        },
      ],
      recommended: 'desenhar',
      explanation: [
        'É **modelagem de ameaças**: o time desenha o sistema, marca as fronteiras de confiança do módulo 3 (parceiro → porta, porta → serviços, serviços → banco, envio de avisos → internet) e, em cada uma, pergunta o que pode dar errado. A lista sai do desenho, por isso é finita e tem dono.',
        'E a pergunta inclui o **caso de abuso**. Cancelar é grátis até a hora do jogo, e um parceiro pode reservar quantas quadras quiser pela API: nada disso é defeito, é a regra do negócio. Com ela, um parceiro reserva as melhores quadras de todos os sábados para os clientes dele e cancela de graça, na sexta, o que não vendeu. Toda conferência técnica deixa passar, porque cada chamada é válida.',
      ],
      diff: [
        { op: '+', text: 'Desenho com 4 fronteiras de confiança' },
        { op: '+', text: '23 ameaças, cada uma com decisão e dono' },
      ],
      hud: { tratadas: 23, abuso: 0, 'dias-corrigir': 4 },
      scene: {
        update: [{ id: 'porta', meta: 'fronteira 1' }, { id: 'avisos', meta: 'fronteira 4' }],
        trace: [
          { link: 'parceiros-porta', kind: 'falha', note: 'fingir ser outro?' },
          { link: 'porta-pagamentos', kind: 'falha', note: 'pular a porta?' },
          { link: 'avisos-destinos', kind: 'falha', note: 'aponta para dentro' },
        ],
      },
      aprofundar: ['seguranca-por-design/02-modelagem-de-ameacas'],
      objetivo: 1,
    },
    {
      id: 'seis',
      kind: 'solucao',
      short: 'Seis',
      title: 'Um roteiro para "o que pode dar errado"',
      body: [
        'Em cada fronteira, o time percorre seis perguntas: alguém pode fingir ser outro? Alterar um dado no caminho? Negar que fez? Ver o que não devia? Derrubar o sistema? Ganhar mais poder do que tem?',
        'Boa parte das 23 já tinha resposta nas lições anteriores: fingir ser outro, pela chave guardada só como resumo e pelo endereço de volta exato; alterar no caminho, pelo HTTPS e pela assinatura de cada aviso; negar que fez, pelo log de cada chamada com a chave; ver o que não devia, pelo identificador opaco e pelo aviso enxuto; derrubar, pelo limite por chave; mais poder, pelo escopo, pela porta como única entrada e pelo cursor que não dá permissão. As que sobraram ganharam decisão agora.',
      ],
      conceitos: [
        {
          id: 'seis-categorias-de-ameaca',
          termo: 'Seis categorias de ameaça',
          texto: 'Um roteiro para perguntar o que pode dar errado em cada fronteira: fingir ser outro, alterar dado no caminho, negar que fez, vazar, derrubar e ganhar mais poder do que tem.',
        },
      ],
      diff: [{ op: '+', text: 'Seis perguntas em cada uma das 4 fronteiras' }],
      hud: {},
      scene: {
        trace: [
          { link: 'parceiros-porta', kind: 'hit', note: 'chave: ok' },
          { link: 'porta-reservas', kind: 'hit', note: 'dono: ok' },
          { link: 'avisos-destinos', kind: 'hit', note: 'assinado: ok' },
        ],
      },
      aprofundar: ['seguranca-por-design/02-modelagem-de-ameacas'],
      pratica: {
        text: 'O nome das seis categorias e ferramentas para desenhar o modelo:',
        techs: ['STRIDE', 'OWASP Threat Dragon', 'Microsoft Threat Modeling Tool'],
      },
      objetivo: 0,
    },
    {
      id: 'tratar',
      kind: 'tradeoff',
      short: 'Tratar',
      title: 'Cada ameaça, uma decisão',
      body: [
        'Achar não basta; cada ameaça recebe uma de quatro respostas. Eliminar: tirar a função que a permite. Reduzir: pôr uma defesa. Transferir: passar a quem controla melhor, como o cartão que fica com o provedor de pagamento. Aceitar: decidir conviver.',
        'O abuso dos sábados é reduzido com regra de negócio, não com código de segurança: cancelamento grátis só até 48 h antes do jogo, e no máximo 50 reservas futuras por parceiro. Uma ameaça foi aceita: um parceiro pode descobrir, pelo horário das reservas, quais clubes vendem mais. O dono é o gerente de parcerias, e ela volta à mesa em seis meses.',
      ],
      conceitos: [
        {
          id: 'tratar-a-ameaca',
          termo: 'Eliminar, reduzir, transferir ou aceitar',
          texto: 'As quatro respostas a uma ameaça: tirar a função, pôr uma defesa, passar a quem controla melhor ou conviver com ela por decisão.',
        },
        {
          id: 'risco-aceito',
          termo: 'Risco aceito com dono e data',
          texto: 'Aceitar é uma decisão escrita: quem aceitou, por quê e quando olhar de novo. Sem dono e data, aceito vira esquecido.',
          formas: ['riscos aceitos'],
        },
      ],
      callout: { tone: 'cuidado', text: 'O teste de invasão não substitui o modelo: ele confere, depois, se as defesas decididas funcionam.' },
      diff: [
        { op: '+', text: 'Cancelamento grátis até 48 h antes; 50 reservas futuras por parceiro' },
        { op: '+', text: '1 risco aceito, com dono e data de revisão' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'reservas', meta: 'até 48 h, máx. 50' }],
        trace: [
          { link: 'porta-reservas', kind: 'req', note: 'reserva nº 51' },
          { link: 'porta-reservas', kind: 'falha', reverse: true, note: '409 · 50 futuras' },
        ],
      },
      aprofundar: ['seguranca-por-design/02-modelagem-de-ameacas', 'apis-e-contratos/25-antipadroes-e-criterios-de-escolha-em-apis'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'A biblioteca municipal abre a reserva de livros por app. Qual é o caso de abuso a tratar antes de abrir?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'senha',
          label: 'Alguém descobrir a senha do bibliotecário pelo app',
          consequence: 'É uma ameaça real, de fingir ser outro, mas não é abuso: usa um defeito, não a regra.',
          hud: {},
        },
        {
          id: 'vestibular',
          label: 'Reservar todos os livros do vestibular e não buscar nenhum',
          consequence: 'Isso: cada reserva é válida, e o abuso é da regra. Teto de reservas por leitor e prazo para retirar.',
          hud: {},
        },
        {
          id: 'derrubar',
          label: 'Um robô fazer tantas buscas por segundo que o app sai do ar',
          consequence: 'É ameaça de derrubar, tratada com limite. O abuso é usar a reserva do jeito certo contra os outros leitores.',
          hud: {},
        },
      ],
      recommended: 'vestibular',
      explanation: ['Caso de abuso: uso válido contra o negócio, tratado com regra de negócio.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Perguntar antes de abrir',
      body: [
        'A **modelagem de ameaças** parte do desenho e das fronteiras, percorre as **seis categorias de ameaça** e inclui o **caso de abuso**. Cada ameaça é tratada (**eliminar, reduzir, transferir ou aceitar**), e o **risco aceito com dono e data** não some. As 23 ameaças têm decisão, e o abuso dos sábados virou regra.',
        'O módulo termina aqui. O caso a seguir junta tudo numa API de fretes, aberta para lojas virtuais e para as plataformas onde elas vendem.',
      ],
      callout: { tone: 'ideia', text: 'Antes de abrir qualquer função para fora, pergunte: e se alguém usar isto exatamente como foi feito, só que contra nós?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const licoesApi = [
  desenhoDeApi,
  paginacaoPorCursor,
  chaveDeApi,
  acessoDelegado,
  limiteDeUsoECotas,
  versionarSemQuebrar,
  webhookEnviado,
  portaDeEntrada,
  pensarComoAtacante,
];
