import type { Case } from './types';

// Caso que fecha o módulo 19. Roteiro em docs/planejamento/modulos/19-video-e-arquivos-grandes.md;
// fontes: entrevistas/system-design/07-video-streaming.md e 09-armazenamento-de-arquivos.md.
// Contas:
// - 120 professores × 3 aulas de 40 min = 360 aulas por semana; 2.000 MB × 8 ÷ 2.400 s ≈ 6,7 Mbps; 720 GB por semana.
// - Assistido: 30.000 alunos × 20 h × 1 Mbps = 30.000 × 72.000 s × 1 ÷ 8 MB = 270 TB por mês; 600.000 h por mês.
// - Entrega: 270.000 GB × R$ 0,25 = R$ 67.500. Acervo: 9.000 aulas (≈6 meses).
// - Recodificar: 6 qualidades = 12 núcleo-s por segundo de aula (os degraus de cima têm mais pixels); as 3 leves = 3.
//   Por semana: 360 × 2.400 × 12 ÷ 3.600 = 2.880 núcleo-h; sob demanda: 720 + 30% × 2.160 = 1.368 núcleo-h.
//   × 4,3 semanas × R$ 0,06: R$ 743 × R$ 353.
// - Ao vivo: 1 h por semana, 900 GB por aula (≈R$ 225), × 4,3 ≈ R$ 970 por mês, já dentro da entrega; baixa latência +20% ≈ +R$ 190.
// - Mês: 6 sempre 67.500 + 5.400 + 743 ≈ 73.640; sob demanda 67.500 + 3.590 + 353 ≈ 71.440; + ao vivo 71.630;
//   originais no frio −1.340: 70.290. Licenças: ≈R$ 0,13 por aluno ativo por mês × 30.000 ≈ R$ 4.000.
// - Guarda: original 2 GB; versões 3 GB (6 qualidades) ou 0,6 + 30% × 2,4 = 1,32 GB (sob demanda).
//   6 sempre: 9.000 × 5 GB = 45 TB × R$ 0,12 = R$ 5.400; sob demanda: 9.000 × 3,32 = 29,9 TB ≈ R$ 3.590.
// - Custo do painel = entrega + guarda + recodificar por mês. Estados: 0 = ok, 1 = em risco, 2 = violado.

export const aulasEmVideo = {
  id: 'plataforma-de-aulas-em-video',
  locale: 'pt-br',
  title: 'Plataforma de aulas em vídeo',
  summary: 'Professores enviam aulas, alunos assistem em qualquer rede.',
  minutes: 30,
  formato: 'caso',
  modulo: '19-video-e-arquivos-grandes',
  objetivos: [
    'Receber a aula do professor pela internet de casa e pô-la no ar em minutos, sem abrir arquivo perigoso',
    'Tocar sem travar no ônibus e continuar de onde o aluno parou, em outro aparelho',
    'Dar aula ao vivo com conversa para quem fala e segundos de atraso para quem assiste',
    'Deixar assistir só quem está matriculado, achar quem vazou e saber quanto custa cada hora',
  ],
  premises: [
    { id: 'P1', text: 'Cursinho on-line para concursos: 120 professores gravam em casa 3 aulas de 40 min por semana, 360 aulas. Cada aula tem ≈2 GB (2.000 MB × 8 ÷ 2.400 s ≈ 6,7 Mbps): 720 GB por semana.' },
    { id: 'P2', text: 'A internet de casa do professor sobe a 10 Mbps (1,25 MB por segundo) e cai em média a cada 60 min.' },
    { id: 'P3', text: '30.000 alunos, quase todos no celular, 20 h por mês a ≈1 Mbps: 600.000 h e 270 TB por mês. Pico da noite: ≈6.000 assistindo ao mesmo tempo (a média do mês é 600.000 ÷ 720 h ≈ 830).' },
    { id: 'P4', text: 'Uma aula ao vivo de 1 h por semana, com até 2.000 alunos e chat. Acervo no ar: ≈9.000 aulas, cerca de 6 meses de cursinho.' },
    { id: 'P5', text: 'Preços ilustrativos: CDN R$ 0,25 por GB entregue; guarda R$ 0,12 por GB por mês (R$ 0,03 no armazenamento frio); núcleo-hora interrompível R$ 0,06. Recodificar as 6 qualidades custa 12 núcleo-s por segundo de aula; só as 3 mais leves, 3. Um serviço de licenças cobraria ≈R$ 0,13 por aluno ativo por mês.' },
  ],
  metrics: [
    { id: 'envios-do-zero', curto: 'Do zero', label: 'Envios de aula que recomeçam do zero', unit: '%', origem: 'calculado', better: 'down', format: 'int', icon: 'voltar' },
    { id: 'ate-o-ar', curto: 'Até o ar', label: 'Do fim do envio à aula no ar', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
    { id: 'sem-inspecao', curto: 'Sem inspeção', label: 'Arquivo não inspecionado chega ao trabalhador', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
    { id: 'travamento', curto: 'Travado', label: 'Tempo travado sobre tempo assistido', unit: '%', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'andamento' },
    { id: 'posicao-perdida', curto: 'Onde parou', label: 'Aluno que troca de aparelho volta ao começo', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'passos' },
    { id: 'atraso-ao-vivo', curto: 'Atraso', label: 'Atraso da aula ao vivo até a plateia', unit: 's', origem: 'calculado', better: 'down', format: 'dec1', icon: 'cronometro' },
    { id: 'conversa-atrasada', curto: 'Conversa', label: 'Conversa ao vivo atrasada', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'atividade' },
    { id: 'sem-matricula', curto: 'Sem matrícula', label: 'Quem não está matriculado consegue assistir', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
    { id: 'vazamento', curto: 'Vazamento', label: 'Aula vazada sem pista de quem gravou', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'bandeira' },
    { id: 'custo', curto: 'Custo', label: 'Entrega, guarda e recodificar por mês', unit: 'R$/mês', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  ],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Aulas que chegam, tocam e não vazam',
      body: [
        'O pedido: "Somos um cursinho on-line para concursos. **120 professores** gravam em casa 3 aulas por semana, de 40 min, e mandam pela internet de casa. São **30.000 alunos**, quase todos no celular, e uma aula ao vivo por semana com até 2.000 alunos e chat. Só quem está matriculado pode assistir. Mês passado um ex-aluno gravou o curso inteiro e vendeu num grupo."',
        'As contas: 360 aulas e 720 GB chegando por semana; 600.000 h e 270 TB assistidos por mês. Hoje cada aula é um arquivo só, num endereço fixo.',
      ],
      callout: { tone: 'ideia', text: 'Cada lição do módulo vira um passo deste caso, agora com aulas no lugar dos jogos.' },
      diff: [{ op: '+', text: 'Aula inteira num arquivo só, endereço fixo' }],
      hud: { 'envios-do-zero': 36, 'ate-o-ar': 40, 'sem-inspecao': 2, travamento: 7, 'posicao-perdida': 1, 'atraso-ao-vivo': 27, 'conversa-atrasada': 2, 'sem-matricula': 2, vazamento: 2, custo: null },
      hudTargets: { 'envios-do-zero': 0, 'ate-o-ar': 5, 'sem-inspecao': 0, travamento: 1, 'posicao-perdida': 0, 'atraso-ao-vivo': 5, 'conversa-atrasada': 0, 'sem-matricula': 0, vazamento: 0 },
      scene: {
        add: [
          { id: 'professor', kind: 'ator', label: 'Professor', col: 1, row: 0 },
          { id: 'computador', kind: 'cliente', label: 'Computador do professor', col: 2, row: 0, meta: 'aula de 2 GB' },
          { id: 'app', kind: 'servico', label: 'App do cursinho', col: 1, row: 1 },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 3, row: 0, parts: ['matrículas', 'aulas'] },
          { id: 'armazem', kind: 'armazem', label: 'Armazenamento de objetos', col: 3, row: 1, meta: 'endereço fixo' },
          { id: 'aluno', kind: 'ator', label: 'Aluno', col: 0, row: 2 },
          { id: 'celular', kind: 'cliente', label: 'Celular do aluno', col: 1, row: 2 },
        ],
        addLinks: [
          { id: 'professor-computador', from: 'professor', to: 'computador', dashed: true },
          { id: 'computador-app', from: 'computador', to: 'app', label: 'nova aula' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'aluno-celular', from: 'aluno', to: 'celular', dashed: true },
          { id: 'celular-app', from: 'celular', to: 'app', label: 'aula' },
        ],
        trace: [
          { link: 'computador-app', kind: 'req', note: 'aula 2 GB' },
          { link: 'celular-app', kind: 'req', note: 'aula 12' },
        ],
      },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Uma ideia de antes',
      prompt: 'Onde ficam as aulas de 2 GB, e como chegam aos 30.000 alunos?',
      body: ['Uma pergunta do módulo 04 antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'banco',
          label: 'No banco, junto da matrícula, que já tem cópia de segurança',
          consequence: '720 GB por semana num banco que nenhuma consulta procura, e cada aula aberta prende uma conexão dele por 40 min.',
          hud: {},
        },
        {
          id: 'objetos',
          label: 'No armazenamento de objetos, com envio direto e CDN',
          consequence: 'Isso: o professor manda direto, com link assinado; o aluno recebe da borda mais perto; o banco guarda só os metadados.',
          hud: {},
        },
        {
          id: 'disco',
          label: 'No disco do servidor do cursinho, que entrega a aula',
          consequence: 'Um servidor entregando 270 TB por mês, e as aulas só existem no disco dele. Se ele cai, nenhuma aula toca.',
          hud: {},
        },
      ],
      recommended: 'objetos',
      explanation: ['Armazenamento de objetos, envio direto com link assinado e CDN, como no álbum do módulo 04. O resto do caso parte daí.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'envio',
      kind: 'decisao',
      short: 'Envio',
      title: 'A internet de casa oscila',
      prompt: 'A aula de 2 GB leva 1.600 s, ≈27 min, a 1,25 MB por segundo. A internet cai em média a cada 60 min. Como o computador do professor manda a aula?',
      body: [
        'Hoje vai o arquivo inteiro com um link de 2 h. A chance de 27 min sem queda é e^(−27 ÷ 60) ≈ 64%: 36% dos envios recomeçam do zero, e o professor manda de novo às 2 da manhã.',
      ],
      options: [
        {
          id: 'compactar',
          label: 'Recodificar a aula no computador do professor para metade do tamanho',
          consequence: 'O arquivo cai à metade e o envio para ≈13 min, mas 1 − e^(−13 ÷ 60) ≈ 20% ainda recomeçam, e o notebook do professor passa 40 min recodificando.',
          hud: { 'envios-do-zero': 20 },
          scene: { update: [{ id: 'computador', state: 'sobrecarga', meta: 'recodificando 40 min' }] },
        },
        {
          id: 'partes',
          label: 'Partes de 16 MB, cada uma conferida; ao voltar, perguntar o que chegou',
          consequence: 'São 125 pedaços de ≈13 s. Uma queda perde só o pedaço em curso, e o computador pergunta ao armazenamento quais já chegaram. Nenhum envio recomeça do zero.',
          hud: { 'envios-do-zero': 0 },
        },
        {
          id: 'inteiro',
          label: 'O arquivo inteiro, com um link que vale o dia todo, repetindo até passar',
          consequence: 'O link mais longo não muda a chance de queda: 36% dos envios ainda recomeçam do zero, agora com um link que vale 24 h se vazar.',
          hud: {},
          scene: { update: [{ id: 'computador', state: 'falha', meta: 'tentativa 3' }] },
        },
      ],
      recommended: 'partes',
      explanation: [
        'Envio em partes de 16 MB, com soma de verificação, e retomar pelo que falta: a lista de partes fica no armazenamento. O App abre a sessão de envio, que vale 7 dias; a sessão mais velha é cancelada como envio abandonado.',
        'Quem diz que a aula chegou é o aviso do armazenamento, depois de conferir a soma do arquivo inteiro.',
      ],
      diff: [
        { op: '~', text: 'Aula em 125 partes de 16 MB, retoma pelo que falta' },
        { op: '+', text: 'Sessão de envio de 7 dias; mais velha é cancelada' },
      ],
      hud: { 'envios-do-zero': 0 },
      scene: {
        update: [{ id: 'armazem', meta: 'partes de 16 MB' }],
        addLinks: [{ id: 'computador-armazem', from: 'computador', to: 'armazem' }],
        trace: [
          { link: 'computador-app', kind: 'req', note: 'abre sessão' },
          { link: 'computador-armazem', kind: 'falha', note: 'caiu na 80' },
          { link: 'computador-armazem', kind: 'req', note: 'quais chegaram?' },
          { link: 'computador-armazem', kind: 'req', note: 'parte 80' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/03-upload-direto-e-retomavel'],
      objetivo: 0,
    },
    {
      id: 'processar',
      kind: 'decisao',
      short: 'Processar',
      title: 'Da aula recebida à aula no ar',
      prompt: 'Cada aula vai virar 6 qualidades, a 12 núcleo-s por segundo de aula. Numa tarefa só, numa máquina comum de 8 núcleos: 2.400 × 12 ÷ 8 = 3.600 s, 1 h. Como fazer?',
      body: [
        'A aula vem de um computador que ninguém do cursinho controla. O painel mostra o tempo até a aula no ar e se um arquivo não inspecionado chega ao trabalhador.',
      ],
      options: [
        {
          id: 'pular',
          label: 'Cortar em 20 pedaços paralelos, sem inspecionar: os professores são da casa',
          consequence: 'A aula sai em ≈3 min, mas a conta de um professor pode ser invadida, e qualquer arquivo com nome de vídeo vai direto ao programa que decodifica, inclusive o que foi feito para atacá-lo.',
          hud: { 'ate-o-ar': 3 },
          scene: { add: [{ id: 'fluxo', kind: 'servico', label: 'Fluxo da aula', col: 4, row: 0, state: 'falha', meta: 'abre qualquer arquivo' }] },
        },
        {
          id: 'etapas',
          label: 'Conferir isolado, cortar em 20 pedaços paralelos, a mais leve primeiro',
          consequence: 'A aula entra na área separada, é aberta num programa isolado, vira 20 pedaços de 2 min em paralelo, e a versão leve vai ao ar em ≈3 min.',
          hud: { 'ate-o-ar': 3, 'sem-inspecao': 0 },
        },
        {
          id: 'maquina',
          label: 'Conferir e recodificar numa tarefa só, numa máquina de 32 núcleos',
          consequence: 'A tarefa única não usa bem os 32 núcleos: ≈20 min por aula, e uma máquina que cai no minuto 19 refaz a aula inteira.',
          hud: { 'ate-o-ar': 20, 'sem-inspecao': 0 },
          scene: { add: [{ id: 'fluxo', kind: 'servico', label: 'Fluxo da aula', col: 4, row: 0, meta: 'tarefa única, 32 núcleos' }] },
        },
      ],
      recommended: 'etapas',
      explanation: [
        'Quarentena do arquivo e inspecionar antes de processar: tipo real pelo conteúdo, formato da lista de permitidos, até 3 h e 5 GB, varredura de vírus; o que falha fica parado e o professor recebe o motivo.',
        'Depois, dividir em trechos com execução durável, em máquinas interrompíveis, e publicar em estágios: a versão leve sai em ≈3 min. O original imutável fica guardado.',
      ],
      diff: [
        { op: '+', text: 'Quarentena e inspeção isolada' },
        { op: '+', text: 'Fluxo da aula: 20 trechos, leve primeiro' },
      ],
      hud: { 'ate-o-ar': 3, 'sem-inspecao': 0, custo: 73640 },
      scene: {
        add: [
          { id: 'fluxo', kind: 'servico', label: 'Fluxo da aula', col: 4, row: 0, meta: '20 trechos' },
          { id: 'quarentena', kind: 'armazem', label: 'Quarentena', col: 4, row: 1 },
          { id: 'inspecao', kind: 'servico', label: 'Inspeção', col: 4, row: 2, meta: 'isolada', zona: 'Isolado' },
        ],
        addLinks: [
          { id: 'fluxo-armazem', from: 'fluxo', to: 'armazem' },
          { id: 'fluxo-banco', from: 'fluxo', to: 'banco', label: 'anota etapa' },
          { id: 'armazem-quarentena', from: 'armazem', to: 'quarentena', label: 'aula nova' },
          { id: 'quarentena-inspecao', from: 'quarentena', to: 'inspecao', label: 'confere' },
        ],
        trace: [
          { link: 'quarentena-inspecao', kind: 'req', note: 'é vídeo?' },
          { link: 'fluxo-armazem', kind: 'req', note: 'leve pronta' },
          { link: 'fluxo-banco', kind: 'req', note: 'leve no ar' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/04-processamento-pos-upload', 'seguranca-por-design/07-seguranca-de-uploads'],
      objetivo: 0,
    },
    {
      id: 'sob-demanda',
      kind: 'tradeoff',
      short: 'Demanda',
      title: 'Seis qualidades para quem?',
      body: [
        '70% das aulas são vistas menos de 50 vezes. A escada continua com 6 degraus, mas no envio só saem os 3 de baixo (0,4, 0,6 e 1,0 Mbps); os 3 de cima, quando a aula passa de 50 visualizações. Aula é quadro e voz: imagem quase parada fica nítida a 1 Mbps, ao contrário do futebol, que borrava.',
        'Por semana, recodificar cai de 2.880 para 1.368 núcleo-h, e as versões guardadas por aula, de 3 GB para ≈1,32. No acervo de 9.000 aulas, o mês sai de ≈R$ 73.640 para ≈R$ 71.440. É pouco perto da entrega, mas é trabalho e espaço que 7 em cada 10 aulas nunca usariam.',
      ],
      conceitos: [
        {
          id: 'codificar-sob-demanda',
          termo: 'Codificar sob demanda',
          texto: 'Gerar as versões caras do vídeo só quando ele prova que vai ser visto (aqui, 50 visualizações). Até lá, toca nos degraus já prontos.',
        },
      ],
      callout: { tone: 'cuidado', text: 'O limite de 50 se confere com os números do próprio acervo. Se metade das aulas passa de 50, quase nada se economiza.' },
      diff: [
        { op: '~', text: 'No envio, só os 3 degraus de baixo' },
        { op: '+', text: 'Acima de 50 visualizações, os 3 de cima' },
      ],
      hud: { custo: 71440 },
      scene: {
        update: [{ id: 'fluxo', meta: '3 degraus; 6 após 50 vistas' }],
        trace: [
          { link: 'fluxo-banco', kind: 'req', note: '51ª vista' },
          { link: 'fluxo-armazem', kind: 'req', note: 'degraus de cima' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/04-processamento-pos-upload'],
      objetivo: 0,
    },
    {
      id: 'onibus',
      kind: 'solucao',
      short: 'Ônibus',
      title: 'O aluno assiste no ônibus',
      body: [
        'O aluno estuda no caminho do trabalho, com o 4G subindo e descendo. Cada versão vira segmentos de 6 s; o manifesto do vídeo lista os degraus, e o player escolhe a qualidade a cada segmento, começando pelo mais baixo.',
        'Com 18 s no buffer do player, o túnel não aparece na tela. A CDN guarda os segmentos como qualquer arquivo, perto do aluno. O tempo travado cai de ≈7% para ≈0,5%.',
      ],
      diff: [
        { op: '+', text: 'Segmentos de 6 s, manifesto e escada' },
        { op: '+', text: 'CDN entrega os segmentos' },
      ],
      hud: { travamento: 0.5 },
      scene: {
        add: [{ id: 'cdn', kind: 'cache', label: 'CDN', col: 2, row: 2 }],
        update: [{ id: 'armazem', meta: 'segmentos de 6 s' }],
        addLinks: [
          { id: 'celular-cdn', from: 'celular', to: 'cdn', label: 'segmentos' },
          { id: 'cdn-armazem', from: 'cdn', to: 'armazem', label: 'na falta', dashed: true },
        ],
        trace: [
          { link: 'celular-cdn', kind: 'req', note: 'manifesto' },
          { link: 'celular-cdn', kind: 'hit', reverse: true },
          { link: 'celular-cdn', kind: 'req', note: 'seg 1 · 0,4 Mbps' },
          { link: 'celular-cdn', kind: 'hit', reverse: true },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/22-cdn'],
      objetivo: 1,
    },
    {
      id: 'posicao',
      kind: 'decisao',
      short: 'Posição',
      title: 'Parou no ônibus, volta à noite no notebook',
      prompt: 'O aluno para no minuto 23 no celular e, à noite, abre a aula no notebook. Como saber onde ele parou?',
      body: [
        'Hoje a posição fica guardada no próprio celular. No pico, ≈6.000 alunos assistem ao mesmo tempo.',
      ],
      conceitos: [
        {
          id: 'retomar-de-onde-parou',
          termo: 'Retomar de onde parou',
          texto: 'O player grava a posição no servidor de tempos em tempos e ao pausar; ao abrir a aula em qualquer aparelho, começa dali.',
        },
      ],
      options: [
        {
          id: 'celular',
          label: 'Guardar no próprio celular a cada 30 s, como hoje',
          consequence: 'No celular funciona; no notebook, a aula começa do minuto zero, e o aluno procura o ponto arrastando a barra.',
          hud: {},
          scene: { update: [{ id: 'celular', meta: 'posição só aqui' }] },
        },
        {
          id: 'servidor',
          label: 'O player manda a posição a cada 30 s e ao pausar; vale a última',
          consequence: '6.000 ÷ 30 = 200 gravações por segundo, num banco simples de chave e valor (aluno e aula). Em qualquer aparelho, a aula abre no minuto 23.',
          hud: { 'posicao-perdida': 0 },
        },
        {
          id: 'segundo',
          label: 'Gravar a posição a cada segundo, no banco que guarda as matrículas',
          consequence: 'São 6.000 gravações por segundo no banco que também confere matrículas, e ele fica lento justo no pico da noite.',
          hud: { 'posicao-perdida': 0 },
          scene: { update: [{ id: 'banco', state: 'sobrecarga', meta: '6.000 gravações/s' }] },
        },
      ],
      recommended: 'servidor',
      explanation: [
        'Para **retomar de onde parou**, a posição mora no servidor, separada do banco das matrículas. Perder até 30 s de posição não faz mal.',
        'Vale a ordem de chegada ao servidor; a hora do aparelho não decide (o relógio de autoridade do módulo 17). Dois aparelhos tocando juntos ficam com a posição de quem gravou por último, e o cursinho aceita.',
      ],
      diff: [{ op: '+', text: 'Posições: chave aluno e aula, a cada 30 s e ao pausar' }],
      hud: { 'posicao-perdida': 0 },
      scene: {
        add: [{ id: 'posicoes', kind: 'banco', label: 'Posições', col: 0, row: 1, meta: '200 por segundo' }],
        addLinks: [{ id: 'app-posicoes', from: 'app', to: 'posicoes', label: 'aluno + aula' }],
        trace: [
          { link: 'celular-app', kind: 'req', note: 'minuto 23' },
          { link: 'app-posicoes', kind: 'req' },
        ],
      },
      objetivo: 1,
    },
    {
      id: 'ao-vivo',
      kind: 'decisao',
      short: 'Ao vivo',
      title: 'A aula ao vivo, com quem fala e quem assiste',
      prompt: 'Na aula ao vivo, o professor chama um aluno para resolver uma questão em voz alta; os outros 2.000 assistem e perguntam no chat. Hoje são segmentos de 6 s, 27 s de atraso. Como transmitir?',
      body: [
        'O chat já vai pela conexão persistente do módulo 16, em menos de 1 s. Ao vivo, 2.000 × 1 Mbps × 3.600 s ÷ 8 = 900 GB por aula de 1 h: ≈R$ 225, × 4,3 semanas ≈ R$ 970 por mês, já dentro da entrega.',
      ],
      conceitos: [
        {
          id: 'palco-e-plateia',
          termo: 'Palco e plateia',
          texto: 'Quem conversa (o palco) fica no tempo real de verdade; quem só assiste (a plateia) recebe pela CDN, com segundos de atraso. Paga-se o caro só para quem fala.',
        },
      ],
      options: [
        {
          id: 'todos-real',
          label: 'Todos os 2.000 numa conexão própria com o servidor, com 0,3 s',
          consequence: 'A conversa flui, mas cada aluno ocupa o servidor: o ao vivo custa ≈3 vezes mais, +R$ 1.940 por mês, para 2.000 pessoas que só assistem.',
          hud: { 'atraso-ao-vivo': 0.3, 'conversa-atrasada': 0, custo: 73380 },
          scene: {
            add: [{ id: 'sala', kind: 'servico', label: 'Sala ao vivo', col: 2, row: 1, state: 'sobrecarga', meta: '2.000 conexões' }],
            addLinks: [{ id: 'computador-sala', from: 'computador', to: 'sala' }],
          },
        },
        {
          id: 'todos-5s',
          label: 'Todos, o convidado também, em segmentos de 2 s em pedaços',
          consequence: 'A plateia vê com ≈5 s, mas o convidado ouve o professor 5 s depois, e o professor o ouve mais 5 s depois: cada resposta leva ≈10 s.',
          hud: { 'atraso-ao-vivo': 5, 'conversa-atrasada': 2, custo: 71630 },
          scene: { update: [{ id: 'aluno', meta: 'responde 10 s depois' }] },
        },
        {
          id: 'separar',
          label: 'Professor e convidado direto; os outros 2.000 com ≈5 s',
          consequence: 'Os dois conversam com ≈0,3 s; a plateia recebe pela CDN com ≈5 s, e o chat, em menos de 1 s, chega antes de a plateia ver a resposta.',
          hud: { 'atraso-ao-vivo': 5, 'conversa-atrasada': 0, custo: 71630 },
        },
      ],
      recommended: 'separar',
      explanation: [
        '**Palco e plateia**: o professor e o convidado no tempo real de verdade; os 2.000 no ao vivo de baixa latência por partes, ≈5 s, pela CDN, ≈20% mais caro que os segmentos de 6 s: +R$ 190 por mês.',
        'Na lição Ao vivo e gravado, o tempo real de verdade perdia porque todos só assistiam. Aqui duas pessoas conversam, e só elas pagam o caro.',
      ],
      diff: [
        { op: '+', text: 'Palco: professor e convidado, ≈0,3 s' },
        { op: '~', text: 'Plateia: segmentos de 2 s em pedaços, ≈5 s' },
      ],
      hud: { 'atraso-ao-vivo': 5, 'conversa-atrasada': 0, custo: 71630 },
      scene: {
        add: [
          { id: 'sala', kind: 'servico', label: 'Sala ao vivo', col: 2, row: 1, meta: 'professor + convidado' },
          { id: 'plateia', kind: 'pessoas', label: 'Plateia', col: 3, row: 2, meta: '2.000 · 5 s' },
        ],
        addLinks: [
          { id: 'computador-sala', from: 'computador', to: 'sala' },
          { id: 'celular-sala', from: 'celular', to: 'sala', label: 'convidado' },
          { id: 'sala-armazem', from: 'sala', to: 'armazem', label: 'segmentos de 2 s' },
          { id: 'plateia-cdn', from: 'plateia', to: 'cdn' },
        ],
        trace: [
          { link: 'sala-armazem', kind: 'req', note: 'pedaço de 0,5 s' },
          { link: 'cdn-armazem', kind: 'req', reverse: true },
          { link: 'plateia-cdn', kind: 'res', reverse: true, note: '5 s depois' },
        ],
      },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video'],
      objetivo: 2,
    },
    {
      id: 'gravacao',
      kind: 'solucao',
      short: 'Gravação',
      title: 'A aula ao vivo já é a aula gravada',
      body: [
        'Os segmentos da plateia ficam no armazenamento de objetos enquanto a aula passa, como a final da Liga. No fim, o fluxo fecha o manifesto, e a aula ao vivo entra no acervo em ≈1 min, sem recodificar.',
        'Quem chegou atrasado volta até 30 min dentro da janela ao vivo.',
      ],
      diff: [{ op: '+', text: 'Ao vivo gravado durante a transmissão; janela de 30 min' }],
      hud: {},
      scene: {
        trace: [
          { link: 'sala-armazem', kind: 'req' },
          { link: 'fluxo-armazem', kind: 'req', note: 'fecha manifesto' },
        ],
      },
      objetivo: 2,
    },
    {
      id: 'matriculados',
      kind: 'decisao',
      short: 'Matrícula',
      title: 'Só quem está matriculado',
      prompt: 'O endereço das aulas é fixo, e a CDN entrega a quem pedir. Como deixar só os matriculados, sem perder o cache?',
      body: [
        'No pico, ≈6.000 alunos pedem um segmento de 6 s a cada 6 s: ≈1.000 pedidos por segundo à CDN.',
      ],
      options: [
        {
          id: 'pagina',
          label: 'Conferir a matrícula ao abrir a página da aula',
          consequence: 'A página confere; o endereço dos segmentos, não. Quem copia o endereço assiste sem matrícula, e quem cancela continua assistindo.',
          hud: {},
          scene: { update: [{ id: 'armazem', meta: 'endereço copiado funciona' }] },
        },
        {
          id: 'comprovante',
          label: 'Uma permissão de 10 min, renovada enquanto assiste, conferida na CDN',
          consequence: 'A CDN confere a assinatura e escolhe a cópia só pelo nome do segmento: todos dividem o mesmo segmento guardado. Matrícula cancelada não renova, e em até 10 min a aula para.',
          hud: { 'sem-matricula': 0 },
        },
        {
          id: 'por-segmento',
          label: 'Um link assinado para cada segmento e cada aluno, feito pelo servidor de origem',
          consequence: 'A CDN guarda pelo endereço inteiro, assinatura incluída: cada aluno tem endereços só seus, a CDN nunca acha cópia, e os ≈1.000 pedidos por segundo vão todos à origem, que ainda gera um manifesto diferente para cada aluno.',
          hud: { 'sem-matricula': 0 },
          scene: { update: [{ id: 'cdn', state: 'falha', meta: '0% de acerto' }] },
        },
      ],
      recommended: 'comprovante',
      explanation: ['Passe da reprodução de 10 min, pedido ao App, que confere a matrícula no banco, e passe fora da chave do cache: a borda confere e todos dividem a mesma cópia.'],
      diff: [
        { op: '+', text: 'Passe de 10 min, só com matrícula ativa' },
        { op: '~', text: 'CDN confere o passe; cópia escolhida pelo nome' },
      ],
      hud: { 'sem-matricula': 0 },
      scene: {
        update: [{ id: 'cdn', meta: 'confere passe' }],
        trace: [
          { link: 'celular-app', kind: 'req', note: 'passe?' },
          { link: 'app-banco', kind: 'req', note: 'matrícula ativa' },
          { link: 'celular-app', kind: 'res', reverse: true, note: 'passe 10 min' },
          { link: 'celular-cdn', kind: 'hit', note: 'seg + passe' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/22-cdn'],
      objetivo: 3,
    },
    {
      id: 'vazamento',
      kind: 'decisao',
      short: 'Vazou',
      title: 'O curso vazou num grupo',
      prompt: 'O ex-aluno tinha matrícula, gravou a tela de todas as aulas e vendeu o curso. O cursinho é dono das aulas. O que fazer?',
      body: [
        'O passe não teria parado: ele estava matriculado. O painel mostra se um vazamento deixa pista de quem gravou, e o custo do mês.',
      ],
      conceitos: [
        {
          id: 'marca-dagua-visivel',
          termo: "Marca d'água visível",
          texto: 'O nome e parte do e-mail de quem assiste desenhados sobre o vídeo, mudando de lugar. Não impede a cópia; aponta quem copiou e desanima quem pensa em vender.',
          formas: ["marcas d'água visíveis"],
        },
      ],
      options: [
        {
          id: 'cifrar',
          label: 'Cifrar cada segmento e entregar a chave por um serviço de licenças',
          consequence: 'Fecha o caminho de baixar os segmentos e, na maioria dos celulares, o de gravar a tela por app. Mas quem filma a tela com outro celular passa igual, sem pista; custa ≈R$ 4.000 por mês, e ≈4% dos celulares antigos dos alunos deixam de tocar.',
          hud: { vazamento: 2, custo: 75630 },
          scene: { add: [{ id: 'licencas', kind: 'externo', label: 'Serviço de licenças', col: 0, row: 0, meta: '≈R$ 4.000/mês' }] },
        },
        {
          id: 'marca',
          label: 'O nome e parte do e-mail no canto, mudando de lugar, e 2 telas',
          consequence: 'A tela gravada mostra de quem é: a conta é achada e encerrada, e o limite de 2 telas para a conta dividida. Quem baixa os segmentos direto escapa da marca.',
          hud: { vazamento: 1 },
        },
        {
          id: 'bloquear',
          label: 'Bloquear no app a gravação de tela',
          consequence: 'Funciona em parte dos celulares; nos outros, e com uma câmera apontada para a tela, a cópia sai igual, sem pista.',
          hud: {},
          scene: { update: [{ id: 'celular', meta: 'gravação de tela bloqueada' }] },
        },
      ],
      recommended: 'marca',
      explanation: [
        'Controlar o acesso não impede a cópia. A **marca d\'água visível** aponta quem gravou a tela. O player a desenha por cima do vídeo: gravada nos segmentos, cada aluno teria segmentos só seus, e o acerto da CDN cairia a zero, como na lição Proteger o conteúdo.',
        'Quem baixa os segmentos direto, com o próprio passe, escapa da marca. O App alerta quando uma conta baixa mais rápido que o tempo real (40 min de aula em 1 min), mas quem baixa no ritmo de quem assiste passa sem pista: o vazamento fica em risco.',
        'A cifra fecharia esse caminho. Não entra pelo custo, pelos celulares que ficam de fora e pela câmera, que passa igual. Ela vale quando um contrato exige, ou quando o prejuízo do vazamento paga o custo e os aparelhos que ficam de fora.',
      ],
      diff: [
        { op: '+', text: "Marca d'água visível: nome e parte do e-mail" },
        { op: '+', text: 'Até 2 telas simultâneas por conta' },
        { op: '+', text: 'Alerta: conta baixando mais rápido que o tempo real' },
      ],
      hud: { vazamento: 1 },
      scene: {
        update: [
          { id: 'celular', meta: "marca d'água · 2 telas" },
          { id: 'app', meta: 'alerta de ritmo' },
        ],
        trace: [
          { link: 'celular-cdn', kind: 'hit', note: 'seg + passe' },
          { link: 'celular-app', kind: 'req' },
        ],
      },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video'],
      objetivo: 3,
    },
    {
      id: 'custo',
      kind: 'tradeoff',
      short: 'Custo',
      title: 'Quanto custa uma hora de aula',
      body: [
        'O mês: entrega 270.000 GB × R$ 0,25 = **R$ 67.500**; guarda ≈29,9 TB × R$ 0,12 ≈ R$ 3.590; recodificar ≈R$ 353; e o ao vivo de baixa latência +R$ 190. A entrega é 94% da conta.',
        'Os originais com mais de 30 dias (≈7.450 aulas, 14,9 TB) vão para o armazenamento frio, a R$ 0,03: −R$ 1.340. O mês fica em ≈R$ 70.290, e o custo por hora assistida em 70.290 ÷ 600.000 ≈ **R$ 0,12**. Cortar degraus de cima pesaria mais que qualquer ajuste de guarda.',
      ],
      callout: { tone: 'ideia', text: 'Em vídeo, quem manda na conta é o que sai pela CDN. Antes de otimizar o resto, olhe a taxa média entregue.' },
      diff: [{ op: '~', text: 'Originais com mais de 30 dias no armazenamento frio' }],
      hud: { custo: 70290 },
      scene: {
        update: [{ id: 'armazem', meta: 'originais no frio' }],
        trace: [{ link: 'fluxo-armazem', kind: 'req', note: 'original → frio' }],
      },
      objetivo: 3,
    },
    {
      id: 'estacionamento',
      kind: 'tradeoff',
      short: 'Depois',
      title: 'O que ganhamos e o que ficou para depois',
      body: [
        'Ganhamos: nenhum envio do zero, aula no ar em ≈3 min, ≈0,5% de tempo travado, a aula que continua no notebook, ≈5 s de atraso para a plateia, nada para quem não está matriculado e pista de quem vaza gravando a tela.',
        'No estacionamento, cada um com gatilho: **duas CDNs com troca automática**, quando uma cair no dia de uma prova; **escada própria para cada aula** (quadro parado pede bem menos taxa que futebol), quando a entrega passar de R$ 100.000 por mês; e **marca escondida no vídeo**, quando aparecer um vazamento com a marca visível cortada, ou uma cópia sem marca nenhuma (baixada direto).',
      ],
      callout: { tone: 'cuidado', text: 'Duas CDNs dobram contratos e testes. Sem uma queda que custe caro, é custo sem ganho.' },
      diff: [{ op: '+', text: 'Estacionamento: duas CDNs, escada por aula, marca escondida' }],
      hud: {},
      scene: {
        add: [
          {
            id: 'estac',
            kind: 'nota',
            label: 'Estacionamento',
            col: 0,
            row: 0,
            state: 'adiado',
            parts: ['duas CDNs', 'escada por aula', 'marca escondida'],
          },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/22-cdn'],
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, o mesmo raciocínio',
      prompt: 'Um hospital-escola grava cirurgias de 3 h para os residentes, só eles podem ver, e transmite algumas ao vivo para 300 residentes, com o cirurgião respondendo a um residente na sala. O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'arquivo',
          label: 'Partes que retomam e passe curto, mas os 300 ao vivo por conexão própria',
          consequence: 'O envio e o acesso estão certos, mas os 300 residentes no tempo real de verdade custam ≈3 vezes mais para só assistir.',
          hud: {},
        },
        {
          id: 'etapas',
          label: 'O desenho do cursinho, com só o cirurgião e quem pergunta no tempo real',
          consequence: 'Isso: o envio retoma, o vídeo é inspecionado e dividido, toca em qualquer rede, só residentes recebem passe, e só o cirurgião e quem pergunta pagam o caro.',
          hud: {},
        },
        {
          id: 'cifrar',
          label: 'Escada e segmentos de 6 s para todos, e tudo cifrado com licença',
          consequence: 'Toca em qualquer rede, mas o hospital é dono das gravações e nenhum contrato pede licença: ela encarece e falha em aparelhos velhos. E com 27 s de atraso, a pergunta do residente na sala chega fora de hora.',
          hud: {},
        },
      ],
      recommended: 'etapas',
      explanation: ['Envio que retoma, processar em etapas, vídeo que se adapta à rede, palco e plateia e passe curto: o desenho do cursinho, com cirurgias no lugar de aulas.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Da casa do professor ao celular do aluno',
      body: [
        'O caminho: partes de 16 MB que retomam, quarentena e inspeção, 20 trechos com a versão leve em ≈3 min, 3 degraus no envio e os outros sob demanda, segmentos com escada e buffer, posição no servidor, palco e plateia, gravação durante o ao vivo, passe curto fora da chave do cache e marca d\'água visível.',
        'Foram 6 decisões, cada uma ligada a um número do painel; a conta mostrou que a entrega manda no custo, e três ideias ficaram no estacionamento com o gatilho que as traz de volta.',
      ],
      callout: { tone: 'ideia', text: 'Em vídeo, a pergunta de cada passo é a mesma: o que acontece quando a rede, a máquina ou a pessoa do outro lado falham?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
