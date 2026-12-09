import type { Case } from './types';
import { metricasEvoluir as me } from './licoes-evoluir-a-arquitetura';

// Caso que fecha o módulo 25. Roteiro em docs/planejamento/modulos/25-evoluir-a-arquitetura.md.
// Volumes saem das premissas (contas fechadas); tempos, taxas e custos são ilustrativos.
// Peças temporárias (roteador, tradutor, sincronizador) levam "temporário" no texto da peça e saem no desligamento.
// Estados no painel: 0 = ok, 1 = em risco, 2 = violado.

export const sistemaDaCooperativa = {
  id: 'trocar-o-sistema-de-20-anos-da-cooperativa',
  locale: 'pt-br',
  title: 'Trocar o sistema de 20 anos da cooperativa',
  summary: 'Substituir o sistema antigo sem parar a cooperativa.',
  minutes: 35,
  formato: 'caso',
  modulo: '25-evoluir-a-arquitetura',
  objetivos: [
    'Achar as fronteiras e quem depende do sistema antigo antes de mexer nele',
    'Decidir a ordem e o caminho da troca, e até onde vai o modelo velho',
    'Manter os dois sistemas com os mesmos dados e provar o pagamento antes de confiar no novo',
    'Receber arquivos de parceiros, corrigir o passado e desligar o antigo por critério',
  ],
  premises: [
    { id: 'P1', text: 'Cooperativa Leite do Vale: 1.900 produtores de leite e uma loja de insumos. O sistema tem 20 anos, roda num computador da sede, num banco só; o único programador que o entende se aposenta em 18 meses.' },
    { id: 'P2', text: 'Coleta a cada 2 dias: 1.900 ÷ 2 = 950 coletas por dia, ≈ 28.500 por mês, em 40 rotas. Os tablets dos caminhões mandam cada coleta pela rede ao sistema da sede.' },
    { id: 'P3', text: 'O laboratório manda toda semana um arquivo com a análise do leite de cada produtor (gordura, proteína, contagem de células), que muda o preço do litro. O banco que paga devolve todo dia um arquivo de retorno.' },
    { id: 'P4', text: 'O pagamento sai no dia 10, pelo leite do mês anterior, com bonificação de qualidade por trimestre. Quatro programas e as planilhas do contador leem o banco da sede direto.' },
    { id: 'P5', text: 'Manter a sede no ar custa ≈ R$ 2.500 por mês (computador, suporte e licença do banco).' },
  ],
  metrics: [
    { id: 'pagamento-em-risco', curto: 'Dia 10', label: 'O pagamento do dia 10 corre risco?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'moedas' },
    me.volta,
    { id: 'meses-app', curto: 'App', label: 'Meses até o cooperado ver coleta e extrato no app', unit: 'meses', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
    { id: 'leitores-sem-dono', curto: 'Leitores', label: 'Programas e planilhas que leem o banco da sede sem dono nem destino', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'pecas' },
    me.atravessam,
    me.codigosAntigos,
    { id: 'coletas-divergentes', curto: 'Coletas', label: 'Coletas diferentes entre novo e antigo sem causa, por mês', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'alvo' },
    { id: 'diferencas-pagamento', curto: 'Pagamentos', label: 'Cooperados com pagamento diferente entre novo e antigo, sem causa', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'check' },
    { id: 'extrato-explica', curto: 'Extrato', label: 'O extrato explica cada centavo, mesmo depois de uma correção?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'livro' },
    { id: 'semanas-historico', curto: 'Histórico', label: 'Semanas para levar o histórico ao novo', unit: 'semanas', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
    { id: 'custo-sede', curto: 'Sede', label: 'Custo de manter a sede no ar', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  ],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Vinte anos, um programador, dia 10',
      body: [
        'A **Cooperativa Leite do Vale** tem 1.900 produtores e uma loja de insumos. O pedido: "Queremos um app para o cooperado ver a coleta e o pagamento, e trocar o sistema sem atrasar o pagamento do dia 10 nem uma vez."',
        'O sistema tem 20 anos e roda num computador da sede. Os tablets dos caminhões mandam ≈ **950 coletas por dia**; o laboratório manda a análise do leite toda semana. Quatro programas e as planilhas do contador leem o banco direto. O único programador se aposenta em **18 meses**.',
      ],
      callout: { tone: 'cuidado', text: 'Aqui, um erro não derruba um site: atrasa o dinheiro de 1.900 famílias.' },
      diff: [
        { op: '+', text: 'Sistema da sede: 20 anos, um banco, um programador' },
        { op: '+', text: 'Tablets, laboratório, 4 programas e planilhas' },
      ],
      hud: { 'pagamento-em-risco': 1, 'caminho-de-volta': null, 'meses-app': null, 'leitores-sem-dono': null, atravessam: null, 'codigos-antigos': null, 'coletas-divergentes': 0, 'diferencas-pagamento': null, 'extrato-explica': null, 'semanas-historico': null, 'custo-sede': 2500 },
      hudTargets: { 'pagamento-em-risco': 0, 'caminho-de-volta': 0, 'leitores-sem-dono': 0, 'custo-sede': 0 },
      scene: {
        add: [
          { id: 'tablets', kind: 'veiculo', label: 'Tablets dos caminhões', col: 0, row: 1, meta: '40 rotas' },
          { id: 'sede', kind: 'legado', label: 'Sistema da sede', col: 3, row: 1, meta: '20 anos', parts: ['coleta', 'pagamento', 'loja'] },
          { id: 'laboratorio', kind: 'externo', label: 'Laboratório', col: 4, row: 1 },
          { id: 'leitores', kind: 'nota', label: '4 programas e as planilhas leem o banco da sede', col: 0, row: 2 },
        ],
        addLinks: [
          { id: 'tablets-sede', from: 'tablets', to: 'sede', label: 'coletas' },
          { id: 'laboratorio-sede', from: 'laboratorio', to: 'sede', label: 'análises' },
        ],
        trace: [
          { link: 'tablets-sede', kind: 'req', note: '950 por dia' },
          { link: 'laboratorio-sede', kind: 'req', note: 'semanal' },
        ],
      },
      aprofundar: ['integracao-e-legado/14-encapsulamento-de-sistemas-legados'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra de quando separar um serviço?',
      prompt: 'O sistema antigo tem 32 telas. Alguém sugere que o novo tenha um programa separado para cada tela. O que você responde?',
      body: ['Uma pergunta do módulo 10, antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'sim',
          label: 'Sim, cada tela com o seu programa e o seu deploy',
          consequence: 'São 32 programas para quatro pessoas cuidarem, e uma coleta passa por vários deles. Tela não é motivo para separar.',
          hud: {},
        },
        {
          id: 'nao',
          label: 'Não: tela não é fronteira nem motivo para separar',
          consequence: 'Isso: separar pede carga, ritmo de mudança ou falha diferentes. E as fronteiras saem do negócio, não das telas.',
          hud: {},
        },
        {
          id: 'mais-usadas',
          label: 'Só as telas mais usadas ganham um programa separado',
          consequence: 'Uso alto pede capacidade, não um programa à parte. E as telas mais usadas costumam mexer nos mesmos dados.',
          hud: {},
        },
      ],
      recommended: 'nao',
      explanation: ['Um programa a mais precisa de um motivo medido. Antes disso vem outra pergunta: onde estão as fronteiras do negócio.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'tres-sentidos',
      kind: 'decisao',
      short: 'Fronteiras',
      title: 'O cooperado tem três sentidos',
      prompt: 'Na captação, o cooperado é um fornecedor com tanque e rota; no financeiro, uma conta com adiantamentos e descontos; na loja, um cliente com limite de compra. Como dividir o sistema novo?',
      body: [
        'O sistema da sede guarda o cooperado numa tabela de 140 colunas, que serve aos três. O painel mostra quanto das mudanças do negócio mexe em mais de uma parte nova.',
      ],
      options: [
        {
          id: 'telas',
          label: 'Uma parte nova para cada grupo de telas do antigo',
          consequence: 'As telas do antigo misturam os três sentidos: ≈ 70% das mudanças mexem em várias partes, e a tabela de 140 colunas é copiada para o novo.',
          hud: { atravessam: 70 },
          scene: {
            add: [{ id: 'telas', kind: 'servico', label: 'Telas do antigo, refeitas', col: 1, row: 2, parts: ['cadastro', 'consulta', 'relatórios'] }],
          },
        },
        {
          id: 'cadastro-unico',
          label: 'Um cadastro único de cooperado, com tudo, que as três áreas usam',
          consequence: 'As três áreas voltam a depender da mesma tabela: ≈ 60% das mudanças atravessam, e o cadastro cresce com campos que só uma usa.',
          hud: { atravessam: 60 },
          scene: {
            add: [{ id: 'cadastro', kind: 'servico', label: 'Cadastro do cooperado', col: 1, row: 2, meta: '140 colunas' }],
          },
        },
        {
          id: 'sentidos',
          label: 'Captação, financeiro e loja, cada um com o seu cooperado',
          consequence: 'Três partes novas, cada uma com o seu modelo, ligadas pela matrícula do cooperado. O sistema da sede fica cercado ao lado. ≈ 15% das mudanças atravessam.',
          hud: { atravessam: 15 },
        },
      ],
      recommended: 'sentidos',
      explanation: [
        'É a lição Fronteiras do domínio: a mesma palavra com sentidos diferentes marca três contextos delimitados. O mapa de contextos fica: o financeiro depende da captação (litros) e da loja (descontos).',
        'O sistema da sede é a grande bola de lama: não se reforma por dentro. As três partes nascem ao lado, e a captação, que é o subdomínio central da cooperativa, vem primeiro.',
      ],
      diff: [
        { op: '+', text: 'Captação, financeiro e loja: três partes novas' },
        { op: '~', text: 'Sistema da sede cercado ao lado' },
      ],
      hud: { atravessam: 15 },
      scene: {
        add: [
          { id: 'captacao', kind: 'servico', label: 'Captação', col: 1, row: 2, state: 'adiado', parts: ['fornecedor, tanque, rota'] },
          { id: 'financeiro', kind: 'servico', label: 'Financeiro', col: 4, row: 2, state: 'adiado', parts: ['conta do cooperado'] },
          { id: 'loja', kind: 'servico', label: 'Loja', col: 0, row: 0, state: 'adiado', parts: ['cliente com limite'] },
        ],
      },
      aprofundar: ['planejamento-e-requisitos/08-bounded-contexts', 'planejamento-e-requisitos/09-context-mapping'],
      objetivo: 0,
    },
    {
      id: 'inventario',
      kind: 'decisao',
      short: 'Quem lê',
      title: 'Quem mais lê o banco da sede?',
      prompt: 'Sabe-se de quatro programas e das planilhas do contador. Antes de mexer no sistema da sede, o que fazer com quem lê o banco dele?',
      body: [
        'Cada leitor esquecido é um programa que quebra no dia em que o banco mudar, talvez no dia 10. O painel mostra quantos leem sem dono nem destino, e o risco ao pagamento.',
      ],
      conceitos: [
        {
          id: 'inventario-de-leitores',
          termo: 'Descobrir quem lê o banco antigo',
          texto: 'Antes de mexer, listar todo programa, planilha e pessoa que lê o banco antigo, pelos acessos que o próprio banco registra, por usuário e pela máquina de origem (num sistema antigo, todos costumam usar o mesmo usuário), e dar a cada um dono e destino.',
          formas: ['inventário de leitores'],
        },
      ],
      options: [
        {
          id: 'email',
          label: 'Mandar um e-mail a cada setor perguntando o que usa',
          consequence: 'Os setores listam os 5 leitores que todos já conhecem. Um script da loja, de 2011, que calcula o desconto no pagamento, fica de fora: ninguém lembrava dele.',
          hud: { 'leitores-sem-dono': 1, 'pagamento-em-risco': 2 },
        },
        {
          id: 'acessos',
          label: 'Ligar o registro de acessos do banco e listar cada leitor',
          consequence: 'Em 2 meses (dois fechamentos), o banco mostra 6 leitores, por usuário e máquina: os 4 programas, as planilhas e um script da loja que ninguém citou, que calcula o desconto no pagamento. Destinos: 2 desligados, 1 vira tela do app, 1 vira relatório do financeiro, as planilhas recebem um arquivo mensal, o script vira regra da loja nova.',
          hud: { 'leitores-sem-dono': 0, 'pagamento-em-risco': 1 },
        },
        {
          id: 'quebrar',
          label: 'Mudar o banco aos poucos e consertar o que reclamar no caminho',
          consequence: 'Quem reclama primeiro é a planilha do contador, no dia 9, quando o pagamento já está sendo fechado.',
          hud: { 'leitores-sem-dono': 6, 'pagamento-em-risco': 2 },
          scene: { update: [{ id: 'sede', state: 'falha', meta: 'planilha quebrou no dia 9' }] },
        },
      ],
      recommended: 'acessos',
      explanation: [
        '**Descobrir quem lê o banco antigo** pelos acessos, e não pela memória das pessoas: o banco registra cada usuário e cada máquina que lê. Dois meses cobrem dois fechamentos, quando os leitores raros aparecem.',
        'O destino de cada leitor vira uma lista com dono, como a tabela de donos da lição Dados em dois sistemas.',
      ],
      diff: [
        { op: '+', text: 'Inventário: 6 leitores, um que ninguém citou' },
        { op: '~', text: '2 desligados, 4 com destino no novo' },
      ],
      hud: { 'leitores-sem-dono': 0, 'pagamento-em-risco': 1 },
      scene: {
        update: [{ id: 'leitores', label: '6 leitores do banco da sede: cada um com dono e destino' }],
      },
      aprofundar: ['integracao-e-legado/15-strangler-fig'],
      objetivo: 0,
    },
    {
      id: 'app',
      kind: 'decisao',
      short: 'App',
      title: 'O app do cooperado',
      prompt: 'O cooperado quer ver no app as coletas e o extrato. O que entra primeiro, e como?',
      body: [
        'O app é o que a diretoria pediu em voz alta. O painel mostra em quantos meses o cooperado o usa, o risco ao pagamento, se há volta e quantos leem o banco da sede sem dono.',
      ],
      options: [
        {
          id: 'reescrever',
          label: 'Reescrever o sistema todo e lançar o app junto, em 18 meses',
          consequence: 'O app sai no mês em que o programador sai, sem ninguém para explicar as regras do antigo, e a troca é num fim de semana, sem volta.',
          hud: { 'meses-app': 18, 'caminho-de-volta': 2, 'pagamento-em-risco': 2 },
          scene: { update: [{ id: 'sede', meta: 'troca em 18 meses' }] },
        },
        {
          id: 'pagamento',
          label: 'Começar pelo pagamento no novo, que é o que o cooperado mais quer ver',
          consequence: 'O pagamento depende de coletas, análises e descontos da loja: ≈ 9 meses até o app, e o dia 10 passa a depender de um sistema que ainda não foi provado.',
          hud: { 'meses-app': 9, 'caminho-de-volta': 0, 'pagamento-em-risco': 2 },
          scene: { update: [{ id: 'financeiro', state: 'falha', meta: 'paga sem ter sido provado' }] },
        },
        {
          id: 'direto',
          label: 'O app consulta o banco da sede direto',
          consequence: 'Sai em 2 meses, mas 1.900 cooperados abrem o app no dia 10, no mesmo computador que fecha o pagamento. E nasce um leitor novo do banco antigo.',
          hud: { 'meses-app': 2, 'caminho-de-volta': 0, 'pagamento-em-risco': 2, 'leitores-sem-dono': 1 },
          scene: {
            add: [{ id: 'app', kind: 'cliente', label: 'App do cooperado', col: 2, row: 0 }],
            addLinks: [{ id: 'app-sede', from: 'app', to: 'sede', label: 'consulta direto' }],
          },
        },
        {
          id: 'leitura',
          label: 'O app lê uma cópia pronta, mantida pelas mudanças da sede',
          consequence: 'Um leitor acompanha o diário do banco da sede e mantém uma tabela pronta por cooperado: coletas e extrato. O programa da sede não muda; o banco só passa a guardar o diário. App em ≈ 3 meses.',
          hud: { 'meses-app': 3, 'caminho-de-volta': 0, 'pagamento-em-risco': 1, 'leitores-sem-dono': 0 },
        },
      ],
      recommended: 'leitura',
      explanation: [
        'Primeira fatia só de leitura, na entrada: um modelo de leitura alimentado pela captura de mudanças do módulo 14. Na Serrano, a tabela pronta ia na mesma transação porque o programa era nosso. Aqui a sede não pode ser tocada, e o app não pode pesar no computador do dia 10: é a medida que faltava para subir de nível.',
        'A captura entrega na ordem em que o banco confirmou, então nada "volta atrás"; o app mostra a hora da última atualização. O leitor do diário entra no inventário, com dono e data para sair.',
      ],
      diff: [
        { op: '+', text: 'App do cooperado, só leitura' },
        { op: '+', text: 'Extrato pronto, mantido pelas mudanças da sede' },
      ],
      hud: { 'meses-app': 3, 'caminho-de-volta': 0, 'pagamento-em-risco': 1, 'leitores-sem-dono': 0 },
      scene: {
        add: [
          { id: 'app', kind: 'cliente', label: 'App do cooperado', col: 2, row: 0, meta: '1.900 produtores' },
          { id: 'extrato', kind: 'banco', label: 'Extrato pronto', col: 3, row: 0, meta: 'só leitura' },
        ],
        addLinks: [
          { id: 'app-extrato', from: 'app', to: 'extrato' },
          { id: 'sede-extrato', from: 'sede', to: 'extrato', label: 'mudanças', dashed: true },
        ],
        trace: [
          { link: 'sede-extrato', kind: 'req', note: 'coleta gravada' },
          { link: 'app-extrato', kind: 'req', note: 'minhas coletas' },
          { link: 'app-extrato', kind: 'res', reverse: true },
        ],
      },
      aprofundar: ['arquitetura-e-estilos/15-cqrs', 'integracao-e-legado/15-strangler-fig'],
      objetivo: 1,
    },
    {
      id: 'tablets',
      kind: 'decisao',
      short: 'Tablets',
      title: 'Os tablets dos caminhões',
      prompt: 'A captação nova vai receber as coletas. Como os 40 tablets passam a falar com ela?',
      body: [
        'Os tablets mandam cada coleta ao endereço da sede. O painel mostra se há volta e o risco ao pagamento.',
      ],
      options: [
        {
          id: 'safra',
          label: 'Trocar o endereço dos 40 tablets num fim de semana de pouco movimento',
          consequence: 'Na segunda, 950 coletas por dia vão só para a captação nova. Se ela falhar, voltar é reconfigurar 40 tablets na estrada: não há caminho de volta.',
          hud: { 'caminho-de-volta': 2, 'pagamento-em-risco': 2 },
          scene: {
            removeLinks: ['tablets-sede'],
            update: [{ id: 'captacao', state: 'ok' }],
            addLinks: [{ id: 'tablets-captacao', from: 'tablets', to: 'captacao', label: '40 rotas, sem volta' }],
          },
        },
        {
          id: 'rota-a-rota',
          label: 'Trocar o endereço em cada tablet, rota por rota, à mão',
          consequence: 'Funciona, mas cada rota que volta ao antigo pede alguém mexendo no tablet: ≈ 2 dias para desfazer uma rota.',
          hud: { 'caminho-de-volta': 1, 'pagamento-em-risco': 1 },
          scene: { update: [{ id: 'tablets', meta: 'endereço trocado à mão' }] },
        },
        {
          id: 'roteador',
          label: 'Um ponto na frente decide quem recebe cada rota',
          consequence: 'Os tablets passam a mandar, uma vez, a um endereço que aponta para o ponto, antes de qualquer rota mudar. Hoje, 100% vai para a sede; quando a captação nova estiver pronta, 2 das 40 rotas, depois 10, depois todas. Voltar é mudar a configuração.',
          hud: { 'caminho-de-volta': 0, 'pagamento-em-risco': 1 },
        },
      ],
      recommended: 'roteador',
      explanation: [
        'É o roteador na frente do legado (lição Estrangular o legado), agora para tablets em vez de um site. É arquitetura transitória: tem dono, teste e data para sair.',
        'Ele ainda manda 100% para a sede: as coletas das rotas novas precisam chegar também ao pagamento, que continua na sede. Isso é o que os próximos passos resolvem.',
      ],
      diff: [
        { op: '+', text: 'Roteador na frente das coletas (temporário)' },
        { op: '~', text: '100% para a sede, por enquanto' },
      ],
      hud: { 'caminho-de-volta': 0, 'pagamento-em-risco': 1 },
      scene: {
        add: [{ id: 'roteador', kind: 'balanceador', label: 'Roteador', col: 2, row: 1, meta: 'temporário · 100% sede' }],
        removeLinks: ['tablets-sede'],
        addLinks: [
          { id: 'tablets-roteador', from: 'tablets', to: 'roteador', label: 'coletas' },
          { id: 'roteador-sede', from: 'roteador', to: 'sede', label: '40 rotas' },
        ],
        trace: [
          { link: 'tablets-roteador', kind: 'req', note: 'rota 7' },
          { link: 'roteador-sede', kind: 'req' },
        ],
      },
      aprofundar: ['integracao-e-legado/15-strangler-fig'],
      objetivo: 1,
    },
    {
      id: 'codigos',
      kind: 'decisao',
      short: 'Códigos',
      title: 'Os códigos de 20 anos',
      prompt: 'A captação nova precisa das rotas e dos cooperados da sede, onde "situação 9" quer dizer suspenso, os litros são texto com vírgula e o cooperado é uma matrícula com dígito. Como ler?',
      body: [
        'O painel mostra quantos lugares do código novo passam a conhecer os códigos da sede, e quantos leem o banco dela sem dono.',
      ],
      options: [
        {
          id: 'tradutor',
          label: 'Um tradutor do lado da captação, com tabelas que ele mantém',
          consequence: 'O tradutor pede à sede pela interface que ela já tem e entrega só "cooperado suspenso", litros em número e o cooperado do novo. Um código desconhecido vai para quarentena com alerta.',
          hud: { 'codigos-antigos': 0 },
        },
        {
          id: 'como-vem',
          label: 'Usar nas partes novas os dados da sede do jeito que eles vêm hoje',
          consequence: 'Sai rápido, mas "situação 9", litros em texto e matrícula com dígito aparecem em ≈ 23 lugares da captação, do financeiro e da loja.',
          hud: { 'codigos-antigos': 23 },
          scene: {
            update: [
              { id: 'captacao', parts: ['situação 9', 'litros: "1234,5"'] },
              { id: 'financeiro', parts: ['situação 9', 'matrícula-dígito'] },
            ],
          },
        },
        {
          id: 'tabelas',
          label: 'A captação lê as tabelas do banco da sede, direto',
          consequence: 'Nasce mais um leitor do banco antigo, e os códigos entram nos mesmos ≈ 23 lugares. Cada coluna mudada na sede quebra a captação.',
          hud: { 'codigos-antigos': 23, 'leitores-sem-dono': 1 },
          scene: { addLinks: [{ id: 'captacao-sede', from: 'captacao', to: 'sede', label: 'lê tabelas' }] },
        },
      ],
      recommended: 'tradutor',
      explanation: [
        'É a camada anticorrupção: o mapa de valores ("situação 9" → suspenso), a tabela de correspondência (matrícula 04512-7 ↔ cooperado 1.388) e o código que não traduz em quarentena. A captação está a jusante da sede, e o modelo velho para no tradutor.',
      ],
      diff: [
        { op: '+', text: 'Tradutor (temporário): mapa e correspondência' },
        { op: '~', text: 'Captação só conhece o modelo novo' },
      ],
      hud: { 'codigos-antigos': 0 },
      scene: {
        add: [{ id: 'tradutor', kind: 'servico', label: 'Tradutor', col: 3, row: 2, meta: 'temporário', parts: ['mapa de valores', 'correspondência'] }],
        update: [{ id: 'captacao', state: 'ok' }],
        addLinks: [
          { id: 'captacao-tradutor', from: 'captacao', to: 'tradutor', label: 'rotas, cooperados' },
          { id: 'tradutor-sede', from: 'tradutor', to: 'sede', label: 'interface' },
        ],
        trace: [
          { link: 'captacao-tradutor', kind: 'req', note: 'cooperado 1.388' },
          { link: 'tradutor-sede', kind: 'req', note: '04512-7' },
          { link: 'tradutor-sede', kind: 'res', reverse: true, note: 'situação 9' },
          { link: 'captacao-tradutor', kind: 'res', reverse: true, note: 'suspenso' },
        ],
      },
      aprofundar: ['integracao-e-legado/04-camada-anticorrupcao'],
      objetivo: 1,
    },
    {
      id: 'mao-unica',
      kind: 'decisao',
      short: 'Coletas',
      title: 'O pagamento ainda está na sede',
      prompt: 'As rotas que passarem à captação nova vão gravar as coletas lá, mas o pagamento continua na sede. Como as coletas chegam ao pagamento?',
      body: [
        'São ≈ 28.500 coletas por mês. O painel mostra quantas ficam diferentes entre os dois lados sem causa, se há volta e o risco ao pagamento.',
      ],
      options: [
        {
          id: 'nos-dois',
          label: 'A captação grava cada coleta nela e na sede, na mesma hora',
          consequence: 'Quando a segunda gravação falha, a primeira já foi: 28.500 × 0,5% ≈ 142 coletas por mês diferentes, que ninguém vê até o dia 10.',
          hud: { 'coletas-divergentes': 142, 'caminho-de-volta': 0, 'pagamento-em-risco': 2 },
          scene: {
            removeLinks: ['captacao-tradutor'],
            addLinks: [{ id: 'captacao-tradutor-dupla', from: 'captacao', to: 'tradutor', label: 'grava nos dois' }],
            update: [{ id: 'sede', state: 'falha', meta: '142 coletas diferentes/mês' }],
          },
        },
        {
          id: 'pagamento-junto',
          label: 'Levar o pagamento para o novo junto com a captação, num fim de semana',
          consequence: 'O dia 10 passa a depender de um cálculo que nunca rodou com dados reais, e a sede deixa de receber coletas: não há volta.',
          hud: { 'coletas-divergentes': 0, 'caminho-de-volta': 2, 'pagamento-em-risco': 2 },
          scene: { update: [{ id: 'financeiro', state: 'falha', meta: 'paga sem prova' }] },
        },
        {
          id: 'um-sentido',
          label: 'A captação é a dona; as coletas seguem dela à sede pelo tradutor',
          consequence: 'As coletas saem do banco da captação e entram na sede pela mesma entrada que os tablets usavam, no endereço interno dela, atrás do roteador, com as regras da sede. Antes de reenviar, o sincronizador confere pelo número da coleta se ela já está lá. Um verificador compara os dois lados todo dia. O roteador passa 2 rotas, depois 10, depois 40.',
          hud: { 'coletas-divergentes': 0, 'caminho-de-volta': 0, 'pagamento-em-risco': 1 },
        },
      ],
      recommended: 'um-sentido',
      explanation: [
        'É a lição Dados em dois sistemas: a captação é a dona das coletas, e a sincronização de mão única leva cada uma à sede pelo tradutor. A comparação em paralelo procura diferença sem causa.',
        'Enquanto o pagamento mora na sede, essa cópia é obrigatória: sem ela, a sede não paga. E ela mantém a volta: o roteador devolve uma rota à sede, e nenhuma coleta falta.',
      ],
      diff: [
        { op: '+', text: 'Sincronizador (temporário): captação → tradutor → sede' },
        { op: '~', text: 'Roteador: 2 → 10 → 40 rotas na captação' },
      ],
      hud: { 'coletas-divergentes': 0, 'caminho-de-volta': 0, 'pagamento-em-risco': 1 },
      scene: {
        add: [{ id: 'sincronizador', kind: 'servico', label: 'Sincronizador', col: 2, row: 2, meta: 'temporário · compara todo dia' }],
        update: [{ id: 'roteador', meta: 'temporário · 40 rotas na captação' }],
        removeLinks: ['captacao-tradutor', 'roteador-sede'],
        addLinks: [
          { id: 'roteador-captacao', from: 'roteador', to: 'captacao', label: '40 rotas' },
          { id: 'captacao-sincronizador', from: 'captacao', to: 'sincronizador', label: 'coletas' },
          { id: 'sincronizador-tradutor', from: 'sincronizador', to: 'tradutor' },
        ],
        trace: [
          { link: 'tablets-roteador', kind: 'req', note: 'rota 7' },
          { link: 'roteador-captacao', kind: 'req' },
          { link: 'captacao-sincronizador', kind: 'req', note: 'coleta gravada' },
          { link: 'sincronizador-tradutor', kind: 'req' },
          { link: 'tradutor-sede', kind: 'req', note: 'para o pagamento' },
        ],
      },
      aprofundar: ['integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado'],
      objetivo: 2,
    },
    {
      id: 'fechamento',
      kind: 'decisao',
      short: 'Pagar',
      title: 'Quando o novo pode pagar?',
      prompt: 'O financeiro novo está pronto para calcular o pagamento. Quando ele passa a pagar de verdade?',
      body: [
        'No financeiro novo, a conta de cada cooperado é uma lista de eventos: coleta, bonificação, adiantamento, desconto da loja. O painel mostra quantos cooperados saem com pagamento diferente entre novo e antigo sem causa, e o risco ao dia 10.',
      ],
      conceitos: [
        {
          id: 'fechamento-em-paralelo',
          termo: 'Rodar o fechamento nos dois e comparar por ciclos',
          texto: 'O novo calcula o fechamento com as saídas desligadas, ao lado do antigo, que continua pagando. Compara-se pessoa a pessoa, por ciclos que cubram todas as regras.',
          formas: ['fechamento em paralelo'],
        },
      ],
      options: [
        {
          id: 'virar',
          label: 'No próximo dia 10, com a equipe de plantão para os primeiros extratos',
          consequence: 'O primeiro erro aparece no extrato de 1.900 cooperados, no dia em que eles contam com o dinheiro.',
          hud: { 'diferencas-pagamento': null, 'pagamento-em-risco': 2 },
          scene: { update: [{ id: 'financeiro', state: 'falha', meta: 'paga sem comparar' }] },
        },
        {
          id: 'total',
          label: 'Depois de um mês em que o total da folha bata com o total da sede',
          consequence: 'O total bate dentro de R$ 50, mas 38 cooperados têm diferenças que se compensam. E um mês não tem a bonificação do trimestre.',
          hud: { 'diferencas-pagamento': 38, 'pagamento-em-risco': 1 },
          scene: { update: [{ id: 'financeiro', state: 'ok', meta: 'compara o total' }] },
        },
        {
          id: 'tres-ciclos',
          label: 'Depois de três meses calculados nos dois e iguais por cooperado',
          consequence: 'O novo calcula com o envio ao banco desligado; a sede continua pagando. Cada diferença ganha causa. Três ciclos cobrem a bonificação do trimestre. O novo paga julho, em 10 de agosto.',
          hud: { 'diferencas-pagamento': 0, 'pagamento-em-risco': 0 },
        },
      ],
      recommended: 'tres-ciclos',
      explanation: [
        '**Rodar o fechamento nos dois e comparar por ciclos** é a execução em sombra aplicada ao pagamento: o novo não paga ninguém enquanto é comparado, cooperado a cooperado.',
        'Três ciclos, porque a bonificação de qualidade é trimestral: com um mês só, a regra mais cara nunca foi conferida.',
      ],
      diff: [
        { op: '+', text: 'Financeiro novo calcula abril a junho, sem pagar' },
        { op: '+', text: 'Diferença por cooperado, com causa' },
        { op: '~', text: 'Novo paga a partir de julho' },
      ],
      hud: { 'diferencas-pagamento': 0, 'pagamento-em-risco': 0 },
      scene: {
        update: [{ id: 'financeiro', state: 'ok', meta: 'abril a junho em sombra', parts: ['conta: eventos'] }],
        addLinks: [
          { id: 'captacao-financeiro', from: 'captacao', to: 'financeiro', label: 'litros' },
          { id: 'loja-financeiro', from: 'loja', to: 'financeiro', label: 'descontos' },
        ],
      },
      aprofundar: ['integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado'],
      objetivo: 2,
    },
    {
      id: 'laboratorio',
      kind: 'solucao',
      short: 'Arquivo',
      title: 'O arquivo do laboratório',
      body: [
        'O laboratório deixa numa pasta o arquivo semanal: ≈ 1.900 análises, uma por produtor. Desde a sombra de abril, o financeiro novo lê o mesmo arquivo que a sede. Vale a lição Integração por arquivo e lote: leiaute combinado, número conferido, contagem e soma do rodapé recalculadas.',
        'Arquivo sem rodapé, ou com rodapé que não bate, é recusado inteiro, e o pagamento usa a última análise aceita; produtor desconhecido recusa só a linha. O retorno lista cada amostra recusada e o motivo.',
        'O retorno diário do banco que paga segue a mesma regra.',
      ],
      callout: { tone: 'cuidado', text: 'Uma análise errada muda o preço do litro de um produtor por uma semana inteira.' },
      diff: [
        { op: '+', text: 'Arquivo do laboratório: número, contagem e soma conferidos' },
        { op: '+', text: 'Retorno ao laboratório com as amostras recusadas' },
      ],
      hud: {},
      scene: {
        remove: ['laboratorio'],
        add: [{ id: 'arquivo-lab', kind: 'arquivo', label: 'Arquivo do laboratório', col: 4, row: 1, meta: 'semanal · nº 312' }],
        addLinks: [
          { id: 'arquivo-sede', from: 'arquivo-lab', to: 'sede', label: 'análises' },
          { id: 'arquivo-financeiro', from: 'arquivo-lab', to: 'financeiro', label: 'análises' },
        ],
        trace: [
          { link: 'arquivo-financeiro', kind: 'req', note: 'nº 312: 1.900 linhas' },
          { link: 'arquivo-financeiro', kind: 'res', reverse: true, note: 'retorno: 2 recusadas' },
        ],
      },
      aprofundar: ['integracao-e-legado/12-integracao-por-arquivo'],
      objetivo: 3,
    },
    {
      id: 'correcao',
      kind: 'decisao',
      short: 'Correção',
      title: 'A análise corrigida',
      prompt: 'Em 20 de agosto, o laboratório corrige uma amostra de julho: a gordura era 3,6%, não 3,2%. Julho já foi pago em 10 de agosto. O que o financeiro faz?',
      body: [
        'Com 3,6%, o preço do litro sobe R$ 0,04; o produtor entregou 9.000 litros em julho: 9.000 × 0,04 = R$ 360 a mais. O painel mostra se o extrato continua explicando cada centavo.',
      ],
      options: [
        {
          id: 'evento',
          label: 'Gravar a correção como fato novo e refazer julho a partir dela',
          consequence: 'A análise corrigida entra como evento que cita a antiga. Somando de novo os eventos de julho, agora com ela, o leite de julho vale R$ 360 a mais, que entram como ajuste no pagamento de 10 de setembro.',
          hud: { 'extrato-explica': 0 },
        },
        {
          id: 'editar',
          label: 'Corrigir o valor de julho direto no pagamento gravado',
          consequence: 'O valor fica certo, mas o extrato de julho agora diz um número que não foi pago em 10 de agosto, e ninguém sabe por quê.',
          hud: { 'extrato-explica': 2 },
          scene: { update: [{ id: 'financeiro', parts: ['conta: julho editado'] }] },
        },
        {
          id: 'ignorar',
          label: 'Aplicar a correção só daqui para a frente, porque julho já foi pago',
          consequence: 'O produtor perde R$ 360, e o extrato de julho mostra uma análise que o laboratório já disse que está errada.',
          hud: { 'extrato-explica': 1 },
        },
      ],
      recommended: 'evento',
      explanation: [
        'É a lição Eventos como verdade: a conta do cooperado é um fluxo de eventos, e a correção é um fato novo (como o estorno do módulo 07). O estado num instante passado, até 31/07, mostra o que se sabia e explica o pagamento de 10/08; refazer julho com tudo o que se sabe hoje dá R$ 360 a mais.',
        'O extrato mostra as duas linhas: "análise de julho corrigida pelo laboratório" e "ajuste do preço de julho: R$ 360".',
      ],
      diff: [
        { op: '+', text: 'Evento: análise de julho corrigida' },
        { op: '+', text: 'Ajuste de R$ 360 no pagamento de setembro' },
      ],
      hud: { 'extrato-explica': 0 },
      scene: {
        update: [{ id: 'financeiro', parts: ['conta: eventos', 'ajuste julho: R$ 360'] }],
        trace: [{ link: 'arquivo-financeiro', kind: 'req', note: 'amostra corrigida' }],
      },
      aprofundar: ['arquitetura-e-estilos/16-event-sourcing/04-evolucao-correcao-e-dados-pessoais'],
      objetivo: 3,
    },
    {
      id: 'historico',
      kind: 'decisao',
      short: 'Histórico',
      title: 'Vinte anos de histórico',
      prompt: 'A sede tem 20 anos de coletas, análises e pagamentos, com códigos que mudaram três vezes. O que vai para o sistema novo?',
      body: [
        'O painel mostra quantas semanas leva levar o histórico, o custo de manter a sede e o risco ao pagamento enquanto isso.',
      ],
      conceitos: [
        {
          id: 'migrar-so-o-ativo',
          termo: 'Migrar só o que está em uso',
          texto: 'Levar ao novo só os dados que ainda mudam ou são consultados com frequência; o resto vira um arquivo somente leitura, consultável, sem passar pelo tradutor.',
        },
      ],
      options: [
        {
          id: 'tudo',
          label: 'Todos os 20 anos de coletas e pagamentos, traduzidos para o modelo novo',
          consequence: 'Os códigos de 2006 não estão no mapa: ≈ 30% das linhas antigas caem em quarentena. São ≈ 20 semanas, disputando o tradutor com as coletas do dia.',
          hud: { 'semanas-historico': 20, 'pagamento-em-risco': 1, 'custo-sede': 2500 },
          scene: { update: [{ id: 'tradutor', state: 'sobrecarga', meta: 'temporário · 20 anos na fila' }] },
        },
        {
          id: 'cinco-anos',
          label: '5 anos no novo; o resto num arquivo só de consulta',
          consequence: 'Cinco anos cobrem o extrato, as médias de qualidade e as consultas do contador: ≈ 5 semanas. O resto fica num arquivo somente leitura, consultável pelo contador.',
          hud: { 'semanas-historico': 5, 'pagamento-em-risco': 0, 'custo-sede': 2500 },
        },
        {
          id: 'nada',
          label: 'Nada: o novo começa vazio, e a sede fica ligada para consulta',
          consequence: 'Zero semanas de migração, mas a sede nunca desliga: R$ 2.500 por mês para sempre, e o extrato do app só mostra o que veio depois da troca. E o contador segue lendo a sede.',
          hud: { 'semanas-historico': 0, 'pagamento-em-risco': 0, 'custo-sede': 2500, 'extrato-explica': 1, 'leitores-sem-dono': 1 },
          scene: { update: [{ id: 'sede', meta: 'ligada para sempre, só consulta' }] },
        },
      ],
      recommended: 'cinco-anos',
      explanation: [
        '**Migrar só o que está em uso**: os 5 anos que ainda são consultados passam pelo tradutor, em lotes; os outros 15 vão como estão para um arquivo somente leitura, sem tradução, porque ninguém calcula nada com eles.',
      ],
      diff: [
        { op: '+', text: '5 anos no novo, em lotes' },
        { op: '+', text: '15 anos em arquivo somente leitura' },
      ],
      hud: { 'semanas-historico': 5, 'pagamento-em-risco': 0, 'custo-sede': 2500 },
      scene: {
        add: [{ id: 'arquivo-antigo', kind: 'armazem', label: 'Histórico antigo', col: 4, row: 0, meta: '15 anos · só leitura' }],
      },
      aprofundar: ['integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado'],
      objetivo: 3,
    },
    {
      id: 'vigiar',
      kind: 'solucao',
      short: 'Vigiar',
      title: 'Nada novo lê o banco da sede',
      body: [
        'Com três times no novo, a tentação é ler "só desta vez" uma tabela da sede. No código novo, vira teste de arquitetura na integração contínua: nada novo lê o banco da sede, e só o tradutor fala com ela.',
        'Programas antigos e planilhas o teste não enxerga: para eles, a catraca de violações fica no banco, uma credencial por leitor, e a lista só desce. Começa nos 4 do inventário com destino no novo. Única exceção com dono e prazo: o leitor do diário do extrato (time do app).',
      ],
      callout: { tone: 'ideia', text: 'O inventário de leitores vira o número da catraca: ele só pode descer.' },
      diff: [
        { op: '+', text: 'Teste: nada novo lê o banco da sede' },
        { op: '+', text: 'Catraca no banco: 4 credenciais; 1 exceção com prazo' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'leitores', label: 'Catraca: 4 credenciais · 1 exceção com prazo' }],
      },
      aprofundar: ['decisoes-e-documentacao/09-fitness-functions'],
      objetivo: 3,
    },
    {
      id: 'desligar',
      kind: 'decisao',
      short: 'Desligar',
      title: 'Quando desligar a sede?',
      prompt: 'As 40 rotas estão na captação, o financeiro novo paga desde agosto e a loja já foi trocada. Quando a sede pode ser desligada?',
      body: [
        'O painel mostra o risco ao pagamento, quantos leem a sede sem destino e o custo de mantê-la.',
      ],
      conceitos: [
        {
          id: 'criterio-de-desligamento',
          termo: 'Critérios para desligar o antigo',
          texto: 'Desliga-se por fatos, não por data: nenhum tráfego, nenhum leitor, peças temporárias removidas e um período só leitura que cubra os fechamentos.',
          formas: ['critério de desligamento', 'critérios de desligamento'],
        },
      ],
      options: [
        {
          id: 'aposentadoria',
          label: 'No dia em que o programador se aposentar, o prazo que todos conhecem',
          consequence: 'A data chega com a planilha do contador ainda lendo a sede, porque o arquivo mensal dela não ficou pronto: o fechamento seguinte quebra no dia 9.',
          hud: { 'pagamento-em-risco': 2, 'leitores-sem-dono': 0, 'custo-sede': 0 },
          scene: { update: [{ id: 'sede', state: 'falha', meta: 'desligada com leitor' }] },
        },
        {
          id: 'garantia',
          label: 'Manter a sede ligada como reserva, para o caso de o novo falhar',
          consequence: 'R$ 2.500 por mês, e em um ano dois programas novos já leem o banco dela de novo, "porque estava lá".',
          hud: { 'pagamento-em-risco': 0, 'leitores-sem-dono': 2, 'custo-sede': 2500 },
          scene: { update: [{ id: 'sede', meta: 'reserva sem prazo' }] },
        },
        {
          id: 'criterios',
          label: 'Sem tráfego nem leitores, e após 2 fechamentos só leitura',
          consequence: 'O roteador não manda nada à sede e a catraca chega a zero. O sincronizador para: a sede fica só leitura por 2 fechamentos, com a volta fechada, e então desliga junto com roteador e tradutor.',
          hud: { 'pagamento-em-risco': 0, 'leitores-sem-dono': 0, 'custo-sede': 0 },
        },
      ],
      recommended: 'criterios',
      explanation: [
        '**Critérios para desligar o antigo**: nenhum tráfego (o roteador mostra), nenhum leitor (o inventário zerado), as peças temporárias removidas e 2 fechamentos com a sede só leitura, para o caso de alguém precisar dela e ninguém saber.',
        'Desde que o financeiro novo paga, a cópia à sede só servia à volta: era a sincronização reversa. Quando o sincronizador para, a sede fica só leitura e a volta está fechada: é a porta de mão única, com data e dono.',
      ],
      diff: [
        { op: '-', text: 'Roteador, tradutor e sincronizador' },
        { op: '-', text: 'Sistema da sede, depois de 2 fechamentos só leitura' },
        { op: '~', text: 'Tablets falam com a captação' },
      ],
      hud: { 'pagamento-em-risco': 0, 'leitores-sem-dono': 0, 'custo-sede': 0 },
      scene: {
        remove: ['roteador', 'tradutor', 'sincronizador', 'sede', 'leitores'],
        update: [{ id: 'loja', state: 'ok' }],
        addLinks: [
          { id: 'tablets-captacao', from: 'tablets', to: 'captacao', label: 'coletas' },
          { id: 'financeiro-extrato', from: 'financeiro', to: 'extrato', label: 'mudanças', dashed: true },
        ],
        trace: [
          { link: 'tablets-captacao', kind: 'req', note: '950 por dia' },
          { link: 'financeiro-extrato', kind: 'req' },
          { link: 'app-extrato', kind: 'req', note: 'meu pagamento' },
        ],
      },
      aprofundar: ['integracao-e-legado/15-strangler-fig', 'decisoes-e-documentacao/08-arquitetura-evolutiva'],
      objetivo: 3,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma prefeitura troca o sistema de imposto predial, de 25 anos. O carnê sai em fevereiro para 200 mil imóveis. Como começar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'carne-novo',
          label: 'Emitir o carnê do ano que vem inteiro pelo sistema novo',
          consequence: 'Um erro de cálculo chega a 200 mil casas, e não há outro carnê para comparar.',
          hud: {},
        },
        {
          id: 'segunda-via',
          label: 'Começar pela segunda via no site e calcular o carnê nos dois',
          consequence: 'Isso: a segunda via é só leitura e fica na entrada. O cálculo novo roda em sombra, imóvel a imóvel, antes de emitir um carnê de verdade.',
          hud: {},
        },
        {
          id: 'copiar',
          label: 'Copiar o banco antigo inteiro para o novo e trocar em janeiro',
          consequence: 'Copia 25 anos de códigos sem tradução, e em janeiro não há volta se o carnê sair errado.',
          hud: {},
        },
      ],
      recommended: 'segunda-via',
      explanation: ['Primeira fatia de leitura, na entrada; o que tem efeito (o carnê) só depois de rodar o fechamento nos dois e comparar por ciclos.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Trocado sem atrasar um dia 10',
      body: [
        'A cooperativa trocou o sistema de 20 anos por partes: fronteiras pelo sentido do cooperado, **descobrir quem lê o banco antigo**, o app primeiro e só leitura, o roteador na frente dos tablets, o tradutor, as coletas num sentido só, **rodar o fechamento nos dois e comparar por ciclos**, arquivos conferidos e correções como eventos.',
        'Com **migrar só o que está em uso** e **critérios para desligar o antigo**, a sede saiu sem levar um pagamento junto.',
      ],
      callout: { tone: 'ideia', text: 'Cada peça que entrou só para a troca saiu no fim. Se ficou, a troca não acabou.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
