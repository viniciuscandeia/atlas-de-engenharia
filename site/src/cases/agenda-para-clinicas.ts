import type { Case } from './types';

// Caso que fecha o módulo 20. Roteiro em docs/planejamento/modulos/20-muitos-clientes.md; fontes:
// entrevistas/system-design/22-autenticacao-e-sso.md (parte de SSO), 11-job-scheduler-distribuido.md (fuso e cliente
// em cada tarefa) e os casos reais 52 (isolamento e cliente barulhento) e 37 (mudar uma loja de banco sem parar).
// Contas (base comum com o caso do M21):
// - Profissionais: 1.500 × 4 + 600 dentistas da rede = 6.600. Consultas: 6.600 × 12 = 79.200 por dia útil.
// - Escritas: 1,5 por consulta = 118.800 por dia; 30% entre 8h e 9h: 35.640 ÷ 3.600 ≈ 10 por segundo; leituras ≈ 200/s.
// - Pacientes: 1.500 × 800 + 400.000 = 1,6 milhão (a rede tem 25%). Prontuário: 79.200 × 2 KB × 264 ≈ 42 GB por ano.
// - Trilhas: ≈6 registros por consulta × 500 B = 3 KB; 79.200 × 3 KB ≈ 238 MB por dia; × 264 ≈ 63 GB por ano.
// - Rede: 1.200 funcionários, 4% saem por mês = 48; um terço dos avisos atrasa: ≈16 com acesso.
// - Banco (ilustrativo): comum R$ 2.000; banco do tamanho da rede R$ 1.200; menor banco R$ 150.
//   Um banco por clínica: 1.500 × 150 + 1.200 = R$ 226.200. Estados: 0 = ok, 1 = em risco, 2 = violado.

export const agendaParaClinicas = {
  id: 'agenda-online-para-clinicas',
  locale: 'pt-br',
  title: 'Agenda online para clínicas',
  summary: 'Várias clínicas, horários recorrentes e auditoria.',
  minutes: 30,
  formato: 'caso',
  modulo: '20-muitos-clientes',
  objetivos: [
    'Pôr 1.501 clínicas num sistema só, sem que uma veja os pacientes da outra nem trave as outras',
    'Marcar consultas que se repetem na hora certa, dos dois lados de um fuso',
    'Responder quem abriu e quem mudou, e tirar o acesso de quem saiu da rede',
    'Atender cada clínica do seu jeito e dar à rede um banco só dela',
  ],
  premises: [
    { id: 'P1', text: 'Agenda online para clínicas: 1.500 consultórios e clínicas pequenas (≈4 profissionais e 800 pacientes cada) e uma rede odontológica com 60 unidades, 600 dentistas e 400.000 pacientes. São 1.501 clientes.' },
    { id: 'P2', text: '6.600 profissionais × 12 consultas = 79.200 consultas por dia útil. Agendar e remarcar ≈1,5 escrita por consulta: 118.800 por dia; 30% entre 8h e 9h: 35.640 ÷ 3.600 ≈ 10 escritas por segundo; ≈200 leituras de agenda por segundo.' },
    { id: 'P3', text: 'Pacientes: 1.500 × 800 + 400.000 = 1,6 milhão. Prontuário: 79.200 × 2 KB × 264 dias úteis ≈ 42 GB por ano.' },
    { id: 'P4', text: 'A rede tem 1.200 funcionários; 4% saem por mês, 48. Preço de banco (ilustrativo): comum R$ 2.000 por mês; um do tamanho da rede, R$ 1.200; o menor, R$ 150.' },
  ],
  metrics: [
    { id: 'vazamento', curto: 'Vazamento', label: 'Dado de uma clínica visível a outra', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
    { id: 'p99-agenda', curto: 'Agenda', label: 'p99 de abrir a agenda às 8h de segunda', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
    { id: 'dias-importacao', curto: 'Importação', label: 'Dias para a rede trazer os pacientes', unit: 'dias', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'passos' },
    { id: 'hora-errada', curto: 'Hora errada', label: 'Consultas na hora errada por semana quando o relógio muda', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
    { id: 'prova', curto: 'Prova', label: 'Dá para responder quem abriu e quem mudou', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'livro' },
    { id: 'contas-orfas', curto: 'Ex-funcionários', label: 'Ex-funcionários da rede com acesso que ainda funciona', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
    { id: 'desvios-no-codigo', curto: 'Desvios', label: 'Desvios "se for a clínica X" no código', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'pecas' },
    { id: 'horas-restaurar', curto: 'Restaurar', label: 'Horas para restaurar só os dados da rede', unit: 'h', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'voltar' },
    { id: 'horas-perdidas', curto: 'Perda', label: 'Dados da rede perdidos na volta', unit: 'h', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'livro' },
    { id: 'custo-banco', curto: 'Banco', label: 'Custo de banco por mês', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  ],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Clínicas que não se enxergam',
      body: [
        'O pedido: "Vendemos agenda online para **1.500** consultórios e clínicas pequenas e, desde o mês passado, para uma rede odontológica com **60 unidades**. Cada clínica só vê os próprios pacientes, a fisioterapia se repete toda semana, e a rede quer saber quem abriu cada prontuário e entrar com a conta da empresa."',
        'As contas: 79.200 consultas por dia útil, ≈10 escritas e ≈200 leituras por segundo no pico, 1,6 milhão de pacientes. A carga é pequena; o difícil é separar, acertar a hora e provar quem fez o quê. Na segunda em que a rede importa pacientes, abrir a agenda leva **3.000 ms**.',
      ],
      callout: { tone: 'ideia', text: 'Cada lição do módulo vira um passo deste caso, agora com clínicas no lugar das academias.' },
      diff: [{ op: '+', text: 'Agenda feita para um consultório, hoje com 1.501 clientes' }],
      hud: {
        vazamento: 2,
        'p99-agenda': 3000,
        'dias-importacao': 1,
        'hora-errada': null,
        prova: 2,
        'contas-orfas': 16,
        'desvios-no-codigo': 6,
        'horas-restaurar': 8,
        'horas-perdidas': 0.1,
        'custo-banco': 2000,
      },
      hudTargets: { vazamento: 0, 'p99-agenda': 300, 'dias-importacao': 2, 'hora-errada': 0, prova: 0, 'contas-orfas': 0, 'desvios-no-codigo': 0, 'horas-restaurar': 4, 'horas-perdidas': 0.1 },
      scene: {
        add: [
          { id: 'clinicas', kind: 'empresa', label: 'Clínicas pequenas', col: 0, row: 0, meta: '1.500' },
          { id: 'rede', kind: 'empresa', label: 'Rede odontológica', col: 0, row: 2, meta: '60 unidades' },
          { id: 'app', kind: 'servico', label: 'App da agenda', col: 2, row: 1 },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 4, row: 1, parts: ['pacientes · clínica', 'consultas', 'prontuários'] },
        ],
        addLinks: [
          { id: 'clinicas-app', from: 'clinicas', to: 'app' },
          { id: 'rede-app', from: 'rede', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco' },
        ],
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'agenda de hoje' },
          { link: 'app-banco', kind: 'req' },
          { link: 'app-banco', kind: 'res', reverse: true },
        ],
      },
      aprofundar: ['multi-tenancy/01-fundamentos-e-modelos-de-tenancy'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Uma ideia de antes',
      prompt: 'A consulta das 14h de ontem já aconteceu. Como ela fica guardada no banco?',
      body: ['Uma pergunta do módulo 03 antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'local',
          label: 'Hora local e nome do fuso, para recalcular se a regra mudar',
          consequence: 'Isso vale para o que vai acontecer. O que já aconteceu não se recalcula: uma regra nova amanhã não muda a hora em que a consulta foi.',
          hud: {},
        },
        {
          id: 'instante',
          label: 'Instante em UTC: já aconteceu, a hora dela não muda',
          consequence: 'Isso: um instante, convertido para o fuso de quem olha na hora de mostrar.',
          hud: {},
        },
        {
          id: 'texto',
          label: '"14h" e a data, como a recepção digitou',
          consequence: 'Sem fuso, "14h" de uma clínica de Manaus e de uma de Recife viram a mesma hora, e ninguém calcula quanto tempo passou.',
          hud: {},
        },
      ],
      recommended: 'instante',
      explanation: ['O que já aconteceu é instante em UTC; o que vai acontecer, como a consulta da semana que vem, é hora local mais fuso. O caso usa os dois.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'separar',
      kind: 'decisao',
      short: 'Separar',
      title: 'Onde ficam as 1.501 clínicas',
      prompt: 'Onde ficam os dados das 1.501 clínicas, e a dentista que atende em duas delas?',
      body: [
        'Hoje a clínica só está na tabela de pacientes; consultas e prontuários a acham pelo paciente. A Dra. Marina atende numa clínica pequena e numa unidade da rede, com duas contas e duas senhas. O painel mostra o custo de banco e se o dado de uma clínica aparece para outra.',
      ],
      options: [
        {
          id: 'bancos',
          label: 'Um banco para cada clínica, e a Marina com uma conta em cada',
          consequence: '1.500 × R$ 150 + R$ 1.200 = R$ 226.200 por mês, e cada migração roda 1.501 vezes. A Marina segue com duas senhas.',
          hud: { 'custo-banco': 226200, vazamento: 0 },
          scene: { update: [{ id: 'banco', label: '1.501 bancos', meta: 'R$ 226.200/mês' }] },
        },
        {
          id: 'esquemas',
          label: 'Um esquema por clínica dentro do mesmo banco',
          consequence: 'Cada clínica com um conjunto de 90 tabelas de nome próprio: 1.501 × 90 ≈ 135.000 tabelas num banco só, e cada migração roda 1.501 vezes, durante horas. Uma conexão no esquema errado mostra outra clínica.',
          hud: { vazamento: 1 },
          scene: { update: [{ id: 'banco', meta: '135.000 tabelas' }] },
        },
        {
          id: 'contas',
          label: 'Um banco só, a clínica em toda tabela, e a Marina com uma conta em cada clínica',
          consequence: 'As clínicas ficam separadas, mas a Marina tem duas senhas, e como o e-mail é dela nas duas, a recepção cria "marina2@" para a segunda conta.',
          hud: { vazamento: 1 },
          scene: {
            add: [
              { id: 'marina', kind: 'ator', label: 'Dra. Marina', col: 1, row: 1 },
              { id: 'marina2', kind: 'ator', label: 'Dra. Marina, 2ª conta', col: 1, row: 2, state: 'falha' },
            ],
          },
        },
        {
          id: 'linhas',
          label: 'Um banco só, a clínica em toda tabela, e a Marina com um vínculo em cada',
          consequence: 'R$ 2.000 de banco, uma migração. A chave estrangeira leva a clínica dos dois lados. A Marina existe uma vez, com um vínculo em cada clínica e o papel de lá, e escolhe a clínica ao entrar. Só falta ninguém esquecer o filtro.',
          hud: { vazamento: 1 },
        },
      ],
      recommended: 'linhas',
      explanation: [
        'As 1.501 clínicas num banco só, com a coluna do inquilino em toda tabela e nas chaves estrangeiras. O banco por clínica isolaria mais, por ≈113 vezes o custo (226.200 ÷ 2.000).',
        'A Marina tem um pertencimento em cada clínica, com o papel de acesso de lá. Ao entrar, escolhe a clínica, e o servidor confere o vínculo.',
      ],
      diff: [
        { op: '+', text: 'Clínica em toda tabela e nas chaves' },
        { op: '+', text: 'Pessoa única, um vínculo por clínica' },
      ],
      hud: { vazamento: 1 },
      scene: {
        add: [{ id: 'marina', kind: 'ator', label: 'Dra. Marina', col: 1, row: 1 }],
        update: [{ id: 'banco', parts: ['pessoas · vínculos', 'pacientes · clínica', 'consultas · clínica', 'prontuários · clínica'] }],
        addLinks: [{ id: 'marina-app', from: 'marina', to: 'app', label: 'escolhe a clínica' }],
        trace: [
          { link: 'marina-app', kind: 'req', note: 'clínica: unidade Boa Vista' },
          { link: 'app-banco', kind: 'req', note: 'vínculo existe?' },
          { link: 'app-banco', kind: 'res', reverse: true, note: 'dentista' },
        ],
      },
      aprofundar: ['multi-tenancy/02-modelos-de-isolamento-de-dados'],
      objetivo: 0,
    },
    {
      id: 'cadastro',
      kind: 'solucao',
      short: 'Cadastro',
      title: 'Uma clínica nova às 23h',
      body: [
        'Clínicas se cadastram sozinhas, ≈60 por mês, muitas à noite: criar a clínica, o primeiro usuário, os horários padrão e o calendário. Hoje é um pedido só: se cai no meio, sobra uma clínica sem usuário, e a dona tenta de novo e cria outra. São ≈12 por mês pela metade ou em dobro.',
        'O **cadastro em passos que retomam** registra cada passo com a chave do cadastro. Se o passo 3 cai, a nova tentativa pula o 1 e o 2 e segue do 3, sem duplicar: a idempotência do módulo 04, passo a passo.',
      ],
      conceitos: [
        {
          id: 'cadastro-de-clinica-em-passos',
          termo: 'Cadastro de clínica em passos que retomam',
          texto: 'Criar um cliente é uma sequência: a clínica, o primeiro usuário, os horários, o calendário. Cada passo é registrado e pode ser repetido sem duplicar; uma falha retoma do passo que faltou.',
          formas: ['cadastro em passos que retomam'],
        },
      ],
      diff: [{ op: '+', text: 'Cadastro em 4 passos registrados, que retomam' }],
      hud: {},
      scene: {
        add: [{ id: 'cadastro', kind: 'servico', label: 'Cadastro de clínica', col: 3, row: 0, meta: 'passo 3 de 4' }],
        addLinks: [
          { id: 'app-cadastro', from: 'app', to: 'cadastro' },
          { id: 'cadastro-banco', from: 'cadastro', to: 'banco' },
        ],
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'nova clínica, 23h' },
          { link: 'app-cadastro', kind: 'req' },
          { link: 'cadastro-banco', kind: 'falha', note: 'caiu no passo 3' },
          { link: 'cadastro-banco', kind: 'req', note: 'retoma do 3' },
        ],
      },
      aprofundar: ['multi-tenancy/08-ciclo-de-vida-do-tenant'],
      objetivo: 0,
    },
    {
      id: 'cpf',
      kind: 'decisao',
      short: 'CPF',
      title: '"CPF já cadastrado"',
      prompt: 'O CPF da paciente precisa ser único onde?',
      body: [
        'A recepcionista de uma clínica de dermatologia cadastra uma paciente nova, e o sistema responde "CPF já cadastrado". A paciente se trata numa clínica de psiquiatria que também usa a agenda. A mensagem contou isso a quem não devia.',
      ],
      conceitos: [
        {
          id: 'unicidade-por-inquilino',
          termo: 'Unicidade dentro do inquilino',
          texto: 'O que é único no cadastro do paciente (CPF, e-mail de contato, número do prontuário) é único dentro de cada clínica, não no sistema todo. O e-mail de login é outro caso: é da conta da pessoa, única no sistema. Senão, a recusa conta a uma clínica o que existe em outra.',
        },
      ],
      options: [
        {
          id: 'mensagem',
          label: 'Único no sistema todo, com a mensagem "não foi possível salvar"',
          consequence: 'A mensagem esconde, mas a recepção não consegue cadastrar a paciente e liga para o suporte, que acaba contando. E quem testa CPFs ainda descobre pela recusa.',
          hud: { vazamento: 1 },
          scene: { update: [{ id: 'app', state: 'falha', meta: 'não foi possível salvar' }] },
        },
        {
          id: 'ligar',
          label: 'Único no sistema todo, e a paciente ligada às duas clínicas',
          consequence: 'A dermatologia passa a ver a ficha que a psiquiatria preencheu, alergias e remédios incluídos.',
          hud: { vazamento: 2 },
        },
        {
          id: 'clinica',
          label: 'Único dentro de cada clínica; outra pode ter o mesmo CPF',
          consequence: 'A dermatologia cadastra a paciente como nova, sem saber da psiquiatria. E a mesma regra vale para tudo: a camada de dados filtra pela clínica da sessão, o banco repete a regra, e busca e lembretes levam a clínica na chave.',
          hud: { vazamento: 0 },
        },
      ],
      recommended: 'clinica',
      explanation: [
        '**Unicidade dentro do inquilino**: o índice único é (clínica, CPF), e a recusa só fala do que é da própria clínica.',
        'O resto de garantir que não vaza vem junto: filtro automático do inquilino, política por linha, a clínica na chave do cache, da busca e de cada lembrete na fila, e o teste de isolamento procurando, a cada mudança, o paciente de uma clínica com a sessão de outra.',
      ],
      diff: [
        { op: '~', text: 'CPF único por (clínica, CPF)' },
        { op: '+', text: 'Filtro na camada de dados e política no banco' },
        { op: '+', text: 'Clínica na chave do cache, da busca e da fila' },
      ],
      hud: { vazamento: 0 },
      scene: {
        remove: ['cadastro'],
        removeLinks: ['app-cadastro', 'cadastro-banco'],
        update: [
          { id: 'app', meta: 'filtro por clínica' },
          { id: 'banco', parts: ['pacientes: (clínica, CPF)', 'consultas · clínica', 'prontuários · clínica', 'política: clínica = contexto'] },
        ],
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'paciente nova' },
          { link: 'app-banco', kind: 'req', note: 'CPF na dermatologia?' },
          { link: 'app-banco', kind: 'res', reverse: true, note: 'não: cadastra' },
        ],
      },
      aprofundar: ['multi-tenancy/04-garantia-de-isolamento-e-prevencao-de-vazamento'],
      objetivo: 0,
    },
    {
      id: 'prontuario',
      kind: 'solucao',
      short: 'Prontuário',
      title: 'O prontuário não é cadastro',
      body: [
        'O prontuário tem diagnóstico, remédios, anotações de psicoterapia: é **dado pessoal sensível**. Na mesma clínica, a recepção precisa do telefone da paciente, não da anamnese. O acesso fica mais estreito que o resto: só quem atende aquela paciente abre o prontuário dela, e a recepção vê agenda e contato.',
        'Vale a minimização do módulo 04: o lembrete por mensagem diz "consulta amanhã às 14h", sem especialidade nem nome do médico. São ≈42 GB de prontuário por ano, com cópia de segurança à parte.',
      ],
      conceitos: [
        {
          id: 'dado-pessoal-sensivel',
          termo: 'Dado pessoal sensível',
          texto: 'Dado sobre saúde, religião, origem e outros que expõem a pessoa a discriminação. Pede acesso mais estreito que o resto do cadastro, finalidade clara e registro de quem leu.',
          formas: ['dados pessoais sensíveis'],
        },
      ],
      callout: { tone: 'cuidado', text: 'O filtro da clínica separa uma clínica da outra. Dentro da clínica, quem abre o prontuário é outra regra.' },
      diff: [
        { op: '+', text: 'Prontuário: só quem atende a paciente abre' },
        { op: '~', text: 'Lembrete sem especialidade nem médico' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'banco', parts: ['pacientes: (clínica, CPF)', 'consultas · clínica', 'prontuários: só quem atende', 'política: clínica = contexto'] }],
        trace: [
          { link: 'marina-app', kind: 'req', note: 'prontuário da paciente' },
          { link: 'app-banco', kind: 'req', note: 'Marina atende ela?' },
        ],
      },
      aprofundar: ['multi-tenancy/12-criptografia-e-conformidade-por-tenant'],
      objetivo: 0,
    },
    {
      id: 'importacao',
      kind: 'decisao',
      short: 'Fila',
      title: 'A segunda da rede',
      prompt: 'Como impedir que a rede trave as agendas das 1.500 pequenas?',
      body: [
        'Numa segunda às 8h, a rede importa **400 mil pacientes** e dispara uma campanha de **50 mil lembretes**. A fila serve na ordem de chegada: 450.000 tarefas na frente dos lembretes das pequenas. A importação ainda prende conexões do banco com consultas pesadas: abrir a agenda vai de 150 para **3.000 ms** no pico.',
      ],
      options: [
        {
          id: 'maior',
          label: 'Um banco maior e o dobro de trabalhadores',
          consequence: 'A fila anda duas vezes mais rápido, a importação acaba em meio dia e a agenda abre em ≈600 ms, por R$ 2.000 a mais de banco. Mas a ordem é a mesma: a próxima campanha da rede passa na frente de novo.',
          hud: { 'p99-agenda': 600, 'custo-banco': 4000, 'dias-importacao': 0.5 },
        },
        {
          id: 'cota',
          label: 'Recusar importações acima de 10 mil pacientes por dia',
          consequence: 'As pequenas ficam em paz e a agenda volta a ≈150 ms, mas a rede leva 400.000 ÷ 10.000 = 40 dias para trazer os pacientes e abre chamado todos os dias.',
          hud: { 'p99-agenda': 150, 'dias-importacao': 40 },
          scene: { update: [{ id: 'rede', state: 'falha', meta: 'importação recusada' }] },
        },
        {
          id: 'prioridade',
          label: 'Prioridade alta para lembretes, baixa para importações',
          consequence: 'A importação vai para o fim, mas a campanha de 50 mil é lembrete também, e passa na frente dos das pequenas. As consultas pesadas seguem no banco: agenda em ≈2.000 ms.',
          hud: { 'p99-agenda': 2000 },
        },
        {
          id: 'rodizio',
          label: 'Uma tarefa de cada clínica por vez, até 3 da mesma',
          consequence: 'Os lembretes das pequenas passam entre as tarefas da rede, e a campanha anda junto. As consultas pesadas da importação vão para conexões próprias: agenda em ≈180 ms. A importação leva ≈1 dia, usando os trabalhadores ociosos à noite.',
          hud: { 'p99-agenda': 180, 'dias-importacao': 1 },
        },
      ],
      recommended: 'rodizio',
      explanation: [
        'O vizinho barulhento é a rede, sem querer, e o consumo medido por inquilino mostra isso. A fila justa entre inquilinos e o teto por inquilino dividem a fila e o banco; emprestar o que sobra deixa a importação usar os trabalhadores parados.',
      ],
      diff: [
        { op: '~', text: 'Fila em rodízio por clínica, até 3 da mesma' },
        { op: '+', text: 'Importação em conexões próprias' },
      ],
      hud: { 'p99-agenda': 180 },
      scene: {
        add: [{ id: 'fila', kind: 'fila', label: 'Fila de tarefas', col: 3, row: 2, meta: 'uma de cada clínica' }],
        update: [{ id: 'rede', meta: '400 mil pacientes' }],
        addLinks: [
          { id: 'app-fila', from: 'app', to: 'fila', label: 'importação, lembretes' },
          { id: 'fila-banco', from: 'fila', to: 'banco', label: 'trabalhadores' },
        ],
        trace: [
          { link: 'rede-app', kind: 'req', note: '400 mil' },
          { link: 'app-fila', kind: 'fila', note: 'rede, pequena, rede' },
          { link: 'fila-banco', kind: 'req', note: 'lembrete da pequena' },
        ],
      },
      aprofundar: ['multi-tenancy/05-noisy-neighbor'],
      objetivo: 0,
    },
    {
      id: 'agenda',
      kind: 'decisao',
      short: 'Agenda',
      title: 'Fisioterapia terça e quinta, e uma paciente em Lisboa',
      prompt: 'Como guardar as consultas que se repetem?',
      body: [
        'A fisioterapeuta marca terça e quinta às 7h, por 10 sessões. A psicóloga de Recife atende por vídeo uma paciente que mora em Lisboa, toda quarta às 19h de Recife: 22h em Lisboa no inverno, 23h no verão europeu. Hoje cada consulta repetida é copiada da anterior, somando 7 dias. ≈300 sessões por semana têm uma ponta em Lisboa.',
      ],
      options: [
        {
          id: 'paciente',
          label: 'A regra com a hora local e o fuso de quem marcou a consulta',
          consequence: 'A paciente marcou: a regra fica "quarta 22h, Lisboa". Depois de 28/03, 22h de Lisboa é 18h em Recife, e a psicóloga, que atende às 19h, perde a sessão: ≈300 por semana fora de hora no verão europeu.',
          hud: { 'hora-errada': 300 },
        },
        {
          id: 'copiar',
          label: 'Copiar a anterior somando 7 dias, como hoje',
          consequence: 'Hoje acerta, porque o Brasil não muda o relógio. Se o horário de verão voltar por decreto, nos estados que o adotarem, e 1 em cada 4 consultas vier de uma repetição, são até 79.200 × 5 ÷ 4 = 99.000 por semana 1 h fora, e nada diz qual era a hora combinada.',
          hud: { 'hora-errada': 99000 },
        },
        {
          id: 'regra',
          label: 'A regra com a hora local e o fuso de quem atende, e o fim',
          consequence: 'A regra fica "quarta 19h, America/Recife, sem fim" e "terça e quinta 7h, America/Sao_Paulo, 10 sessões". A paciente vê na hora dela: 22h ou 23h em Lisboa, e é a mesma sessão.',
          hud: { 'hora-errada': 0 },
        },
        {
          id: 'aparelho',
          label: 'Só "19h", mostrado a cada um no fuso do próprio aparelho',
          consequence: 'A paciente em Lisboa vê "19h" de Lisboa, 3 ou 4 horas antes da sessão: ≈300 por semana com uma ponta na hora errada.',
          hud: { 'hora-errada': 300 },
        },
      ],
      recommended: 'regra',
      explanation: [
        'Regra de recorrência com hora local mais fuso. O fuso é o de quem atende, porque o relógio dela marca o horário de trabalho; a paciente vê a sessão convertida para o fuso dela, como no módulo 03.',
        'A regra da fisioterapia tem fim (10 sessões), e o gerador cria as próximas 8 semanas, refeitas se a base de regras de fuso mudar.',
      ],
      diff: [
        { op: '+', text: 'Regras: hora local, fuso de quem atende, fim' },
        { op: '+', text: 'Gerador das próximas 8 semanas' },
      ],
      hud: { 'hora-errada': 0 },
      scene: {
        add: [{ id: 'gerador', kind: 'servico', label: 'Gerador de consultas', col: 3, row: 0, meta: 'próximas 8 semanas' }],
        addLinks: [{ id: 'gerador-banco', from: 'gerador', to: 'banco', label: 'gera em hora local' }],
        trace: [{ link: 'gerador-banco', kind: 'req', note: 'quarta 19h Recife → 22:00 UTC' }],
      },
      aprofundar: ['tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia'],
      objetivo: 1,
    },
    {
      id: 'feriados',
      kind: 'solucao',
      short: 'Feriados',
      title: 'O feriado de cada cidade',
      body: [
        'O feriado nacional vale para todas; o municipal muda de cidade para cidade, e o aniversário de São Paulo, 25 de janeiro (em 2028, uma terça, dia da fisioterapia), não é feriado em Recife. Cada clínica tem o seu **calendário de feriados por cliente**: os nacionais do produto, os da cidade e os dias fechados que a própria clínica decide, cada um com vigência. Uma cidade que cria um feriado novo vira uma linha, não um deploy.',
        'O feriado vira exceção da recorrência para as consultas que cairiam nele, e a clínica escolhe: cancelar ou remarcar.',
      ],
      conceitos: [
        {
          id: 'calendario-de-feriados',
          termo: 'Calendário de feriados por cliente',
          texto: 'Feriados como dado com vigência, por clínica: os nacionais, os da cidade e os dias fechados da própria clínica. Mudar um feriado não pede deploy.',
          formas: ['calendário de feriados', 'calendários de feriados'],
        },
      ],
      diff: [{ op: '+', text: 'Feriados por clínica: nacional, cidade, da clínica' }],
      hud: {},
      scene: {
        update: [{ id: 'banco', parts: ['regras · exceções', 'feriados · clínica', 'consultas · clínica', 'prontuários: só quem atende'] }],
        trace: [
          { link: 'gerador-banco', kind: 'req', note: '25/01/2028 em SP?' },
          { link: 'gerador-banco', kind: 'res', reverse: true, note: 'feriado: remarcar' },
        ],
      },
      aprofundar: ['tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia'],
      objetivo: 1,
    },
    {
      id: 'quem-abriu',
      kind: 'decisao',
      short: 'Trilhas',
      title: '"Quem abriu meu prontuário?"',
      prompt: 'O que gravar para responder à paciente e à dona?',
      body: [
        'Uma paciente pergunta quem abriu o prontuário dela. A dona de uma clínica quer saber quem desmarcou as consultas de sexta. Hoje só existe o log da aplicação, de 14 dias.',
      ],
      options: [
        {
          id: 'log',
          label: 'Gravar o corpo de cada pedido no log da aplicação, por mais tempo',
          consequence: 'O prontuário inteiro vai parar no log, lido por quem opera o sistema: o dado sensível vaza para dentro de casa. E o log não diz o que era antes.',
          hud: { prova: 1 },
        },
        {
          id: 'copia',
          label: 'Cópia de cada linha alterada, feita pelo banco, com o usuário conectado',
          consequence: 'O banco só vê o usuário do App, o mesmo para todas: a dona descobre que a sexta mudou, mas não quem desmarcou. E abrir o prontuário não altera linha nenhuma: a paciente fica sem resposta.',
          hud: { prova: 1 },
        },
        {
          id: 'duas',
          label: 'Uma trilha do que mudou, com antes e depois, e outra de quem abriu',
          consequence: 'A recepcionista que desmarcou às 18h e o médico que abriu o prontuário na terça aparecem, cada um na sua trilha. ≈6 registros por consulta × 500 B: ≈238 MB por dia, ≈63 GB por ano.',
          hud: { prova: 0 },
        },
      ],
      recommended: 'duas',
      explanation: [
        'O log de auditoria guarda as mudanças com valor anterior e valor novo, quem fez o quê, em quê, gravado na mesma transação. Aqui ele não basta: o prontuário é dado pessoal sensível, e quem leu importa tanto quanto quem mudou. A trilha de leitura, separada, responde à paciente.',
        'As trilhas guardam quem abriu e quando, não o conteúdo. A trilha que denuncia adulteração manda o resumo do dia para fora do banco.',
      ],
      diff: [
        { op: '+', text: 'Trilha de mudanças, com antes e depois' },
        { op: '+', text: 'Trilha de leitura do prontuário' },
      ],
      hud: { prova: 0 },
      scene: {
        update: [{ id: 'banco', parts: ['consultas · clínica', 'prontuários: só quem atende', 'trilha de mudanças', 'trilha de leitura'] }],
        trace: [
          { link: 'marina-app', kind: 'req', note: 'abre prontuário' },
          { link: 'app-banco', kind: 'req', note: 'lê + registra leitura' },
        ],
      },
      aprofundar: ['seguranca-por-design/16-trilha-de-auditoria-e-deteccao'],
      objetivo: 2,
    },
    {
      id: 'login',
      kind: 'decisao',
      short: 'Login',
      title: 'A rede entra com a conta dela',
      prompt: 'A rede quer que os 1.200 funcionários entrem com a conta da empresa. Como ligar a rede à agenda?',
      body: [
        'Hoje cada funcionário tem senha local, e o RH manda as 48 saídas do mês numa planilha que chega atrasada: ≈16 ex-funcionários ainda entram. Algumas clínicas pequenas também têm provedor próprio.',
      ],
      options: [
        {
          id: 'email',
          label: 'Conectar o provedor da rede e achar cada conta pelo e-mail que ele manda',
          consequence: 'Uma clínica pequena com provedor próprio afirma o e-mail de um dentista da rede e entra como ele, nos pacientes da rede. E, sem a lista de saídas, sessões e chaves de quem sai seguem valendo: ≈5.',
          hud: { vazamento: 2, 'contas-orfas': 5 },
          scene: {
            add: [{ id: 'outro', kind: 'externo', label: 'Provedor de uma clínica', col: 0, row: 1, state: 'falha', meta: 'afirma e-mail da rede' }],
            addLinks: [{ id: 'outro-app', from: 'outro', to: 'app', label: 'dentista@rede' }],
          },
        },
        {
          id: 'desativar',
          label: 'Conectar o provedor da rede, e cada saída desativa a conta da pessoa',
          consequence: 'Com o domínio provado, ninguém entra como outro, e quem sai perde o acesso no mesmo dia. Mas a conta é uma só: a Dra. Marina, se sair da rede, perde também a clínica pequena, e a chave do raio-x que ela criou para de funcionar na unidade.',
          hud: { 'contas-orfas': 0 },
          scene: { update: [{ id: 'marina', state: 'falha', meta: 'barrada na clínica pequena' }] },
        },
        {
          id: 'completo',
          label: 'Provedor da rede, conta pelo id de lá; a saída encerra o vínculo',
          consequence: 'Com o domínio provado, a conta liga pelo emissor e o id do funcionário, só se entra pelo provedor, e os grupos viram papéis. A saída chega pela lista e encerra o vínculo com a rede: sessões e convites de lá caem no mesmo dia, e a chave do raio-x, que é da unidade, ganha outro responsável e é trocada. A Marina, se sair, segue na clínica pequena. ≈0.',
          hud: { 'contas-orfas': 0 },
        },
      ],
      recommended: 'completo',
      explanation: [
        'Logon único com domínio verificado, identidade externa pelo emissor e o id de lá, grupo vira papel e desprovisionar pela lista: as peças da lição, todas. Sessão de no máximo 8 h para quem entra assim.',
      ],
      diff: [
        { op: '+', text: 'Provedor da rede, domínio verificado' },
        { op: '+', text: 'Saída pela lista: encerra o vínculo no mesmo dia' },
      ],
      hud: { 'contas-orfas': 0 },
      scene: {
        add: [{ id: 'provedor', kind: 'externo', label: 'Provedor da rede', col: 1, row: 0 }],
        addLinks: [
          { id: 'rede-provedor', from: 'rede', to: 'provedor', dashed: true },
          { id: 'app-provedor', from: 'app', to: 'provedor' },
        ],
        trace: [
          { link: 'rede-app', kind: 'req', note: 'entrar' },
          { link: 'app-provedor', kind: 'req', note: 'quem é?' },
          { link: 'app-provedor', kind: 'res', reverse: true, note: 'id 5521' },
        ],
      },
      aprofundar: ['identidade-e-acesso/26-provisionamento-e-desprovisionamento'],
      objetivo: 2,
    },
    {
      id: 'ficha',
      kind: 'decisao',
      short: 'Ficha',
      title: 'A ficha de cada especialidade',
      prompt: 'Como atender cada clínica do seu jeito?',
      body: [
        'A odontologia quer na anamnese "usa aparelho?" e "sangramento na gengiva?"; a psicologia, "contato de emergência" e "encaminhado por". Uma clínica cancela com 24 h, outra com 2 h. Hoje já há 6 "se for a clínica X" no código.',
      ],
      options: [
        {
          id: 'tabelas',
          label: 'Uma tabela de anamnese por especialidade, com as colunas de cada uma',
          consequence: 'Cada especialidade vira tabela, migração e tela no código: ≈12 desvios no fim do ano, e a clínica que quer uma pergunta a mais espera um deploy.',
          hud: { 'desvios-no-codigo': 12 },
        },
        {
          id: 'se',
          label: 'Um "se for a clínica X" para cada regra pedida',
          consequence: '≈40 desvios no fim do ano, cada um testado por uma clínica só.',
          hud: { 'desvios-no-codigo': 40 },
        },
        {
          id: 'campos',
          label: 'Campos que cada clínica declara, e opções com padrão e limites',
          consequence: 'A rede declara a ficha da odontologia uma vez, e as 60 unidades herdam. O cancelamento é uma opção de 1 a 72 h, padrão 24. Os 6 desvios viram opções.',
          hud: { 'desvios-no-codigo': 0 },
        },
      ],
      recommended: 'campos',
      explanation: [
        'Configuração por inquilino em camadas (produto, rede, unidade), conferida pelo esquema da configuração. As perguntas da anamnese são campos personalizados, com teto de 20, e o suporte vê o valor efetivo e a origem.',
      ],
      diff: [
        { op: '+', text: 'Configuração em camadas: produto → rede → unidade' },
        { op: '+', text: 'Campos da anamnese declarados pela clínica' },
      ],
      hud: { 'desvios-no-codigo': 0 },
      scene: {
        update: [{ id: 'app', meta: 'sem desvios' }],
        trace: [
          { link: 'rede-app', kind: 'req', note: 'ficha da odontologia' },
          { link: 'app-banco', kind: 'req', note: 'confere e grava' },
        ],
      },
      aprofundar: ['multi-tenancy/10-configuracao-e-personalizacao-por-tenant'],
      objetivo: 3,
    },
    {
      id: 'banco-proprio',
      kind: 'decisao',
      short: 'Banco',
      title: 'A rede pede um banco só dela',
      prompt: 'Como atender o contrato da rede?',
      body: [
        'A rede tem 25% dos pacientes e ≈30% da carga do banco, e quer em contrato banco próprio e os dados dela restaurados em até 4 h, perdendo no máximo alguns minutos. Hoje, restaurar só a rede é voltar o banco comum inteiro à parte e copiar as linhas dela: ≈8 h.',
      ],
      options: [
        {
          id: 'copia',
          label: 'Uma instalação separada só para a rede, com as mudanças que ela pedir',
          consequence: 'Restaurar fica em ≈40 min, mas a rede vira outra versão: cada pedido dela muda só a cópia dela, e cada correção é feita e testada duas vezes, chegando depois à rede.',
          hud: { 'horas-restaurar': 0.7, 'custo-banco': 3200 },
          scene: { add: [{ id: 'app-rede', kind: 'servico', label: 'App só da rede', col: 1, row: 2, state: 'sobrecarga', meta: 'versão própria' }] },
        },
        {
          id: 'arquivo',
          label: 'Uma cópia diária só das linhas da rede, num arquivo guardado à parte',
          consequence: 'Restaura em ≈2 h, mas volta só até a meia-noite: até um dia de consultas da rede perdido, e o contrato pede minutos.',
          hud: { 'horas-restaurar': 2, 'horas-perdidas': 24 },
        },
        {
          id: 'faixa',
          label: 'Banco só da rede, mesmo código, e um mapa de onde cada clínica mora',
          consequence: 'Custo de banco: R$ 2.000 + R$ 1.200 = R$ 3.200, pago pelo contrato. Uma versão. Restaurar só a rede é voltar o banco dela a um ponto no tempo: ≈40 min, perdendo minutos.',
          hud: { 'horas-restaurar': 0.7, 'custo-banco': 3200 },
        },
      ],
      recommended: 'faixa',
      explanation: [
        'Faixa dedicada com o mesmo código: um banco só da rede, com o mesmo esquema. O catálogo de inquilinos diz onde mora cada clínica, e o App consulta antes de abrir a conexão. A rede passa do critério para ir ao dedicado pelo contrato e pela carga.',
        'Para mover um inquilino sem parar: cópia, acompanhamento das mudanças e troca em segundos, com o App ignorando o cache do catálogo enquanto a rede está "movendo". Restaurar um inquilino só vira a volta do banco dela.',
      ],
      diff: [
        { op: '+', text: 'Banco da rede, mesmo código e esquema' },
        { op: '+', text: 'Catálogo: clínica → banco' },
      ],
      hud: { 'horas-restaurar': 0.7, 'custo-banco': 3200 },
      scene: {
        add: [
          { id: 'catalogo', kind: 'banco', label: 'Catálogo de inquilinos', col: 2, row: 2, meta: 'cache de 30 s' },
          { id: 'dedicado', kind: 'banco', label: 'Banco da rede', col: 4, row: 2, zona: 'Faixa da rede', meta: 'volta em 40 min' },
        ],
        update: [{ id: 'banco', label: 'Banco comum', meta: '1.500 clínicas', parts: [] }],
        addLinks: [
          { id: 'app-catalogo', from: 'app', to: 'catalogo', label: 'onde mora?' },
          { id: 'app-dedicado', from: 'app', to: 'dedicado' },
        ],
        trace: [
          { link: 'rede-app', kind: 'req', note: 'agenda' },
          { link: 'app-catalogo', kind: 'req', note: 'rede?' },
          { link: 'app-catalogo', kind: 'res', reverse: true, note: 'banco da rede' },
          { link: 'app-dedicado', kind: 'req' },
        ],
      },
      aprofundar: ['multi-tenancy/07-posicionamento-e-roteamento-de-tenants'],
      objetivo: 3,
    },
    {
      id: 'estacionamento',
      kind: 'tradeoff',
      short: 'Depois',
      title: 'O que ganhamos e o que ficou para depois',
      body: [
        'Ganhamos: clínicas separadas em toda tabela e no banco, CPF único por clínica, a rede sem travar as pequenas, consultas na hora certa dos dois lados do oceano, duas trilhas que respondem quem abriu e quem mudou, a rede entrando e saindo pelo provedor dela, cada clínica do seu jeito e a rede num banco só dela.',
        'No estacionamento, cada um com gatilho: **cobrança por profissional e por lembrete**, quando a primeira clínica pagar; **dados da paciente de Lisboa guardados na Europa**, quando um contrato exigir.',
      ],
      callout: { tone: 'cuidado', text: 'Guardar dados em outro país é outro banco, outra lei e outra cópia de segurança. Sem contrato que peça, é custo sem ganho.' },
      diff: [{ op: '+', text: 'Estacionamento: cobrança por uso, dados na Europa' }],
      hud: {},
      scene: {
        add: [
          {
            id: 'estac',
            kind: 'nota',
            label: 'Estacionamento',
            col: 0,
            row: 1,
            state: 'adiado',
            parts: ['cobrança por uso', 'dados na Europa'],
          },
        ],
      },
      aprofundar: ['multi-tenancy/13-antipadroes-e-evolucao-da-arquitetura-multi-tenant'],
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, o mesmo raciocínio',
      prompt: 'Um sistema atende 400 administradoras de condomínio, cada uma com dezenas de prédios. O síndico de um prédio abriu o boleto de outro prédio da mesma administradora. O que faltou?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'banco',
          label: 'Um banco por prédio, para separar os boletos',
          consequence: 'Separa no nível errado: o inquilino é a administradora; o prédio é um escopo dentro dela.',
          hud: {},
        },
        {
          id: 'vinculo',
          label: 'O vínculo do síndico com o prédio dele, conferido no boleto',
          consequence: 'Isso: o síndico tem um pertencimento na administradora, com o escopo do prédio dele, e a autorização confere esse escopo a cada boleto.',
          hud: {},
        },
        {
          id: 'filtro',
          label: 'O filtro automático pela administradora, que estava faltando',
          consequence: 'Os dois prédios são da mesma administradora: o filtro do inquilino deixa passar, e está certo. Faltou conferir o prédio.',
          hud: {},
        },
      ],
      recommended: 'vinculo',
      explanation: ['O inquilino é a administradora: o filtro e a política por linha a separam das outras. Dentro dela, quem vê o quê é autorização, com o escopo do papel de cada síndico.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Muitas clínicas, um sistema',
      body: [
        'O caminho: a clínica em toda tabela, o **cadastro em passos que retomam**, **unicidade dentro do inquilino**, o prontuário como **dado pessoal sensível**, a fila em rodízio, a regra no fuso de quem atende, o **calendário de feriados por cliente**, duas trilhas, o provedor da rede com as saídas, a ficha configurada e a rede num banco só dela.',
        'Foram 8 decisões, cada uma ligada a um número do painel, e duas ideias ficaram no estacionamento com o gatilho que as traz de volta.',
      ],
      callout: { tone: 'ideia', text: 'Com muitos clientes, a pergunta de cada passo é a mesma: e se este dado, esta fila ou este relógio fossem de outro cliente?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
