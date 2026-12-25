import type { Case, MetricDef } from './types';

// Lições do módulo 19. Fio condutor: a Liga Várzea, liga amadora de futebol que filma os próprios jogos.
// Roteiro em docs/planejamento/modulos/19-video-e-arquivos-grandes.md. Números que se repetem entre as lições:
// - 120 times em 4 cidades, 60 jogos de 2 h por fim de semana (cada time joga uma vez).
// - Cada jogo filmado no celular: 6 GB (6.000 MB × 8 ÷ 7.200 s ≈ 6,7 Mbps). Subida no 4G do campo: 8 Mbps ≈ 1 MB/s.
//   A conexão cai em média a cada 15 min, ao acaso.
// - Tempo esperado para mandar um pedaço de t min, recomeçando a cada queda: 15 × (e^(t ÷ 15) − 1) min.
// - Recodificar as versões do replay custa 4 núcleo-s por segundo de vídeo: 4 × 7.200 = 28.800 núcleo-s (8 núcleo-h) por jogo.
//   A leve (360p) tem 1/4 dos pixels do 720p: 0,8 dos 4 núcleo-s. A escada de 6 degraus (L3) custa ≈12 núcleo-s por segundo.
// - Replay em trechos (L2): o trecho mais lento decide, ≈20 min; a versão leve vai ao ar em ≈5 min.
//   Núcleo-hora: R$ 0,20 comum, R$ 0,06 interrompível (some em média a cada 40 min). Preços ilustrativos.
// - Pico do domingo à noite: 5.000 pessoas assistindo ao mesmo tempo (final ao vivo ou replays); 2.000 contas pagantes (L5).
// - CDN: R$ 0,25 por GB entregue (ilustrativo).
// Números ilustrativos, contas fechadas.

const modulo = '19-video-e-arquivos-grandes';

const premissasLiga = [
  { id: 'P1', text: 'Liga Várzea: 120 times amadores em 4 cidades, 60 jogos de 2 h por fim de semana. Um voluntário filma cada jogo com o celular.' },
  { id: 'P2', text: 'Cada jogo tem 6 GB (6.000 MB × 8 ÷ 7.200 s ≈ 6,7 Mbps). O 4G do campo sobe a 8 Mbps, ≈1 MB por segundo, e cai em média a cada 15 min.' },
  { id: 'P3', text: 'O replay custa R$ 9,90 por mês; as finais passam ao vivo. A Liga já usa armazenamento de objetos, envio direto com link assinado, CDN e trabalhadores.' },
];

// Uma definição por métrica, para o mesmo número ter o mesmo nome em todo o módulo.
export const metricasVideo = {
  enviados: { id: 'jogos-enviados', curto: 'Enviados', label: 'Jogos enviados até segunda de manhã', unit: '%', origem: 'ilustrativo', better: 'up', format: 'int', icon: 'check' },
  tempoEnvio: { id: 'tempo-de-envio', curto: 'Envio', label: 'Tempo esperado para enviar um jogo', unit: 'min', origem: 'calculado', better: 'down', format: 'int', icon: 'cronometro' },
  reenviado: { id: 'reenviado', curto: 'Reenviado', label: 'Dados reenviados por jogo', unit: 'GB', origem: 'calculado', better: 'down', format: 'dec1', icon: 'voltar' },
  abandonadas: { id: 'partes-abandonadas', curto: 'Abandonadas', label: 'Partes de envios que nunca terminaram, guardadas em um ano', unit: 'GB', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'moedas' },
  semInspecao: { id: 'sem-inspecao', curto: 'Sem inspeção', label: 'Arquivo não inspecionado chega ao trabalhador', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
  ateReplay: { id: 'ate-o-replay', curto: 'Até o replay', label: 'Do fim do envio ao replay no ar', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  naoTerminam: { id: 'nao-terminam', curto: 'Não terminam', label: 'Jogos que esgotam as tentativas sem terminar', unit: '%', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
  perdido: { id: 'trabalho-perdido', curto: 'Perdido', label: 'Trabalho perdido quando a máquina some', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'pecas' },
  custoRecodificar: { id: 'custo-recodificar', curto: 'Recodificar', label: 'Custo de recodificar por fim de semana', unit: 'R$', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  travamento: { id: 'travamento', curto: 'Travado', label: 'Tempo travado sobre tempo assistido', unit: '%', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'andamento' },
  ateComecar: { id: 'ate-comecar', curto: 'Começar', label: 'Tempo até o vídeo começar', unit: 's', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  armazenamento: { id: 'armazenamento-por-jogo', curto: 'Por jogo', label: 'Armazenamento por jogo, original e versões', unit: 'GB', origem: 'calculado', better: 'down', format: 'dec1', icon: 'livro' },
  chamados: { id: 'chamados', curto: 'Imagem', label: 'Reclamações de imagem ruim por semana', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'atividade' },
  atraso: { id: 'atraso-ao-vivo', curto: 'Atraso', label: 'Atraso do ao vivo até a tela', unit: 's', origem: 'calculado', better: 'down', format: 'dec1', icon: 'relogio' },
  custoFinal: { id: 'custo-por-final', curto: 'Final', label: 'Custo de entrega por final', unit: 'R$', origem: 'ilustrativo', better: 'down', format: 'brl', icon: 'moedas' },
  replayFinal: { id: 'replay-da-final', curto: 'Replay da final', label: 'Do apito final ao replay da final no ar', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'voltar' },
  sinal: { id: 'sinal-caido', curto: 'Sinal', label: 'Transmissão para quando o 4G do campo cai', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'atividade' },
  semPagar: { id: 'sem-pagar', curto: 'Sem pagar', label: 'Pessoas assistindo sem pagar no pico', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'escudo' },
  acerto: { id: 'acerto-cdn', curto: 'Acerto', label: 'Acerto da CDN nos segmentos', unit: '%', origem: 'ilustrativo', better: 'up', format: 'int', icon: 'alvo' },
  origem: { id: 'pedidos-origem', curto: 'Origem', label: 'Pedidos de segmento ao servidor de origem por segundo', unit: '/s', origem: 'calculado', better: 'down', format: 'int', icon: 'globo' },
  contrato: { id: 'contrato-final', curto: 'Contrato', label: 'Proteção que o contrato da final exige', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'bandeira' },
} satisfies Record<string, MetricDef>;

const mv = metricasVideo;

export const envioQueRetoma = {
  id: 'envio-que-retoma',
  locale: 'pt-br',
  title: 'Envio que retoma',
  summary: 'A conexão caiu no meio: continuar de onde parou.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Mandar um arquivo de gigabytes por uma rede que cai, sem recomeçar do zero',
    'Escolher o tamanho de cada pedaço pela pior rede esperada',
    'Saber que o arquivo chegou inteiro, e limpar o que ficou pela metade',
  ],
  premises: [...premissasLiga],
  metrics: [mv.enviados, mv.tempoEnvio, mv.reenviado, mv.abandonadas],
  steps: [
    {
      id: 'zero',
      kind: 'problema',
      short: 'Volta a zero',
      title: '"Fica em 40% e volta para zero"',
      body: [
        'A **Liga Várzea** filma os 60 jogos do fim de semana. No fim de cada jogo, o voluntário pede ao App um link assinado de 3 h e manda o arquivo de 6 GB pelo 4G do campo, direto ao armazenamento de objetos.',
        'Segunda de manhã, só **3 dos 60 jogos** chegaram. Os voluntários dizem que o app "fica em 40% e volta para zero". A conta: 6.000 MB a ≈1 MB por segundo são 6.000 s, **100 min** sem nenhuma queda. Mas o 4G cai em média a cada 15 min, e cada queda recomeça o arquivo do começo.',
      ],
      diff: [{ op: '+', text: 'Envio direto do jogo inteiro, link assinado de 3 h' }],
      hud: { 'jogos-enviados': 5, 'tempo-de-envio': 11800, reenviado: 700, 'partes-abandonadas': 0 },
      hudTargets: { 'jogos-enviados': 97, 'tempo-de-envio': 110 },
      scene: {
        add: [
          { id: 'voluntario', kind: 'ator', label: 'Voluntário', col: 0, row: 1 },
          { id: 'celular', kind: 'cliente', label: 'Celular do voluntário', col: 1, row: 1, meta: '4G cai a cada 15 min' },
          { id: 'jogo', kind: 'video', label: 'Jogo', col: 1, row: 2, meta: '6 GB' },
          { id: 'app', kind: 'servico', label: 'App da Liga', col: 2, row: 0 },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 3, row: 0, parts: ['jogos'] },
          { id: 'armazem', kind: 'armazem', label: 'Armazenamento de objetos', col: 3, row: 2, meta: '3 de 60 jogos' },
        ],
        addLinks: [
          { id: 'voluntario-celular', from: 'voluntario', to: 'celular', dashed: true },
          { id: 'jogo-celular', from: 'jogo', to: 'celular', dashed: true },
          { id: 'celular-app', from: 'celular', to: 'app', label: 'pede link' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'celular-armazem', from: 'celular', to: 'armazem', label: 'envio direto' },
        ],
        trace: [
          { link: 'celular-app', kind: 'req', note: 'link de 3 h' },
          { link: 'celular-armazem', kind: 'req', note: '40%' },
          { link: 'celular-armazem', kind: 'falha', note: 'caiu: do zero' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/03-upload-direto-e-retomavel'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra do armazenamento de objetos?',
      prompt: 'O vídeo de 6 GB deve passar pelo servidor do App da Liga antes de ir ao armazenamento?',
      body: ['Uma pergunta do módulo 04, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'passar',
          label: 'Sim: o App recebe o vídeo, confere e repassa',
          consequence: 'Cada envio prende uma instância do App por 100 min, só para repassar bytes que ele nem lê. Com 60 jogos chegando no domingo à noite, o App para.',
          hud: {},
        },
        {
          id: 'direto',
          label: 'Não: o celular manda direto, com link assinado',
          consequence: 'Isso: o App só confere quem pede e assina o link; os bytes vão do celular ao armazenamento sem passar por ele.',
          hud: {},
        },
        {
          id: 'banco',
          label: 'Não: o App grava o vídeo numa coluna do banco, que tem cópia de segurança',
          consequence: 'Cada fim de semana somaria 360 GB ao banco, que nenhuma consulta procura, e a cópia noturna levaria horas.',
          hud: {},
        },
      ],
      recommended: 'direto',
      explanation: ['Envio direto com link assinado, como no álbum do módulo 04. O problema não é o caminho, é o tamanho: 100 min de envio numa rede que cai a cada 15.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'partes',
      kind: 'decisao',
      short: 'Partes',
      title: 'Como mandar 6 GB por uma rede que cai?',
      prompt: 'O jogo leva 100 min para subir, e o 4G cai em média a cada 15 min. Como o app manda o arquivo?',
      body: [
        'Premissa: as quedas vêm ao acaso. Para um pedaço que leva t minutos e recomeça do zero a cada queda, o tempo esperado é 15 × (e^(t ÷ 15) − 1) min. Lendo a fórmula: pedaço bem menor que o intervalo entre quedas quase não sofre; maior que ele, o tempo explode. O painel mostra quanto leva um jogo e quantos dados sobem à toa.',
      ],
      conceitos: [
        {
          id: 'envio-em-partes',
          termo: 'Envio em partes',
          texto: 'O arquivo é cortado em pedaços de tamanho fixo, mandados um a um (ou alguns ao mesmo tempo). O armazenamento de objetos guarda cada parte e junta tudo no fim, sem o servidor do App tocar nos bytes.',
        },
        {
          id: 'retomar-pelo-que-falta',
          termo: 'Retomar pelo que falta',
          texto: 'Quando a rede volta, o app pergunta ao armazenamento quais partes já chegaram e manda só as outras. Não confia na própria memória: o app pode ter sido fechado no meio.',
        },
      ],
      options: [
        {
          id: 'inteiro',
          label: 'O arquivo inteiro, de novo a cada queda, até passar',
          consequence: 'Para t = 100, são 15 × (e^6,7 − 1) ≈ 11.800 min, ≈8 dias por jogo, e ≈700 GB subidos à toa. Só passa quem tem rede estável: ≈5% dos jogos.',
          hud: {},
          scene: { update: [{ id: 'celular', state: 'falha', meta: 'tentativa 9' }] },
        },
        {
          id: 'pedacos',
          label: 'Pedaços de 16 MB; ao voltar, perguntar quais já chegaram',
          consequence: 'São 375 pedaços de 16 s. Cada um leva 15 × (e^0,018 − 1) ≈ 0,27 min: × 375 ≈ 101 min por jogo, quase o tempo sem quedas. Só ≈0,1 GB sobe de novo. E as partes dos envios que ninguém termina ficam guardadas: ≈310 GB em um ano.',
          hud: { 'jogos-enviados': 97, 'tempo-de-envio': 101, reenviado: 0.1, 'partes-abandonadas': 310 },
        },
        {
          id: 'giga',
          label: 'Pedaços de 1 GB, poucos pedidos; ao voltar, perguntar quais já chegaram',
          consequence: 'Cada pedaço leva 16,7 min, mais que os 15 entre quedas: ≈31 min esperados por pedaço, × 6 ≈ 183 min. Nesse tempo sobem ≈11 GB para entregar 6: ≈5 GB reenviados. O voluntário que espera 3 h no campo às vezes desiste, e as partes dos envios que ninguém termina ficam guardadas: ≈310 GB em um ano.',
          hud: { 'jogos-enviados': 95, 'tempo-de-envio': 183, reenviado: 5, 'partes-abandonadas': 310 },
          scene: { update: [{ id: 'celular', state: 'falha', meta: 'parte de 16,7 min' }] },
        },
      ],
      recommended: 'pedacos',
      explanation: [
        'No **envio em partes**, cada queda custa só a parte que estava subindo, não o arquivo. Com partes de 16 MB, uma queda perde no máximo 16 s de envio.',
        'Para **retomar pelo que falta**, o app pergunta ao armazenamento a lista de partes recebidas e manda as que faltam. Fechou o app, trocou de rede, reiniciou o celular: a resposta continua certa, porque quem guarda a lista é o armazenamento.',
      ],
      diff: [
        { op: '~', text: 'Jogo em 375 partes de 16 MB' },
        { op: '+', text: 'Ao reconectar: pergunta ao armazenamento o que chegou' },
      ],
      hud: { 'jogos-enviados': 97, 'tempo-de-envio': 101, reenviado: 0.1, 'partes-abandonadas': 310 },
      scene: {
        update: [
          { id: 'celular', meta: 'parte 201 de 375' },
          { id: 'armazem', meta: '200 partes recebidas' },
        ],
        trace: [
          { link: 'celular-armazem', kind: 'falha', note: 'caiu na 201' },
          { link: 'celular-armazem', kind: 'req', note: 'quais chegaram?' },
          { link: 'celular-armazem', kind: 'res', reverse: true, note: '1 a 200' },
          { link: 'celular-armazem', kind: 'req', note: 'parte 201' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/03-upload-direto-e-retomavel'],
      objetivo: 0,
    },
    {
      id: 'sessao',
      kind: 'solucao',
      short: 'Sessão',
      title: 'Quem lembra das partes, e como saber que chegou inteiro',
      body: [
        'Antes da primeira parte, o App abre uma **sessão de envio** no armazenamento e guarda o id dela no registro pendente do jogo, como no álbum do módulo 04. A sessão vale por dias: o voluntário pode fechar o app no campo e terminar em casa, no Wi-Fi.',
        'Cada parte sobe com um link assinado curto, que o App dá para aquela sessão, e com uma **soma de verificação**. O armazenamento recalcula e recusa a parte que chegou diferente. No fim, o app pede para juntar; o armazenamento confere a soma do arquivo inteiro e avisa o App. Quem diz "chegou" é esse aviso, não o app.',
      ],
      conceitos: [
        {
          id: 'sessao-de-envio',
          termo: 'Sessão de envio',
          texto: 'O envio em partes aberto no armazenamento, com um id. Guarda as partes recebidas até alguém pedir para juntar ou cancelar, e sobrevive ao app fechar.',
          formas: ['sessões de envio'],
        },
        {
          id: 'soma-de-verificacao',
          termo: 'Soma de verificação',
          texto: 'Um número calculado sobre os bytes de um pedaço. Se um único byte muda no caminho, o número muda; quem recebe recalcula e recusa o que não bate.',
          formas: ['somas de verificação'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Barra de progresso em 100% não é jogo recebido. O registro pendente só vira "recebido" com o aviso do armazenamento.' },
      diff: [
        { op: '+', text: 'Sessão de envio aberta pelo App; id no registro pendente' },
        { op: '+', text: 'Soma de verificação por parte e do arquivo inteiro' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'banco', parts: ['jogos', 'sessão de envio do jogo'] }],
        addLinks: [
          { id: 'app-armazem', from: 'app', to: 'armazem', label: 'abre sessão', dashed: true },
        ],
        trace: [
          { link: 'celular-app', kind: 'req', note: 'novo jogo' },
          { link: 'app-armazem', kind: 'req', note: 'abre sessão' },
          { link: 'app-banco', kind: 'req', note: 'pendente' },
          { link: 'celular-armazem', kind: 'req', note: 'parte + soma' },
          { link: 'app-armazem', kind: 'res', reverse: true, note: 'chegou inteiro' },
        ],
      },
      pratica: { text: 'Protocolos e serviços de envio em partes que retomam:', techs: ['S3 multipart upload', 'tus', 'GCS resumable upload'] },
      aprofundar: ['seguranca-por-design/07-seguranca-de-uploads'],
      objetivo: 2,
    },
    {
      id: 'tamanho',
      kind: 'tradeoff',
      short: 'Tamanho',
      title: 'Nem pequena, nem grande',
      body: [
        'Partes de 1 GB não chegam: cada uma leva mais que o intervalo entre quedas. Partes de 1 MB chegam, mas viram 6.000 pedidos por jogo; com ≈0,2 s de ida e volta cada, são ≈20 min a mais só de conversa.',
        'O **tamanho da parte** sai da pior rede esperada. Com 16 MB, uma parte leva ≈16 s a 8 Mbps; se o sinal cair para 2 Mbps, ≈64 s, ainda bem menos que os 15 min entre quedas.',
      ],
      conceitos: [
        {
          id: 'tamanho-da-parte',
          termo: 'Tamanho da parte',
          texto: 'Pequena demais vira milhares de pedidos; grande demais demora mais que o intervalo entre quedas e nunca chega. A regra: uma parte leva segundos na pior rede esperada.',
        },
      ],
      callout: { tone: 'ideia', text: 'Mandar 2 ou 3 partes ao mesmo tempo aproveita melhor a rede, mas não muda a regra: cada parte precisa caber entre duas quedas.' },
      diff: [{ op: '~', text: 'Parte de 16 MB: ≈16 s a 8 Mbps, ≈64 s a 2 Mbps' }],
      hud: {},
      scene: {
        update: [{ id: 'celular', meta: '16 MB ≈ 16 s' }],
        trace: [{ link: 'celular-armazem', kind: 'req', note: '16 s' }],
      },
      objetivo: 1,
    },
    {
      id: 'abandonado',
      kind: 'solucao',
      short: 'Abandonado',
      title: 'O envio que ninguém termina',
      body: [
        'Nem todo envio acaba. Um celular cai no rio, um voluntário desiste: ≈2 jogos por fim de semana param na metade, com ≈3 GB de partes cada. Ninguém pede para juntar, e o armazenamento guarda e cobra. Em um ano, 6 GB × 52 ≈ **310 GB** que nenhum replay usa.',
        'É o arquivo órfão do módulo 04, em pedaços. Uma regra de limpeza no armazenamento cancela toda sessão de envio com mais de **7 dias**, e o App marca o registro pendente como "não chegou" e avisa o voluntário.',
      ],
      conceitos: [
        {
          id: 'envio-abandonado',
          termo: 'Envio abandonado',
          texto: 'Partes que chegaram e nunca viraram arquivo. Ocupam espaço e custam como qualquer arquivo; uma regra de limpeza cancela as sessões velhas.',
          formas: ['envios abandonados'],
        },
      ],
      diff: [{ op: '+', text: 'Regra: sessão com mais de 7 dias é cancelada' }],
      hud: { 'partes-abandonadas': 6 },
      scene: {
        update: [{ id: 'armazem', meta: 'cancela sessão > 7 dias' }],
        trace: [{ link: 'app-armazem', kind: 'res', reverse: true, note: 'sessão cancelada' }],
      },
      aprofundar: ['componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um app de backup manda 3.000 fotos do celular pelo 4G do metrô, que cai a cada estação. Como mandar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'zip',
          label: 'Juntar as 3.000 fotos num pacote só e mandar de uma vez, sem pausa',
          consequence: 'Um pacote de gigabytes numa rede que cai a cada estação: volta ao zero toda vez, como o jogo inteiro.',
          hud: {},
        },
        {
          id: 'cada',
          label: 'Uma parte por foto, e perguntar ao servidor o que já chegou',
          consequence: 'Isso: cada foto leva segundos, a lista de recebidas fica no servidor, e a soma de cada uma recusa a foto cortada ao meio.',
          hud: {},
        },
        {
          id: 'memoria',
          label: 'Mandar uma a uma e anotar no próprio app qual foi a última enviada',
          consequence: 'Se o app fecha entre mandar e anotar, a anotação mente: a foto que subiu pela metade fica marcada como enviada.',
          hud: {},
        },
      ],
      recommended: 'cada',
      explanation: ['Partes que cabem entre duas quedas, a lista de recebidas guardada do lado de quem recebe e a soma de verificação para recusar o que chegou estragado.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'O que já chegou não sobe de novo',
      body: [
        'O **envio em partes** troca o arquivo de 100 min por 375 partes de 16 s, e **retomar pelo que falta** pergunta ao armazenamento o que chegou. O jogo leva ≈101 min, não ≈8 dias, e 97% chegam até segunda (os ≈2 jogos que faltam são os que ninguém termina).',
        'A **sessão de envio** vive no armazenamento, a **soma de verificação** recusa a parte estragada, o **tamanho da parte** sai da pior rede, e o **envio abandonado** some em 7 dias. A próxima lição recebe esse jogo e o transforma em replay.',
      ],
      callout: { tone: 'ideia', text: 'Para todo envio longo, pergunte: se a rede cair agora, quanto do que já subiu eu perco?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const processarEmEtapas = {
  id: 'processar-em-etapas',
  locale: 'pt-br',
  title: 'Processar em etapas',
  summary: 'Converter o vídeo em vários tamanhos sem travar o resto.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Desconfiar do arquivo enviado antes de abrir',
    'Recodificar um vídeo longo em pedaços paralelos, sem perder trabalho quando uma máquina some',
    'Pôr no ar o que já existe, e guardar o original para refazer tudo',
  ],
  premises: [
    ...premissasLiga,
    { id: 'P4', text: 'Recodificar as versões do replay custa 4 núcleo-s por segundo de vídeo: 4 × 7.200 = 28.800 núcleo-s (8 núcleo-h) por jogo; 60 jogos são 480 núcleo-h.' },
    { id: 'P5', text: 'Núcleo-hora: R$ 0,20 na capacidade comum, R$ 0,06 na interrompível, que o provedor toma de volta sem aviso, em média a cada 40 min (ilustrativo).' },
  ],
  metrics: [mv.ateReplay, mv.naoTerminam, mv.perdido, mv.custoRecodificar, mv.semInspecao],
  steps: [
    {
      id: 'terca',
      kind: 'problema',
      short: 'Terça',
      title: 'O replay de domingo sai na terça',
      body: [
        'Os jogos agora chegam. Um trabalhador recodifica cada um numa tarefa só: **28.800 núcleo-s** (um núcleo é uma unidade do processador; núcleo-s, um núcleo trabalhando 1 s), 1 h numa máquina de 8 núcleos. Para pagar R$ 0,06 por núcleo-hora em vez de R$ 0,20, a equipe passou para máquinas interrompíveis, que somem em média a cada 40 min. A tarefa recomeça do zero, e depois de 3 tentativas desiste.',
        'A chance de 1 h sem interrupção é e^(−60 ÷ 40) ≈ 22%. Desistem 0,78³ ≈ **47%** dos jogos; alguém os põe de volta na fila na segunda, e o replay sai na terça. Os que terminam levam em média ≈80 min. E um voluntário mandou por engano o backup do celular, 6 GB que não eram vídeo: um trabalhador passou 1 h tentando abrir.',
      ],
      diff: [{ op: '+', text: 'Uma tarefa por jogo, em máquina interrompível, 3 tentativas' }],
      hud: { 'ate-o-replay': 80, 'nao-terminam': 47, 'trabalho-perdido': 2, 'custo-recodificar': 36, 'sem-inspecao': 2 },
      hudTargets: { 'ate-o-replay': 20, 'nao-terminam': 0, 'trabalho-perdido': 0, 'sem-inspecao': 0 },
      scene: {
        add: [
          { id: 'app', kind: 'servico', label: 'App da Liga', col: 0, row: 1 },
          { id: 'fila', kind: 'fila', label: 'Fila de tarefas', col: 1, row: 1 },
          { id: 'trabalhador', kind: 'servico', label: 'Trabalhador', col: 2, row: 1, state: 'falha', meta: '8 núcleos interrompíveis' },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 3, row: 0, parts: ['jogos'] },
          { id: 'armazem', kind: 'armazem', label: 'Armazenamento de objetos', col: 3, row: 2 },
          { id: 'backup', kind: 'arquivo', label: 'Backup do celular', col: 2, row: 2, state: 'falha', meta: '6 GB, não é vídeo' },
        ],
        addLinks: [
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'app-fila', from: 'app', to: 'fila', label: 'recodificar jogo' },
          { id: 'fila-trabalhador', from: 'fila', to: 'trabalhador' },
          { id: 'trabalhador-armazem', from: 'trabalhador', to: 'armazem', label: 'lê e grava' },
          { id: 'backup-trabalhador', from: 'backup', to: 'trabalhador', label: 'travou 1 h', dashed: true },
        ],
        trace: [
          { link: 'app-fila', kind: 'fila', note: 'jogo inteiro' },
          { link: 'fila-trabalhador', kind: 'fila' },
          { link: 'trabalhador-armazem', kind: 'falha', note: 'sumiu aos 40 min' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/04-processamento-pos-upload'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra do envio que retoma?',
      prompt: 'A rede do campo caiu na parte 200 de 375. Quando volta, como o app sabe por onde seguir?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'anotacao',
          label: 'Pela anotação que o próprio app fez da última parte enviada',
          consequence: 'Se o app foi fechado no meio, ou a parte 200 subiu pela metade, a anotação mente.',
          hud: {},
        },
        {
          id: 'perguntar',
          label: 'Pergunta ao armazenamento quais partes chegaram',
          consequence: 'Isso: a lista de partes da sessão de envio fica no armazenamento, e vale mesmo que o app tenha sido fechado.',
          hud: {},
        },
        {
          id: 'parte-um',
          label: 'Recomeça da parte 1, porque a sessão pode ter perdido partes',
          consequence: 'A sessão não perde partes aceitas, e cada uma já foi conferida pela soma. Recomeçar joga fora 200 partes boas.',
          hud: {},
        },
      ],
      recommended: 'perguntar',
      explanation: ['Quem recebe guarda a lista do que chegou. Nesta lição, a mesma ideia vale para o trabalho: quem lembra o que já foi feito não pode ser a máquina que pode sumir.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'quarentena',
      kind: 'solucao',
      short: 'Quarentena',
      title: 'Desconfiar antes de abrir',
      body: [
        'O backup do celular chegou com nome de vídeo. Nada que o app declara prova o que o arquivo é, e um arquivo malformado de propósito pode atacar o programa que o abre.',
        'Por isso todo envio cai na **quarentena do arquivo**. Lá, um programa isolado o abre e confere pelo conteúdo: é vídeo, num formato da lista de permitidos, com até 3 h e 10 GB? Passa também por uma varredura de vírus. Só o aprovado vai para a fila de recodificar; o resto fica parado, e o voluntário recebe o motivo. Se o vídeo mostra algo proibido é outra pergunta, a moderação, fora desta lição.',
      ],
      conceitos: [
        {
          id: 'quarentena-do-arquivo',
          termo: 'Quarentena do arquivo',
          texto: 'Uma área separada do armazenamento onde cai todo envio. Ninguém de fora lê de lá e nada é publicado de lá; o arquivo só sai depois de inspecionado.',
        },
        {
          id: 'inspecao-antes-de-processar',
          termo: 'Inspecionar antes de processar',
          texto: 'Abrir o arquivo num lugar isolado e conferir pelo conteúdo, não pela extensão nem pelo tipo declarado: formato permitido, limites de duração e tamanho, varredura de vírus. Inspeção que falha ou não responde conta como recusa.',
        },
      ],
      callout: { tone: 'cuidado', text: 'A varredura caiu e não respondeu? O arquivo espera. "Na dúvida, deixa passar" é a porta que o atacante procura.' },
      diff: [
        { op: '+', text: 'Quarentena: todo envio cai numa área separada' },
        { op: '+', text: 'Inspeção isolada pelo conteúdo, com varredura' },
        { op: '-', text: 'Arquivo que não é vídeo chegando ao trabalhador' },
      ],
      hud: { 'sem-inspecao': 0 },
      scene: {
        remove: ['backup'],
        add: [
          { id: 'quarentena', kind: 'armazem', label: 'Quarentena', col: 1, row: 2, meta: 'ninguém de fora lê' },
          { id: 'inspecao', kind: 'servico', label: 'Inspeção', col: 2, row: 2, meta: 'isolada, sem rede', zona: 'Isolado' },
        ],
        removeLinks: ['app-fila'],
        addLinks: [
          { id: 'quarentena-inspecao', from: 'quarentena', to: 'inspecao', label: 'abre e confere' },
          { id: 'inspecao-app', from: 'inspecao', to: 'app', label: 'aprovado ou recusado' },
          { id: 'app-fila', from: 'app', to: 'fila', label: 'só aprovado' },
        ],
        trace: [
          { link: 'quarentena-inspecao', kind: 'req', note: 'backup.mp4' },
          { link: 'inspecao-app', kind: 'falha', note: 'não é vídeo' },
        ],
      },
      pratica: { text: 'Ferramentas comuns para ler o tipo real e varrer o arquivo:', techs: ['ffprobe', 'libmagic', 'ClamAV'] },
      aprofundar: ['seguranca-por-design/07-seguranca-de-uploads'],
      objetivo: 0,
    },
    {
      id: 'trechos',
      kind: 'decisao',
      short: 'Trechos',
      title: 'Como recodificar sem perder 1 h a cada interrupção?',
      prompt: 'Um jogo aprovado custa 28.800 núcleo-s. As máquinas baratas somem a cada 40 min, em média. Como processar?',
      body: [
        'O painel mostra quanto leva do fim do envio ao replay, quantos jogos desistem, o que se perde quando a máquina some e quanto custa recodificar os 60 jogos.',
      ],
      conceitos: [
        {
          id: 'dividir-em-trechos',
          termo: 'Dividir em trechos',
          texto: 'Cortar o vídeo em pedaços de poucos minutos, em quadros onde o vídeo pode começar sozinho. Cada trecho é uma tarefa na fila; os trechos são recodificados em paralelo e juntados no fim.',
        },
        {
          id: 'execucao-duravel',
          termo: 'Execução durável',
          texto: 'Um coordenador chama as etapas na ordem e anota cada uma concluída num registro que sobrevive à máquina. Se a máquina some, outra continua da última etapa anotada; um trecho que falha é refeito sozinho.',
        },
      ],
      options: [
        {
          id: 'maior',
          label: 'Uma máquina comum de 64 núcleos, com a tarefa única',
          consequence: 'A tarefa única não usa bem tantos núcleos: ≈25 min por jogo, 64 × 25 ÷ 60 ≈ 27 núcleo-h em vez de 8. Os 60 jogos custam 1.600 × R$ 0,20 = R$ 320.',
          hud: { 'ate-o-replay': 25, 'nao-terminam': 0, 'trabalho-perdido': 1, 'custo-recodificar': 320 },
          scene: { update: [{ id: 'trabalhador', state: 'ok', meta: '64 núcleos comuns' }] },
        },
        {
          id: 'pedacos',
          label: 'Cortar o jogo em 60 tarefas de 2 min de vídeo e anotar cada etapa feita',
          consequence: '60 trechos de 480 núcleo-s, 8 min cada, em paralelo. ≈1 em 5 é interrompido (1 − e^(−8/40) ≈ 18%) e refeito, e o trecho mais lento decide: ≈20 min, e ≈R$ 32 nos 60 jogos.',
          hud: { 'ate-o-replay': 20, 'nao-terminam': 0, 'trabalho-perdido': 0, 'custo-recodificar': 32 },
        },
        {
          id: 'dez',
          label: 'Manter a tarefa única na máquina barata e subir o limite para 10 tentativas',
          consequence: 'Desistem 0,78¹⁰ ≈ 8%, mas os que terminam levam em média ≈120 min, e no total, com as perdidas, são ≈1.030 núcleo-h: ≈R$ 62.',
          hud: { 'ate-o-replay': 120, 'nao-terminam': 8, 'trabalho-perdido': 2, 'custo-recodificar': 62 },
          scene: { update: [{ id: 'trabalhador', meta: 'tentativa 4 de 10' }] },
        },
      ],
      recommended: 'pedacos',
      explanation: [
        'Ao **dividir em trechos**, o jogo vira 60 tarefas de 2 min de vídeo. Com 60 núcleos ao mesmo tempo: ≈2 min para inspecionar e cortar, 8 min por trecho, e ≈1 min para juntar. Mas o replay só sai quando todos terminam, e o trecho mais lento decide: com 60 trechos, algum é interrompido e refeito, e o mais lento leva ≈18 min. No total, ≈20 min. A máquina comum de 8 núcleos, sem trechos, levaria 1 h por R$ 96: a recomendada sai ≈3 vezes mais rápida e ≈3 vezes mais barata. Quando a fila cresce, a Liga pede mais máquinas; os 60 jogos somam os mesmos 480 núcleo-h, × 1,1 dos refeitos × R$ 0,06 ≈ R$ 32.',
        'A **execução durável** anota cada etapa (inspecionar, cortar, cada trecho, juntar, publicar). A máquina sumiu? Perde-se um trecho, não o jogo.',
      ],
      diff: [
        { op: '+', text: 'Jogo em 60 trechos de 2 min, recodificados em paralelo' },
        { op: '+', text: 'Fluxo do jogo anota cada etapa no banco' },
      ],
      hud: { 'ate-o-replay': 20, 'nao-terminam': 0, 'trabalho-perdido': 0, 'custo-recodificar': 32 },
      scene: {
        add: [{ id: 'fluxo', kind: 'servico', label: 'Fluxo do jogo', col: 1, row: 0, meta: 'trecho 37 de 60' }],
        update: [{ id: 'trabalhador', label: 'Trabalhadores', state: 'ok', meta: '60 núcleos' }],
        removeLinks: ['app-fila'],
        addLinks: [
          { id: 'app-fluxo', from: 'app', to: 'fluxo', label: 'jogo aprovado' },
          { id: 'fluxo-fila', from: 'fluxo', to: 'fila', label: '60 trechos' },
          { id: 'fluxo-banco', from: 'fluxo', to: 'banco', label: 'anota etapa' },
        ],
        trace: [
          { link: 'fluxo-fila', kind: 'fila', note: 'trecho 37' },
          { link: 'fila-trabalhador', kind: 'falha', note: 'sumiu' },
          { link: 'fluxo-banco', kind: 'req', note: 'refaz só o 37' },
        ],
      },
      pratica: { text: 'Ferramentas de execução durável:', techs: ['Temporal', 'AWS Step Functions'] },
      aprofundar: ['mensageria-e-processamento-assincrono/15-workflows-de-longa-duracao-e-execucao-duravel', 'dominios-especializados/05-midia-e-streaming-de-audio-e-video'],
      objetivo: 1,
    },
    {
      id: 'estagios',
      kind: 'solucao',
      short: 'Estágios',
      title: 'O que fica pronto primeiro vai ao ar',
      body: [
        'O replay tem duas versões: a **leve**, em 360p a 0,6 Mbps, para celular com sinal fraco, e a de **720p**, a 2,5 Mbps. A leve tem 1/4 dos pixels do 720p e custa ≈1/5 do trabalho: ≈1,6 min por trecho. O fluxo a faz primeiro, e em ≈5 min o replay entra no ar; a de 720p chega em ≈20.',
        'O jogo tem uma máquina de estados: recebido, inspecionado, leve no ar, completo. Cada mudança só acontece quando o fluxo anota que o arquivo prometido existe.',
      ],
      conceitos: [
        {
          id: 'publicar-em-estagios',
          termo: 'Publicar em estágios',
          texto: 'A versão mais barata de fazer sai primeiro e já vai ao ar; as outras chegam depois. O estado do vídeo diz o que existe, e a tela nunca aponta para o que ainda não ficou pronto.',
        },
      ],
      diff: [
        { op: '+', text: 'Versão leve (360p) primeiro; 720p depois' },
        { op: '~', text: 'Estados: recebido, inspecionado, leve no ar, completo' },
      ],
      hud: { 'ate-o-replay': 5 },
      scene: {
        update: [
          { id: 'fluxo', meta: 'leve no ar · 720p em 20 min' },
          { id: 'banco', parts: ['jogos: estado', 'etapas do fluxo'] },
        ],
        trace: [
          { link: 'trabalhador-armazem', kind: 'req', note: 'leve pronta' },
          { link: 'fluxo-banco', kind: 'req', note: 'leve no ar' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/04-processamento-pos-upload'],
      objetivo: 2,
    },
    {
      id: 'original',
      kind: 'tradeoff',
      short: 'Original',
      title: 'Guardar o que veio do campo',
      body: [
        'Ano que vem a Liga vai querer recodificar de outro jeito, ou cortar os gols desta temporada. As versões se refazem; o que veio do campo, não. Por isso o **original imutável**: nunca é sobrescrito nem editado.',
        'O preço: 6 GB × 60 = 360 GB por fim de semana, ≈19 TB por ano, que quase ninguém lê. Depois de 30 dias, o original vai para um armazenamento mais barato e mais lento de ler.',
      ],
      conceitos: [
        {
          id: 'original-imutavel',
          termo: 'Original imutável',
          texto: 'O arquivo enviado fica guardado como chegou, sem nunca ser sobrescrito. Tudo o que deriva dele (versões, trechos) se refaz a partir dele.',
        },
      ],
      callout: { tone: 'ideia', text: 'Se o fluxo pode refazer uma versão, ela é descartável. O original não: é a fonte de todas.' },
      diff: [{ op: '+', text: 'Original nunca sobrescrito; mais barato após 30 dias' }],
      hud: {},
      scene: {
        update: [{ id: 'armazem', meta: 'originais + versões' }],
        trace: [{ link: 'trabalhador-armazem', kind: 'req', note: 'lê o original' }],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma gráfica on-line recebe PDFs de 500 páginas para imprimir livros e precisa preparar cada página. Como processar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'confiar',
          label: 'Abrir o PDF direto no servidor de impressão, em blocos de 50 páginas em paralelo',
          consequence: 'Os blocos salvam o tempo e uma falha refaz só o bloco, mas um PDF malformado ataca o servidor que o abre.',
          hud: {},
        },
        {
          id: 'blocos',
          label: 'Conferir o arquivo num lugar isolado e preparar em blocos, cada etapa anotada',
          consequence: 'Isso: quarentena e inspeção pelo conteúdo, blocos com etapas anotadas, e o cliente aprova a capa enquanto o resto termina.',
          hud: {},
        },
        {
          id: 'extensao',
          label: 'Conferir pelo conteúdo e preparar tudo de uma vez numa máquina maior',
          consequence: 'A conferência para o arquivo perigoso, mas a máquina maior ainda perde as 480 páginas feitas se cair na 481.',
          hud: {},
        },
      ],
      recommended: 'blocos',
      explanation: ['Desconfiar pelo conteúdo, num lugar isolado; dividir em blocos com etapas anotadas; publicar primeiro o que fica pronto primeiro.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Desconfiar, dividir e anotar',
      body: [
        'A **quarentena do arquivo** e **inspecionar antes de processar** pararam o backup na porta. **Dividir em trechos** e a **execução durável** levaram o replay de ≈80 min, com 47% de desistências, a ≈20, e uma máquina que some custa um trecho, não o jogo.',
        '**Publicar em estágios** põe a versão leve no ar em ≈5 min, e o **original imutável** guarda a fonte de tudo. A próxima lição trata de quem assiste: o torcedor no ônibus vê a bolinha girando.',
      ],
      callout: { tone: 'ideia', text: 'Para todo trabalho longo, pergunte: se a máquina sumir agora, quanto eu refaço?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const videoQueSeAdaptaARede = {
  id: 'video-que-se-adapta-a-rede',
  locale: 'pt-br',
  title: 'Vídeo que se adapta à rede',
  summary: 'Qualidade sobe e desce conforme a conexão.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Entregar o vídeo em pedaços curtos que qualquer CDN guarda',
    'Deixar o aparelho escolher a qualidade que a rede aguenta, pedaço a pedaço',
    'Medir o que afasta quem assiste: tempo travado e tempo até começar',
  ],
  premises: [
    ...premissasLiga,
    { id: 'P4', text: 'O replay tem duas versões inteiras: a leve (360p, 0,6 Mbps) e a de 720p (2,5 Mbps). O app toca a de 720p.' },
    { id: 'P5', text: 'No ônibus, o 4G do torcedor varia de 0,5 a 6 Mbps, ≈2 Mbps na média.' },
  ],
  metrics: [mv.travamento, mv.ateComecar, mv.armazenamento, mv.chamados],
  steps: [
    {
      id: 'bolinha',
      kind: 'problema',
      short: 'Bolinha',
      title: 'A bolinha girando no ônibus',
      body: [
        'O replay sai em ≈5 min. O torcedor abre no ônibus, e o app baixa o arquivo de 720p, de 2,5 Mbps, do começo ao fim. O 4G dele fica em ≈2 Mbps na média: sempre que cai abaixo de 2,5, o vídeo para e a bolinha gira.',
        'O suporte mede a **razão de travamento**: **8%** do tempo assistido é tempo parado, ≈10 s a cada 2 min. E a primeira imagem leva ≈6 s para aparecer.',
      ],
      conceitos: [
        {
          id: 'razao-de-travamento',
          termo: 'Razão de travamento',
          texto: 'Tempo parado esperando dados dividido pelo tempo assistido. Junto com o tempo até começar, é o número que mais faz alguém desistir de assistir.',
        },
      ],
      diff: [{ op: '+', text: 'App toca o arquivo de 720p inteiro, a 2,5 Mbps' }],
      hud: { travamento: 8, 'ate-comecar': 6, 'armazenamento-por-jogo': 8.8, chamados: 10 },
      hudTargets: { travamento: 1, 'ate-comecar': 2 },
      scene: {
        add: [
          { id: 'torcedor', kind: 'ator', label: 'Torcedor', col: 0, row: 1 },
          { id: 'celular', kind: 'cliente', label: 'Celular do torcedor', col: 1, row: 1, state: 'falha', meta: '4G de 0,5 a 6 Mbps' },
          { id: 'app', kind: 'servico', label: 'App da Liga', col: 2, row: 0 },
          { id: 'cdn', kind: 'cache', label: 'CDN', col: 2, row: 2 },
          { id: 'armazem', kind: 'armazem', label: 'Armazenamento de objetos', col: 3, row: 2, meta: '8,8 GB por jogo' },
          { id: 'replay', kind: 'video', label: 'Replay 720p', col: 4, row: 2, meta: '2,5 Mbps, arquivo único' },
        ],
        addLinks: [
          { id: 'torcedor-celular', from: 'torcedor', to: 'celular', dashed: true },
          { id: 'celular-app', from: 'celular', to: 'app', label: 'qual replay?' },
          { id: 'celular-cdn', from: 'celular', to: 'cdn', label: 'vídeo' },
          { id: 'cdn-armazem', from: 'cdn', to: 'armazem', label: 'na falta', dashed: true },
          { id: 'replay-armazem', from: 'replay', to: 'armazem', dashed: true },
        ],
        trace: [
          { link: 'celular-cdn', kind: 'req', note: '720p' },
          { link: 'celular-cdn', kind: 'falha', reverse: true, note: 'rede a 1,2 Mbps' },
        ],
      },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra de processar em etapas?',
      prompt: 'O replay entrou no ar só com a versão leve; a de 720p chega ≈15 min depois. Está errado?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'errado',
          label: 'Sim: o replay só devia aparecer com todas as versões prontas',
          consequence: 'O torcedor esperaria ≈20 min por um replay que podia ver em ≈5, só porque a versão que ele talvez nem use ainda não saiu.',
          hud: {},
        },
        {
          id: 'estagios',
          label: 'Não: é o que já existe, e o estado do jogo diz isso',
          consequence: 'Isso: publicar em estágios. O estado diz "leve no ar", e a tela não promete o 720p antes de ele existir.',
          hud: {},
        },
        {
          id: 'link',
          label: 'Não, desde que a tela já mostre o botão do 720p',
          consequence: 'O botão aponta para um arquivo que ainda não existe: quem toca nele nos próximos ≈15 min vê erro.',
          hud: {},
        },
      ],
      recommended: 'estagios',
      explanation: ['Publicar em estágios, com o estado dizendo o que existe. Nesta lição, as versões passam a ser muitas, e quem escolhe entre elas muda de lugar.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'escada',
      kind: 'decisao',
      short: 'Escada',
      title: 'Como entregar um vídeo para uma rede que oscila?',
      prompt: 'A rede do ônibus vai de 0,5 a 6 Mbps, e o app toca sempre a de 720p. Como entregar?',
      body: [
        'O painel mostra o tempo travado, quantas reclamações de imagem ruim chegam por semana e quanto cada jogo ocupa no armazenamento, original e versões.',
      ],
      conceitos: [
        {
          id: 'segmento-de-video',
          termo: 'Segmento de vídeo',
          texto: 'Cada versão do vídeo cortada em arquivos curtos, de 2 a 6 s, com nome fixo. A CDN guarda cada um como qualquer arquivo, e o aparelho pode trocar de versão de um segmento para o próximo.',
          formas: ['segmentos de vídeo'],
        },
        {
          id: 'escada-de-qualidades',
          termo: 'Escada de qualidades',
          texto: 'As versões do mesmo vídeo em taxas crescentes, cada degrau ≈1,5 a 1,7 vez o anterior. Do degrau mais baixo, que toca em rede ruim, ao mais alto, para a TV no Wi-Fi.',
          formas: ['escadas de qualidades'],
        },
      ],
      options: [
        {
          id: 'um-mega',
          label: 'Trocar o 720p por um arquivo de 1 Mbps, que cabe na rede do ônibus',
          consequence: 'Trava ≈1%, mas quem assiste em casa, no Wi-Fi ou na TV, vê a imagem borrada: as reclamações de imagem vão de 10 para ≈80 por semana.',
          hud: { travamento: 1, chamados: 80, 'armazenamento-por-jogo': 7.4 },
          scene: { update: [{ id: 'replay', label: 'Replay 1 Mbps', meta: 'borrado na TV' }] },
        },
        {
          id: 'pedacos',
          label: 'Arquivos de 6 s em 6 taxas, e o app troca de taxa a cada arquivo',
          consequence: 'Cada arquivo vem na maior taxa que a rede aguenta naquele momento. Trava ≈0,5%, e quem está no Wi-Fi vê a de 4 Mbps.',
          hud: { travamento: 0.5, 'armazenamento-por-jogo': 15 },
        },
        {
          id: 'menu',
          label: 'Gerar 6 versões inteiras e pôr um botão para o torcedor escolher a qualidade',
          consequence: 'Quase todo mundo escolhe a mais alta e não volta ao menu quando o ônibus entra no túnel. Trava ≈6%.',
          hud: { travamento: 6, 'armazenamento-por-jogo': 15 },
          scene: { update: [{ id: 'celular', meta: 'escolheu 4 Mbps' }] },
        },
      ],
      recommended: 'pedacos',
      explanation: [
        'Cada **segmento de vídeo** tem 6 s: 7.200 ÷ 6 = 1.200 por versão, 7.200 arquivos por jogo. A **escada de qualidades** tem 6 degraus: 0,4, 0,6, 1,0, 1,5, 2,5 e 4,0 Mbps; a leve e a de 720p da lição anterior viram dois deles.',
        'O armazenamento cresce: 10 Mbps somando os degraus × 7.200 s ÷ 8 = 9.000 MB, mais os 6 GB do original: 15 GB por jogo. São 900 GB por fim de semana, ≈47 TB por ano.',
      ],
      diff: [
        { op: '+', text: '6 versões, de 0,4 a 4 Mbps, em segmentos de 6 s' },
        { op: '-', text: 'Arquivo único de 720p' },
      ],
      hud: { travamento: 0.5, 'armazenamento-por-jogo': 15 },
      scene: {
        update: [
          { id: 'replay', label: 'Segmentos', meta: '6 versões × 1.200' },
          { id: 'armazem', meta: '15 GB por jogo' },
          { id: 'celular', state: 'ok' },
        ],
        trace: [
          { link: 'celular-cdn', kind: 'req', note: 'seg 41 · 2,5 Mbps' },
          { link: 'celular-cdn', kind: 'hit', reverse: true },
          { link: 'celular-cdn', kind: 'req', note: 'seg 42 · 1,0 Mbps' },
          { link: 'celular-cdn', kind: 'hit', reverse: true },
        ],
      },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video', 'escalabilidade-e-performance/22-cdn'],
      objetivo: 0,
    },
    {
      id: 'manifesto',
      kind: 'solucao',
      short: 'Manifesto',
      title: 'Quem decide é o aparelho',
      body: [
        'Antes do primeiro segmento, o app baixa o **manifesto do vídeo**: um arquivo pequeno com as 6 versões, a taxa de cada uma e o endereço dos segmentos de cada versão, em ordem.',
        'Daí em diante, **o player escolhe a qualidade**. A cada segmento, ele mede quanto a rede entregou e quanto vídeo tem guardado, e sobe ou desce um degrau. O servidor não sabe da rede do ônibus; o aparelho sabe, a cada 6 s.',
      ],
      conceitos: [
        {
          id: 'manifesto-do-video',
          termo: 'Manifesto do vídeo',
          texto: 'Um arquivo pequeno que lista as versões do vídeo, com a taxa de cada uma, e os segmentos de cada versão em ordem. O player o baixa primeiro.',
          formas: ['manifestos do vídeo'],
        },
        {
          id: 'adaptacao-no-player',
          termo: 'O player escolhe a qualidade',
          texto: 'A cada segmento, o player do aparelho mede a rede e o que tem guardado, e pede o próximo segmento num degrau acima ou abaixo. Quem decide é o aparelho, não o servidor.',
        },
      ],
      diff: [
        { op: '+', text: 'Manifesto do vídeo: versões e segmentos' },
        { op: '~', text: 'O player mede a rede e troca de degrau' },
      ],
      hud: {},
      scene: {
        add: [{ id: 'manifesto', kind: 'arquivo', label: 'Manifesto', col: 4, row: 1, meta: '6 versões' }],
        addLinks: [{ id: 'manifesto-armazem', from: 'manifesto', to: 'armazem', dashed: true }],
        trace: [
          { link: 'celular-cdn', kind: 'req', note: 'manifesto' },
          { link: 'celular-cdn', kind: 'hit', reverse: true, note: '6 versões' },
          { link: 'celular-cdn', kind: 'req', note: 'seg 1 · 1,0 Mbps' },
        ],
      },
      pratica: { text: 'Os dois formatos de manifesto e segmento mais usados:', techs: ['HLS', 'DASH'] },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video'],
      objetivo: 1,
    },
    {
      id: 'buffer',
      kind: 'tradeoff',
      short: 'Buffer',
      title: 'Guardar à frente, começar por baixo',
      body: [
        'O **buffer do player** são os segundos já baixados e ainda não vistos. Com 3 segmentos guardados, 18 s, o túnel de 10 s não aparece na tela. Para começar rápido, o player pede o primeiro segmento no degrau de 0,4 Mbps e sobe depois: a primeira imagem cai de ≈6 s para ≈2 s.',
        'O preço da escada: 15 GB por jogo em vez de 8,8, e o triplo de trabalho para recodificar, ≈12 núcleo-s por segundo de vídeo em vez de 4: os degraus de cima têm mais pixels e pesam mais. Com o triplo de máquinas, o replay sai no mesmo tempo, por ≈R$ 96 por fim de semana em vez de R$ 32.',
      ],
      conceitos: [
        {
          id: 'buffer-do-player',
          termo: 'Buffer do player',
          texto: 'Os segundos de vídeo já baixados e ainda não vistos. Cheio, esconde uma queda de rede; vazio, a imagem para.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Buffer grande esconde a rede ruim, mas atrasa: o que está guardado é passado. No replay não importa; no ao vivo, importa.' },
      diff: [
        { op: '+', text: 'Buffer de 3 segmentos (18 s)' },
        { op: '~', text: 'Começa no degrau de 0,4 Mbps e sobe' },
      ],
      hud: { 'ate-comecar': 2 },
      scene: {
        update: [{ id: 'celular', meta: 'buffer 18 s' }],
        trace: [
          { link: 'celular-cdn', kind: 'req', note: 'seg 1 · 0,4 Mbps' },
          { link: 'celular-cdn', kind: 'hit', reverse: true, note: 'toca em 2 s' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/22-cdn'],
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um app de música toca no metrô, onde a rede some por 20 s entre estações. Como evitar o silêncio?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'baixa',
          label: 'Tocar só na qualidade mais baixa',
          consequence: 'Quem ouve no fone bom, em casa, ouve chiado o tempo todo, por causa de 20 s no metrô.',
          hud: {},
        },
        {
          id: 'pedacos',
          label: 'Trechos curtos em várias qualidades, 30 s guardados à frente',
          consequence: 'Isso: o aparelho troca de qualidade pela rede e o que está guardado cobre o túnel. Em casa, toca a mais alta.',
          hud: {},
        },
        {
          id: 'inteira',
          label: 'Baixar a música inteira na mais alta qualidade antes de tocar',
          consequence: 'Funciona no Wi-Fi. No metrô, a música demora a começar, e a próxima pode nem chegar antes de o túnel vir.',
          hud: {},
        },
      ],
      recommended: 'pedacos',
      explanation: ['Segmentos em vários degraus, o aparelho escolhendo pela rede, e um buffer maior que o pior buraco da rede.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'A rede decide, segmento a segmento',
      body: [
        'O **segmento de vídeo** e a **escada de qualidades** levaram a **razão de travamento** de 8% para ≈0,5%, sem borrar a imagem de quem está em casa. O **manifesto do vídeo** lista os degraus, e **o player escolhe a qualidade** a cada 6 s.',
        'O **buffer do player** cobre o túnel e, começando por baixo, a imagem aparece em ≈2 s. A próxima lição põe a final ao vivo, onde esse mesmo buffer vira atraso.',
      ],
      callout: { tone: 'ideia', text: 'Quem sabe da rede é o aparelho. O servidor oferece os degraus; o aparelho escolhe.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const aoVivoEGravado = {
  id: 'ao-vivo-e-gravado',
  locale: 'pt-br',
  title: 'Ao vivo e gravado',
  summary: 'O que muda quando o atraso precisa ser de segundos.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Somar o atraso do ao vivo parcela por parcela e escolher quanto aceitar',
    'Saber quando vale o tempo real de verdade, e quanto ele custa',
    'Não deixar a transmissão cair com o 4G, e ter o replay pronto no apito final',
  ],
  premises: [
    ...premissasLiga,
    { id: 'P4', text: 'Na final, 5.000 pessoas assistem ao mesmo tempo, a ≈1,5 Mbps em média, durante 2 h. É o pico do domingo à noite.' },
    { id: 'P5', text: 'A CDN cobra R$ 0,25 por GB entregue (ilustrativo).' },
  ],
  metrics: [mv.atraso, mv.custoFinal, mv.travamento, mv.replayFinal, mv.sinal],
  steps: [
    {
      id: 'gol',
      kind: 'problema',
      short: 'Gol',
      title: 'O vizinho gritou gol antes',
      body: [
        'A final passa ao vivo como o replay: o celular do campo manda o sinal para a entrada ao vivo da Liga, que recodifica na hora nos 6 degraus e corta segmentos de 6 s. O vizinho que está no campo grita gol **27 s** antes de a torcida ver no celular.',
        'E cada queda do 4G do campo, a cada ≈15 min, apaga aqueles segundos (≈5 s por queda): a torcida perde o lance ou vê a imagem pular. O replay da final só sai ≈106 min depois do apito: o voluntário manda o jogo em partes depois que ele acaba (≈101 min), e o fluxo publica a versão leve (≈5 min).',
      ],
      diff: [{ op: '+', text: 'Final ao vivo com segmentos de 6 s' }],
      hud: { 'atraso-ao-vivo': 27, 'custo-por-final': 1690, travamento: 0.5, 'replay-da-final': 106, 'sinal-caido': 2 },
      hudTargets: { 'atraso-ao-vivo': 5, 'replay-da-final': 1, 'sinal-caido': 0 },
      scene: {
        add: [
          { id: 'vizinho', kind: 'ator', label: 'Vizinho no campo', col: 0, row: 0, meta: 'gol!' },
          { id: 'campo', kind: 'cliente', label: 'Celular do campo', col: 0, row: 1, state: 'falha', meta: '4G cai a cada 15 min' },
          { id: 'entrada', kind: 'servico', label: 'Entrada ao vivo', col: 1, row: 1, meta: 'recodifica na hora' },
          { id: 'armazem', kind: 'armazem', label: 'Armazenamento de objetos', col: 2, row: 2 },
          { id: 'cdn', kind: 'cache', label: 'CDN', col: 3, row: 1 },
          { id: 'torcida', kind: 'pessoas', label: 'Torcida', col: 4, row: 1, meta: '5.000 · 27 s depois' },
        ],
        addLinks: [
          { id: 'campo-entrada', from: 'campo', to: 'entrada', label: 'sinal' },
          { id: 'entrada-armazem', from: 'entrada', to: 'armazem', label: 'segmentos de 6 s' },
          { id: 'cdn-armazem', from: 'cdn', to: 'armazem', label: 'na falta', dashed: true },
          { id: 'torcida-cdn', from: 'torcida', to: 'cdn' },
        ],
        trace: [
          { link: 'campo-entrada', kind: 'req', note: 'gol' },
          { link: 'entrada-armazem', kind: 'req', note: 'segmento fecha' },
          { link: 'cdn-armazem', kind: 'req', reverse: true },
          { link: 'torcida-cdn', kind: 'res', reverse: true, note: '27 s depois' },
        ],
      },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra do buffer do player?',
      prompt: 'Num replay, o torcedor tem 3 segmentos de 6 s no buffer e a rede cai por 10 s. A imagem trava?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'trava',
          label: 'Sim: sem rede, não chega segmento',
          consequence: 'Não chega segmento novo, mas o player toca os que já guardou. Só trava se a queda passar do que está guardado.',
          hud: {},
        },
        {
          id: 'cobre',
          label: 'Não: os 18 s guardados cobrem a queda',
          consequence: 'Isso: 3 × 6 = 18 s guardados, mais que os 10 s sem rede. Quando a rede volta, o player enche o buffer de novo.',
          hud: {},
        },
        {
          id: 'desce',
          label: 'Não, porque o player desce para o degrau mais baixo da escada',
          consequence: 'Descer de degrau ajuda com rede lenta, não com rede nenhuma: sem rede, nem o degrau de 0,4 Mbps chega.',
          hud: {},
        },
      ],
      recommended: 'cobre',
      explanation: ['O buffer cobre a queda. Guarde a outra face: os 18 s guardados são 18 s de passado. No ao vivo, eles viram atraso.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'atraso',
      kind: 'decisao',
      short: 'Atraso',
      title: 'Quanto atraso aceitar?',
      prompt: 'O gol aparece 27 s depois. Para a final, o que fazer?',
      body: [
        'O painel mostra o atraso até a tela, o custo de entrega da final e o tempo travado de quem assiste. Hoje: 5.000 × 1,5 Mbps × 7.200 s ÷ 8 = 6.750 GB; × R$ 0,25 ≈ R$ 1.690 por final.',
      ],
      conceitos: [
        {
          id: 'orcamento-de-atraso',
          termo: 'Orçamento de atraso',
          texto: 'O atraso do ao vivo é uma soma: recodificar, esperar o segmento fechar, a CDN e o buffer do player. Cada parcela se escolhe, e cada uma custa algo.',
        },
        {
          id: 'baixa-latencia-por-partes',
          termo: 'Ao vivo de baixa latência por partes',
          texto: 'Segmentos de 2 s entregues em pedaços de ≈0,5 s, que o player toca antes de o segmento fechar. Continua passando pela CDN, com mais pedidos.',
          formas: ['baixa latência por partes'],
        },
      ],
      options: [
        {
          id: 'um-segmento',
          label: 'Segmentos de 6 s e só 1 guardado no player',
          consequence: 'Cai para 2 + 6 + 1 + 6 = 15 s, mas 6 s guardados não cobrem o ônibus: o tempo travado vai de 0,5% para ≈4%.',
          hud: { 'atraso-ao-vivo': 15, travamento: 4 },
          scene: { update: [{ id: 'torcida', meta: '5.000 · 15 s, travando' }] },
        },
        {
          id: 'partes',
          label: 'Segmentos de 2 s, que o app recebe e toca de 0,5 em 0,5 s',
          consequence: 'O atraso cai para ≈5 s, pela mesma CDN. São mais pedidos: ≈R$ 2.030 por final. E ≈1,5 s guardados escondem menos: o tempo travado sobe para ≈2,5%.',
          hud: { 'atraso-ao-vivo': 5, 'custo-por-final': 2030, travamento: 2.5 },
        },
        {
          id: 'conexao',
          label: 'Uma conexão do servidor com cada torcedor, sem passar pela CDN',
          consequence: 'O atraso cai para ≈0,3 s, mas cada torcedor ocupa o servidor: ≈R$ 5.070 por final, e acima de ≈2.000 ao mesmo tempo é preciso mais máquinas. Quase sem nada guardado, cada oscilação da rede aparece: ≈3% travado.',
          hud: { 'atraso-ao-vivo': 0.3, 'custo-por-final': 5070, travamento: 3 },
          scene: { update: [{ id: 'entrada', state: 'sobrecarga', meta: 'uma conexão por torcedor' }] },
        },
      ],
      recommended: 'partes',
      explanation: [
        'O **orçamento de atraso** de hoje: subir do campo e recodificar ≈2 s, esperar o segmento de 6 s fechar, ≈1 s na CDN e 3 segmentos no buffer, 18 s: 2 + 6 + 1 + 18 = 27 s.',
        'No **ao vivo de baixa latência por partes**, o segmento tem 2 s e sai em pedaços de ≈0,5 s: 2 + 0,5 + 1 + ≈1,5 de buffer ≈ 5 s. Mais pedidos à CDN custam ≈20% a mais: R$ 1.690 × 1,2 ≈ R$ 2.030.',
        'Por que trava menos que guardar um segmento de 6 s, com menos guardado: com pedaços de 0,5 s, o player desce de degrau em meio segundo; com 6 s, só no próximo segmento. Mas uma queda total da rede maior que 1,5 s trava: ≈2,5%, contra 0,5% com os 18 s do replay.',
      ],
      diff: [
        { op: '~', text: 'Ao vivo: segmentos de 2 s em pedaços de 0,5 s' },
        { op: '~', text: 'Buffer do ao vivo: ≈1,5 s' },
      ],
      hud: { 'atraso-ao-vivo': 5, 'custo-por-final': 2030, travamento: 2.5 },
      scene: {
        update: [
          { id: 'torcida', meta: '5.000 · 5 s depois' },
          { id: 'entrada', meta: 'segmentos de 2 s' },
        ],
        trace: [
          { link: 'campo-entrada', kind: 'req', note: 'gol' },
          { link: 'entrada-armazem', kind: 'req', note: 'pedaço de 0,5 s' },
          { link: 'cdn-armazem', kind: 'req', reverse: true },
          { link: 'torcida-cdn', kind: 'res', reverse: true, note: '5 s depois' },
        ],
      },
      pratica: { text: 'Versões de baixa latência dos formatos de segmento:', techs: ['LL-HLS', 'LL-DASH', 'CMAF'] },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video', 'escalabilidade-e-performance/22-cdn'],
      objetivo: 0,
    },
    {
      id: 'tempo-real',
      kind: 'tradeoff',
      short: 'Tempo real',
      title: 'Menos de meio segundo é outra coisa',
      body: [
        'A opção da conexão própria tem nome: **tempo real de verdade**. Abaixo de 0,5 s, não há segmento para a CDN guardar: o servidor manda o vídeo a cada espectador, e o custo cresce com cada um, ≈3 vezes o da CDN.',
        'Serve para quem conversa: uma videochamada, o narrador que fala com o repórter no campo. Para quem só assiste, 5 s não fazem diferença: o gol do vizinho chega uns segundos depois, e ninguém em casa compara.',
      ],
      conceitos: [
        {
          id: 'tempo-real-de-verdade',
          termo: 'Tempo real de verdade',
          texto: 'Vídeo com menos de 0,5 s de atraso, por uma conexão própria entre o servidor e cada espectador, que a CDN comum não guarda. Custa por espectador; é para quem conversa, não para quem assiste.',
        },
      ],
      callout: { tone: 'ideia', text: 'Pergunte quem precisa responder a quem. Quem só assiste aguenta segundos; quem conversa, não.' },
      diff: [],
      hud: {},
      scene: {
        trace: [{ link: 'torcida-cdn', kind: 'res', reverse: true, note: '5 s basta' }],
      },
      pratica: { text: 'Protocolo comum de tempo real de verdade no navegador:', techs: ['WebRTC'] },
      objetivo: 1,
    },
    {
      id: 'gravar',
      kind: 'solucao',
      short: 'Gravar',
      title: 'O ao vivo já é o replay',
      body: [
        'O manifesto do ao vivo lista só os últimos 30 min de segmentos e anda a cada 2 s: é a **janela ao vivo**. O torcedor que perdeu o lance volta 40 s e vê de novo.',
        'E os segmentos não somem quando saem da janela: ficam no armazenamento de objetos enquanto a final passa. É **gravar durante a transmissão**. No apito final, o fluxo fecha o manifesto com todos os segmentos, e o replay entra no ar em ≈1 min, sem esperar o arquivo do voluntário nem recodificar de novo.',
      ],
      conceitos: [
        {
          id: 'janela-ao-vivo',
          termo: 'Janela ao vivo',
          texto: 'O trecho recente que o manifesto do ao vivo oferece, por exemplo os últimos 30 min. Dentro dela, quem assiste pode voltar e rever um lance.',
          formas: ['janelas ao vivo'],
        },
        {
          id: 'gravar-durante-a-transmissao',
          termo: 'Gravar durante a transmissão',
          texto: 'Guardar os segmentos do ao vivo enquanto passam. Ao fim, eles já são o vídeo gravado, sem recodificar de novo.',
        },
      ],
      diff: [
        { op: '+', text: 'Manifesto do ao vivo com os últimos 30 min' },
        { op: '+', text: 'Segmentos guardados; no apito, viram replay' },
      ],
      hud: { 'replay-da-final': 1 },
      scene: {
        update: [{ id: 'armazem', meta: 'final inteira guardada' }],
        trace: [
          { link: 'entrada-armazem', kind: 'req', note: 'guarda tudo' },
          { link: 'torcida-cdn', kind: 'req', note: 'volta 40 s' },
          { link: 'cdn-armazem', kind: 'hit', reverse: true },
        ],
      },
      objetivo: 2,
    },
    {
      id: 'redundante',
      kind: 'solucao',
      short: 'Dois caminhos',
      title: 'Quando o 4G do campo cai',
      body: [
        'O replay pode esperar uma queda; o ao vivo, não. O campo passa a usar um transmissor com dois chips, de duas operadoras (o celular comum só usa dados de um chip por vez), e manda o mesmo sinal para duas entradas. Se uma cai, a outra segue, e o torcedor não nota a troca.',
        'Premissa: cada queda dura ≈5 s, e as duas operadoras caem ao acaso, cada uma a cada ≈15 min. As duas juntas caem ≈1 vez a cada 10 finais, por segundos.',
      ],
      conceitos: [
        {
          id: 'entrada-redundante',
          termo: 'Entrada redundante',
          texto: 'O sinal ao vivo chega por dois caminhos, a duas portas de entrada. Se um cai, o outro segue sem quem assiste perceber.',
          formas: ['entradas redundantes'],
        },
      ],
      diff: [{ op: '+', text: 'Dois chips, duas operadoras, duas entradas' }],
      hud: { 'sinal-caido': 0 },
      scene: {
        add: [{ id: 'entrada-b', kind: 'servico', label: 'Entrada ao vivo B', col: 1, row: 2, meta: 'operadora 2' }],
        update: [
          { id: 'campo', label: 'Transmissor do campo', state: 'ok', meta: '2 chips, 2 operadoras' },
          { id: 'entrada', label: 'Entrada ao vivo A', meta: 'operadora 1' },
        ],
        addLinks: [
          { id: 'campo-entrada-b', from: 'campo', to: 'entrada-b', label: 'sinal' },
          { id: 'entrada-b-armazem', from: 'entrada-b', to: 'armazem' },
        ],
        trace: [
          { link: 'campo-entrada', kind: 'falha', note: 'operadora 1 caiu' },
          { link: 'campo-entrada-b', kind: 'req', note: 'segue' },
          { link: 'entrada-b-armazem', kind: 'req' },
        ],
      },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma igreja transmite o culto de domingo para 3.000 fiéis em casa. Não há placar nem aposta. Quanto atraso aceitar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'real',
          label: 'Menos de 0,5 s, com uma conexão para cada fiel',
          consequence: 'Ninguém em casa conversa com o pastor. Paga-se ≈3 vezes mais por um atraso que ninguém nota.',
          hud: {},
        },
        {
          id: 'trinta',
          label: '≈30 s, com segmentos de 6 s e buffer folgado',
          consequence: 'Isso: ninguém compara com quem está no templo. Segmentos maiores saem mais baratos e travam menos.',
          hud: {},
        },
        {
          id: 'cinco',
          label: '≈5 s, com segmentos de 2 s em pedaços, como uma final',
          consequence: 'Funciona, mas paga ≈20% a mais em pedidos e trava um pouco mais, para ganhar segundos que não importam aqui.',
          hud: {},
        },
      ],
      recommended: 'trinta',
      explanation: ['O orçamento de atraso começa pela pergunta: quem sofre com o atraso? Sem placar nem conversa, 30 s custam menos e travam menos.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'O atraso é uma soma que se escolhe',
      body: [
        'O **orçamento de atraso** separou os 27 s em parcelas, e o **ao vivo de baixa latência por partes** levou a final para ≈5 s pela mesma CDN. O **tempo real de verdade** fica para quem conversa.',
        'A **janela ao vivo** deixa rever o lance, **gravar durante a transmissão** põe o replay no ar no apito, e a **entrada redundante** segura o sinal quando uma operadora cai. A próxima lição trata de quem assiste sem pagar.',
      ],
      callout: { tone: 'ideia', text: 'Antes de pagar por menos atraso, pergunte: quem perde com cada segundo?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const protegerOConteudo = {
  id: 'proteger-o-conteudo',
  locale: 'pt-br',
  title: 'Proteger o conteúdo',
  summary: 'Só quem pagou assiste.',
  minutes: 10,
  formato: 'licao',
  modulo,
  objetivos: [
    'Deixar assistir só quem pagou, sem perder o cache da CDN',
    'Saber o que dá e o que não dá para impedir',
    'Usar a proteção por licença só onde o contrato exige ou o prejuízo a paga',
  ],
  premises: [
    ...premissasLiga,
    { id: 'P4', text: 'Pico do domingo à noite: 5.000 pessoas assistindo ao mesmo tempo (a final ao vivo ou replays), mas só 2.000 contas pagantes.' },
    { id: 'P5', text: 'Cada pessoa pede um segmento de 6 s a cada 6 s: 5.000 ÷ 6 ≈ 830 pedidos por segundo à CDN, que acerta 95%.' },
    { id: 'P6', text: 'A federação vendeu os direitos da final a um canal regional; o contrato exige proteção por licença na final (o vídeo cifrado, que só toca com uma chave entregue a cada aparelho). O serviço de licenças cobra ≈R$ 0,06 por aparelho, por evento (ilustrativo).' },
  ],
  metrics: [mv.semPagar, mv.acerto, mv.origem, mv.contrato],
  steps: [
    {
      id: 'grupo',
      kind: 'problema',
      short: 'Grupo',
      title: '5.000 assistindo, 2.000 pagando',
      body: [
        'O app confere o pagamento antes de mostrar o replay. Mas o endereço do manifesto é fixo, e a CDN entrega a quem pedir. Alguém copiou o endereço num grupo de mensagens: no pico do domingo, **5.000** pessoas assistem e só **2.000** pagam.',
        'Além disso, a federação vendeu os direitos da final a um canal regional, e o contrato exige proteção por licença (o vídeo cifrado, que só toca com uma chave entregue a cada aparelho). Sem ela, a final não passa no app da Liga.',
      ],
      diff: [{ op: '+', text: 'Endereço do manifesto fixo; CDN entrega a quem pedir' }],
      hud: { 'sem-pagar': 3000, 'acerto-cdn': 95, 'pedidos-origem': 42, 'contrato-final': 2 },
      hudTargets: { 'sem-pagar': 0, 'acerto-cdn': 95, 'contrato-final': 0 },
      scene: {
        add: [
          { id: 'torcedor', kind: 'ator', label: 'Torcedor', col: 0, row: 0 },
          { id: 'celular', kind: 'cliente', label: 'Celular do torcedor', col: 1, row: 0 },
          { id: 'app', kind: 'servico', label: 'App da Liga', col: 2, row: 0 },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 3, row: 0, parts: ['contas', 'pagamentos'] },
          { id: 'grupo', kind: 'pessoas', label: 'Grupo do link', col: 1, row: 2, state: 'falha', meta: '3.000 sem pagar' },
          { id: 'cdn', kind: 'cache', label: 'CDN', col: 2, row: 1, meta: '95% de acerto' },
          { id: 'armazem', kind: 'armazem', label: 'Armazenamento de objetos', col: 3, row: 1 },
        ],
        addLinks: [
          { id: 'torcedor-celular', from: 'torcedor', to: 'celular', dashed: true },
          { id: 'celular-app', from: 'celular', to: 'app', label: 'pagou?' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'celular-cdn', from: 'celular', to: 'cdn', label: 'segmentos' },
          { id: 'grupo-cdn', from: 'grupo', to: 'cdn', label: 'endereço copiado' },
          { id: 'cdn-armazem', from: 'cdn', to: 'armazem', label: 'na falta', dashed: true },
        ],
        trace: [
          { link: 'grupo-cdn', kind: 'req', note: 'manifesto' },
          { link: 'grupo-cdn', kind: 'hit', reverse: true, note: 'sem pagar' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/05-entrega-e-ciclo-de-vida-de-arquivos'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra do ao vivo e gravado?',
      prompt: 'Os segmentos da final ao vivo ficam guardados enquanto passam. Para ter o replay, é preciso recodificar?',
      body: ['Uma pergunta da lição anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'recodificar',
          label: 'Sim: o ao vivo foi feito às pressas, o replay pede qualidade',
          consequence: 'O vídeo codificado na hora sai um pouco pior, e dá para recodificar depois, em segundo plano. Mas o replay já entra no ar com os segmentos do ao vivo, nos 6 degraus; esperar a recodificação o atrasaria ≈20 min.',
          hud: {},
        },
        {
          id: 'ja-e',
          label: 'Não: os segmentos guardados já são o replay',
          consequence: 'Isso: no apito, o manifesto fecha com todos os segmentos, e o replay entra no ar em ≈1 min.',
          hud: {},
        },
        {
          id: 'arquivo',
          label: 'Sim, a partir do arquivo que o voluntário manda depois',
          consequence: 'São ≈101 min de envio e ≈20 de recodificar para refazer o que já está guardado.',
          hud: {},
        },
      ],
      recommended: 'ja-e',
      explanation: ['Gravar durante a transmissão já deixa o replay pronto. E o ao vivo e o replay são os mesmos segmentos: a proteção desta lição vale para os dois.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'passe',
      kind: 'decisao',
      short: 'Passe',
      title: 'Como deixar só quem pagou?',
      prompt: 'O endereço do manifesto circula no grupo. Como fazer a CDN entregar só a quem pagou, sem perder os 95% de acerto?',
      body: [
        'O painel mostra quantos assistem sem pagar, o acerto da CDN nos segmentos e quantos pedidos chegam ao servidor de origem. Com 2.000 pagantes, são 2.000 ÷ 6 ≈ 333 pedidos de segmento por segundo à CDN.',
      ],
      conceitos: [
        {
          id: 'passe-da-reproducao',
          termo: 'Passe da reprodução',
          texto: 'Um comprovante assinado, curto (10 min), que o App dá depois de conferir que a pessoa pagou, para aquele vídeo. O app renova enquanto a pessoa assiste; quem só tem o endereço fica sem passe em minutos.',
          formas: ['passes da reprodução'],
        },
        {
          id: 'chave-de-cache-sem-passe',
          termo: 'Passe fora da chave do cache',
          texto: 'A CDN confere o passe na borda, mas não o usa para escolher a cópia guardada: todos recebem o mesmo segmento, e o acerto não cai.',
        },
      ],
      options: [
        {
          id: 'por-segmento',
          label: 'Um link assinado para cada segmento e cada torcedor, feito no servidor de origem',
          consequence: 'Esta CDN guarda pelo endereço inteiro, assinatura incluída: cada torcedor tem endereços só seus, o acerto vai a ≈0%, e os 333 pedidos por segundo chegam todos à origem, ≈20 vezes os 17 da recomendada (≈8 vezes os 42 de hoje). E a origem gera um manifesto diferente para cada torcedor.',
          hud: { 'sem-pagar': 0, 'acerto-cdn': 0, 'pedidos-origem': 333 },
          scene: { update: [{ id: 'cdn', state: 'falha', meta: '0% de acerto' }] },
        },
        {
          id: 'curto',
          label: 'Uma autorização de 10 min, renovada pelo app e conferida na CDN',
          consequence: 'O grupo fica sem comprovante em minutos. A CDN confere a assinatura e entrega o mesmo segmento guardado a todos: 95% de acerto, ≈17 pedidos por segundo à origem.',
          hud: { 'sem-pagar': 0, 'acerto-cdn': 95, 'pedidos-origem': 17 },
        },
        {
          id: 'manifesto',
          label: 'Assinar só o endereço do manifesto, com validade de 7 dias',
          consequence: 'Os segmentos continuam em endereço fixo e aberto: quem tem o manifesto, ou só o padrão dos nomes, pede os segmentos direto, e nem um manifesto de 10 min resolveria. O link de 7 dias ainda circula no grupo. Continuam ≈3.000 sem pagar.',
          hud: {},
          scene: { update: [{ id: 'grupo', meta: 'link de 7 dias' }] },
        },
      ],
      recommended: 'curto',
      explanation: [
        'O **passe da reprodução** é pedido ao App, que confere o pagamento no banco. Dura 10 min, e o app renova enquanto a pessoa assiste. O endereço copiado chega sem passe, e a borda recusa.',
        'Com o **passe fora da chave do cache**, a borda confere a assinatura e escolhe a cópia só pelo nome do segmento. O primeiro torcedor de cada borda busca na origem; os outros recebem a cópia: 333 × 5% ≈ 17 pedidos por segundo.',
      ],
      diff: [
        { op: '+', text: 'Passe de 10 min, renovado pelo app' },
        { op: '~', text: 'CDN confere o passe; cópia escolhida pelo nome' },
      ],
      hud: { 'sem-pagar': 0, 'acerto-cdn': 95, 'pedidos-origem': 17 },
      scene: {
        update: [
          { id: 'grupo', state: 'ok', meta: 'sem passe: recusado' },
          { id: 'cdn', meta: 'confere passe' },
        ],
        trace: [
          { link: 'celular-app', kind: 'req', note: 'passe?' },
          { link: 'app-banco', kind: 'req', note: 'pagou' },
          { link: 'celular-app', kind: 'res', reverse: true, note: 'passe 10 min' },
          { link: 'celular-cdn', kind: 'hit' },
          { link: 'grupo-cdn', kind: 'falha', note: 'sem passe' },
        ],
      },
      aprofundar: ['dominios-especializados/05-midia-e-streaming-de-audio-e-video', 'escalabilidade-e-performance/22-cdn'],
      objetivo: 0,
    },
    {
      id: 'telas',
      kind: 'solucao',
      short: 'Telas',
      title: 'Uma conta, quantas telas?',
      body: [
        'A próxima tática do grupo é previsível: dividir o login. Uma conta pagante tocando em 4 ou mais celulares ao mesmo tempo receberia passe em todos.',
        'Cada passe passa a dizer a conta e o aparelho. O App conta as **telas simultâneas** de cada conta: na terceira, a tela mais antiga deixa de receber passe e, em até 10 min, para com o aviso "sua conta está tocando em outro aparelho".',
      ],
      conceitos: [
        {
          id: 'telas-simultaneas',
          termo: 'Telas simultâneas',
          texto: 'Quantos aparelhos tocam pela mesma conta ao mesmo tempo. Cada passe aponta a conta e o aparelho; acima do limite (aqui, 2), o mais antigo deixa de receber passe.',
        },
      ],
      diff: [{ op: '+', text: 'Passe com conta e aparelho; até 2 telas por conta' }],
      hud: {},
      scene: {
        update: [{ id: 'banco', parts: ['contas', 'pagamentos', 'telas ativas'] }],
        trace: [
          { link: 'celular-app', kind: 'req', note: 'renova · tela 3' },
          { link: 'celular-app', kind: 'falha', reverse: true, note: 'limite de 2' },
        ],
      },
      objetivo: 0,
    },
    {
      id: 'copia',
      kind: 'tradeoff',
      short: 'Cópia',
      title: 'O que não dá para impedir',
      body: [
        'O passe decide quem baixa. Não decide o que a pessoa faz com o que viu: dá para filmar a tela com outro celular, ou gravar o que o aparelho recebe. **Controlar o acesso não impede a cópia.**',
        'Prometer à federação "impossível de copiar" é prometer o que nenhum sistema entrega. O que dá é dificultar (passe curto, limite de telas, cifra) e rastrear quem vazou. A Liga escreve isso no contrato, antes da final.',
      ],
      conceitos: [
        {
          id: 'acesso-e-copia',
          termo: 'Controlar o acesso não impede a cópia',
          texto: 'O passe decide quem recebe o vídeo, não o que essa pessoa faz depois. Quem assiste pode filmar a tela; o possível é dificultar e rastrear.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Desconfie de quem vende "proteção total". Pergunte: o que acontece quando alguém filma a tela?' },
      diff: [],
      hud: {},
      scene: {
        trace: [{ link: 'celular-cdn', kind: 'hit', note: 'com passe' }],
      },
      objetivo: 1,
    },
    {
      id: 'final',
      kind: 'solucao',
      short: 'Final',
      title: 'A proteção que o contrato pede',
      body: [
        'Para a final, o canal exige mais. Cada **segmento cifrado** fica guardado e é entregue pela CDN como qualquer arquivo, mas só toca com a chave. A chave vem do **serviço de licenças**, que confere o direito e só a entrega a players que a guardam numa área protegida do aparelho.',
        'O preço: um serviço a mais por reprodução, 5.000 × R$ 0,06 ≈ R$ 300 por final, e ≈4% dos celulares da torcida, os mais antigos, não tocam a final. Vale quando um contrato exige, ou quando o prejuízo do vazamento paga o custo e os aparelhos que ficam de fora. Aqui, só a final; os replays de sempre seguem só com o passe.',
      ],
      conceitos: [
        {
          id: 'segmento-cifrado',
          termo: 'Segmento cifrado',
          texto: 'Cada segmento é guardado embaralhado com uma chave; sem ela, o arquivo não toca. A CDN entrega o arquivo cifrado como qualquer outro.',
          formas: ['segmentos cifrados'],
        },
        {
          id: 'servico-de-licencas',
          termo: 'Serviço de licenças',
          texto: 'Quem entrega a chave ao player, depois de conferir o direito, e só a players que a guardam num lugar protegido do aparelho. Caro de operar e falha em aparelhos antigos: vale quando um contrato exige, ou quando o prejuízo do vazamento paga esse custo.',
        },
      ],
      diff: [
        { op: '+', text: 'Final: segmentos cifrados' },
        { op: '+', text: 'Serviço de licenças entrega a chave ao player' },
      ],
      hud: { 'contrato-final': 0 },
      scene: {
        add: [{ id: 'licencas', kind: 'externo', label: 'Serviço de licenças', col: 0, row: 1 }],
        update: [{ id: 'armazem', meta: 'final cifrada' }],
        addLinks: [{ id: 'celular-licencas', from: 'celular', to: 'licencas', label: 'chave da final' }],
        trace: [
          { link: 'celular-cdn', kind: 'hit', note: 'seg cifrado' },
          { link: 'celular-licencas', kind: 'req', note: 'passe' },
          { link: 'celular-licencas', kind: 'res', reverse: true, note: 'chave' },
        ],
      },
      pratica: { text: 'Sistemas de proteção por licença comuns em celulares, TVs e navegadores:', techs: ['Widevine', 'FairPlay', 'PlayReady'] },
      objetivo: 2,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Um jornal on-line tem matérias só para quem paga, e a mesma página é lida por 50.000 pessoas. Como proteger sem perder o cache?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'pagina',
          label: 'Gerar a página da matéria para cada leitor, com o nome dele',
          consequence: 'Cada leitor vira uma página diferente, e a CDN não guarda nenhuma: o servidor monta 50.000 páginas.',
          hud: {},
        },
        {
          id: 'passe',
          label: 'Um bilhete curto, conferido na borda, fora da cópia guardada',
          consequence: 'Isso: a página continua em cache para todos, a borda libera só quem tem bilhete válido, e o jornal aceita que alguém copie o texto.',
          hud: {},
        },
        {
          id: 'cifrar',
          label: 'Cifrar cada matéria e entregar a chave por um serviço de licenças',
          consequence: 'Caro e frágil para texto: qualquer leitor copia e cola o que lê, e a cifra não impede isso.',
          hud: {},
        },
      ],
      recommended: 'passe',
      explanation: ['Passe curto conferido na borda e fora da chave do cache, e a honestidade de que o acesso controlado não impede a cópia.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Quem recebe, e o que dá para impedir',
      body: [
        'O **passe da reprodução** tirou os 3.000 sem pagar, e o **passe fora da chave do cache** manteve os 95% de acerto. As **telas simultâneas** param a conta dividida entre muitos.',
        '**Controlar o acesso não impede a cópia**: o **segmento cifrado** e o **serviço de licenças** só onde o contrato pede, na final. O caso do módulo junta tudo numa plataforma de aulas, com o curso inteiro vazado num grupo.',
      ],
      callout: { tone: 'ideia', text: 'Proteja o acesso sem quebrar o cache, e prometa só o que dá para cumprir.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;

export const licoesVideo = [envioQueRetoma, processarEmEtapas, videoQueSeAdaptaARede, aoVivoEGravado, protegerOConteudo];
