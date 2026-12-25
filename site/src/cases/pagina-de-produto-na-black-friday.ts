import type { Case, MetricDef } from './types';
import { metricasCopiar } from './licoes-copiar';

// Caso que fecha o módulo 12. Roteiro em docs/planejamento/modulos/12-copiar-para-ler-mais.md.
// A Bom Lar, loja on-line de eletroportáteis: à 0h da Black Friday, a air fryer vai de R$ 399 para R$ 199.
// Pico: 2.000.000 aberturas em 10 min (600 s) ≈ 3.300 por segundo; 4 pedidos por abertura ≈ 13.300 por segundo.
// Página na borda: sobram 3 pedidos (preço e estoque, avaliações, frete) ≈ 10.000 por segundo no App.
// Os três leem o produto no cache: ≈10.000 por segundo numa máquina que atende 8.000. Cópia de 2 s em 30 instâncias: 30 ÷ 2 = 15.
// Apagar os 300 produtos à 0h00: 30 instâncias × 300 = 9.000 buscas, mesmo com uma busca só por chave.
// Validade de 10 min ± 20%: vencimentos espalhados por 4 min (240 s), 300 ÷ 240 ≈ 1,3 por segundo.
// Escritas no pico: ≈20 compras e ≈300 itens de carrinho por segundo; as réplicas ficam de 1 a 4 s atrás.
// Réplica comum mais em dia ≈2 s atrás na queda: 320 × 2 = 640 escritas perdidas, ≈40 compras pagas.
// Cópia que vence no cache: 30 buscas, uma por instância (uma busca só por chave em cada).
// CPU do primário, contagens por minuto e latências são estimativas para comparar opções.

const C = metricasCopiar;

const M = {
  semVender: { id: 'sem-vender', curto: 'Sem vender', label: 'Tempo sem vender na noite', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  noApp: { id: 'no-app', curto: 'No App', label: 'Pedidos por segundo que chegam ao App', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'atividade' },
  p99: { id: 'p99-produto', curto: 'Produto', label: 'Latência p99 da página do produto', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  precoVelho: { id: 'preco-velho', curto: 'Preço velho', label: 'Tempo com o preço antigo na tela depois da 0h', unit: 's', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'moedas' },
  aMais: { id: 'a-mais', curto: 'A mais', label: 'Air fryers vendidas além do estoque', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  carrinho: { id: 'carrinho-vazio', curto: 'Carrinho', label: 'Carrinhos que aparecem vazios logo depois de adicionar, por minuto', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'alvo' },
} satisfies Record<string, MetricDef>;

export const paginaDeProdutoNaBlackFriday = {
  id: 'pagina-de-produto-na-black-friday',
  locale: 'pt-br',
  title: 'Página de produto na Black Friday',
  summary: 'Um produto em promoção e milhões de visitas.',
  minutes: 35,
  formato: 'caso',
  modulo: '12-copiar-para-ler-mais',
  objetivos: [
    'Abrir a página para 2 milhões de pessoas em 10 minutos',
    'Mostrar o preço novo a partir da 0h00, e cobrar sempre o certo',
    'Não vender air fryer que não existe',
    'Aguentar a queda do primário e do cache no meio da noite',
  ],
  premises: [
    { id: 'P1', text: 'A Bom Lar vende eletroportáteis on-line. À 0h da Black Friday, 300 produtos entram em promoção; a air fryer cai de R$ 399 para R$ 199, com anúncio na TV e e-mail para 4 milhões de clientes. Há 5.000 air fryers em estoque.' },
    { id: 'P2', text: 'O App roda em 30 instâncias nesta noite, atrás de um balanceador. Ele lê um cache de 3 máquinas, cada uma para até 8.000 pedidos por segundo, e um banco com primário e duas réplicas.' },
    { id: 'P3', text: 'Cada abertura da página do produto faz 4 pedidos: a página, preço e estoque, avaliações e frete.' },
  ],
  metrics: [M.semVender, M.noApp, C.naMaquina, M.p99, M.precoVelho, C.iguais, C.cpu, M.aMais, M.carrinho, C.perdidas],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Dois milhões à meia-noite',
      body: [
        'A loja pede: "À meia-noite da Black Friday a air fryer cai de R$ 399 para R$ 199, com anúncio na TV e e-mail para 4 milhões de clientes. Ano passado o site caiu em 4 minutos e ficou 40 fora. Este ano a página tem que abrir, mostrar o preço certo e não vender o que não temos."',
        'As contas: 2 milhões de aberturas nos primeiros 10 min, 2.000.000 ÷ 600 s ≈ **3.300 por segundo**. Cada uma faz 4 pedidos: ≈**13.300 por segundo**, contra 10 num dia comum.',
        'Quase tudo aqui é leitura. A disputa pelas air fryers depois do botão comprar já tem dono (a reserva com prazo do módulo 11); esta noite é sobre a página que todos leem.',
      ],
      diff: [
        { op: '+', text: '≈3.300 aberturas por segundo' },
        { op: '+', text: '≈13.300 pedidos por segundo' },
      ],
      hud: { 'sem-vender': 40, 'no-app': 13300, 'na-maquina': null, 'p99-produto': null, 'preco-velho': null, 'consultas-iguais': null, 'cpu-escritas': null, 'a-mais': null, 'carrinho-vazio': null, perdidas: null },
      hudTargets: { 'sem-vender': 0, 'na-maquina': 8000, 'p99-produto': 300, 'a-mais': 0 },
      scene: {
        add: [
          { id: 'clientes', kind: 'pessoas', label: 'Clientes', col: 0, row: 1, meta: '3.300 aberturas/s' },
          { id: 'app', kind: 'servico', label: 'App', col: 2, row: 1, state: 'falha', meta: '30 instâncias' },
          { id: 'cache', kind: 'cache', label: 'Cache', col: 3, row: 0, meta: '3 máquinas' },
          { id: 'primario', kind: 'banco', label: 'Primário', col: 3, row: 1 },
          { id: 'replicas', kind: 'banco', label: 'Réplicas', col: 3, row: 2, meta: 'A e B' },
        ],
        addLinks: [
          { id: 'clientes-app', from: 'clientes', to: 'app' },
          { id: 'app-cache', from: 'app', to: 'cache' },
          { id: 'app-primario', from: 'app', to: 'primario', label: 'escritas' },
          { id: 'app-replicas', from: 'app', to: 'replicas', label: 'leitura' },
          { id: 'primario-replicas', from: 'primario', to: 'replicas', dashed: true },
        ],
        trace: [
          { link: 'clientes-app', kind: 'req', note: '13.300/s' },
          { link: 'app-cache', kind: 'req' },
          { link: 'clientes-app', kind: 'falha', reverse: true, note: 'caiu em 4 min' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache', 'banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição CDN?',
      prompt: 'Uma página igual para todos os visitantes vai ser aberta 3.300 vezes por segundo. De onde ela deve sair?',
      body: ['Uma pergunta de um módulo anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'app',
          label: 'Do App, montada a cada abertura, com o dado do momento',
          consequence: 'São 3.300 montagens por segundo da mesma página, todas iguais.',
          hud: {},
        },
        {
          id: 'borda',
          label: 'Da borda, a CDN, com uma validade curta',
          consequence: 'Isso: a borda guarda a página perto de quem abre, e o App quase não a vê.',
          hud: {},
        },
        {
          id: 'cache',
          label: 'Do cache do App, guardada por 1 dia',
          consequence: 'Os 3.300 pedidos ainda passam pelo App, e qualquer correção espera um dia.',
          hud: {},
        },
      ],
      recommended: 'borda',
      explanation: ['A página é igual para todos e vai para a borda. O que muda de pessoa para pessoa, ou à meia-noite, precisa sair dela.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'borda',
      kind: 'solucao',
      short: 'Borda',
      title: 'A página na borda, o preço à parte',
      body: [
        'Foto, descrição e ficha técnica vão para a borda, com validade de 1 min. O preço, o estoque, as avaliações e o frete não vão na página: chegam em pedidos à parte, porque mudam à meia-noite ou de pessoa para pessoa.',
        'Ao App chegam 3 pedidos por abertura: 3 × 3.300 ≈ **10.000 por segundo**. E os três leem o mesmo item do cache, o produto "air fryer", que guarda preço, estoque, peso para o frete e as avaliações mais úteis.',
      ],
      diff: [
        { op: '+', text: 'Página na borda, validade de 1 min' },
        { op: '~', text: 'App: ≈10.000 pedidos/s' },
      ],
      hud: { 'no-app': 10000, 'na-maquina': 10000 },
      scene: {
        add: [{ id: 'borda', kind: 'cache', label: 'Borda (CDN)', col: 1, row: 0, meta: 'página: 1 min' }],
        addLinks: [{ id: 'clientes-borda', from: 'clientes', to: 'borda', label: 'página' }],
        update: [
          { id: 'app', state: 'sobrecarga', meta: '10 mil pedidos/s' },
          { id: 'cache', state: 'sobrecarga', meta: 'produto: 10 mil/s' },
        ],
        trace: [
          { link: 'clientes-borda', kind: 'hit', note: 'página' },
          { link: 'clientes-app', kind: 'req', note: 'preço e estoque' },
          { link: 'app-cache', kind: 'req', note: 'air fryer' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/20-cache-distribuido'],
      objetivo: 0,
    },
    {
      id: 'quente',
      kind: 'decisao',
      short: 'Quente',
      title: 'Um produto, milhões de visitas',
      prompt: 'O produto "air fryer" recebe ≈10.000 pedidos por segundo numa máquina de cache que atende 8.000. O que fazer?',
      body: ['O painel mostra o tempo sem vender, os pedidos que chegam ao App, os pedidos na máquina de cache mais cheia, a latência p99 da página do produto e o tempo com o preço antigo na tela depois da 0h.'],
      options: [
        {
          id: 'maquinas',
          label: 'Dobrar as máquinas de cache para a noite',
          consequence: 'A air fryer continua morando numa máquina só, que segue acima do que aguenta. A página leva ≈700 ms, e a máquina cai às 0h03.',
          hud: { 'sem-vender': 40, 'na-maquina': 10000, 'p99-produto': 700 },
        },
        {
          id: 'instancia',
          label: 'Cada instância guarda a air fryer por 2 s',
          consequence: 'As 30 instâncias buscam a air fryer uma vez a cada 2 s: 30 ÷ 2 = 15 pedidos por segundo na máquina. A página responde em ≈60 ms.',
          hud: { 'sem-vender': 0, 'na-maquina': 15, 'p99-produto': 60 },
        },
        {
          id: 'replicas',
          label: 'Ler a air fryer direto nas réplicas',
          consequence: 'As réplicas recebem 10.000 consultas por segundo e caem em minutos, como no ano passado.',
          hud: { 'sem-vender': 40, 'na-maquina': 0, 'p99-produto': null },
          scene: { update: [{ id: 'replicas', state: 'falha', meta: '10 mil/s' }] },
        },
        {
          id: 'borda',
          label: 'Pôr preço e estoque também na página da borda',
          consequence: 'Sobram avaliações e frete: 2 × 3.300 = 6.600 por segundo no App e na máquina, abaixo dos 8.000. Mas o preço novo só aparece quando a página da borda vence: até 60 s de R$ 399 na tela depois da 0h, e "restam" de até 1 min atrás.',
          hud: { 'sem-vender': 0, 'no-app': 6600, 'na-maquina': 6600, 'p99-produto': 80, 'preco-velho': 60 },
        },
      ],
      recommended: 'instancia',
      explanation: ['A air fryer é uma chave quente: mais máquinas não a dividem. A cópia de poucos segundos na instância leva a máquina de 10.000 para 15 pedidos por segundo, com até 2 s a mais de atraso no produto, o que preço e estoque exibidos aguentam.'],
      diff: [{ op: '+', text: 'Cada instância guarda a air fryer por 2 s' }],
      hud: { 'sem-vender': 0, 'na-maquina': 15, 'p99-produto': 60 },
      scene: {
        update: [
          { id: 'app', state: 'ok', meta: '30 × air fryer 2 s' },
          { id: 'cache', state: 'ok', meta: 'air fryer: 15/s' },
        ],
        trace: [
          { link: 'clientes-app', kind: 'req', note: 'preço e estoque' },
          { link: 'clientes-app', kind: 'hit', reverse: true, note: 'da memória' },
          { link: 'app-cache', kind: 'req', note: 'a cada 2 s' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/20-cache-distribuido'],
      objetivo: 0,
    },
    {
      id: 'meia-noite',
      kind: 'decisao',
      short: '0h00',
      title: 'O preço muda à meia-noite',
      prompt: 'À 0h00, o preço da air fryer e de outros 299 produtos muda. Como o cache passa a ter os preços novos?',
      body: ['O painel passa a mostrar as consultas iguais que chegam ao banco de uma vez e a CPU do primário.'],
      conceitos: [
        {
          id: 'aquecer-o-cache',
          termo: 'Aquecer o cache antes do pico',
          texto: 'Montar antes as cópias que o pico vai pedir e gravá-las no cache no momento certo, para que a primeira leitura já ache tudo pronto.',
          formas: ['aquecer o cache', 'cache aquecido'],
        },
      ],
      options: [
        {
          id: 'apagar',
          label: 'Apagar as 300 cópias à 0h00 e deixar o próximo leitor refazer',
          consequence: 'À 0h00, as 30 instâncias faltam nos 300 produtos juntas. Mesmo com uma busca só por chave em cada uma, são 30 × 300 = 9.000 consultas às réplicas no pior segundo da noite. A página leva ≈4 s.',
          hud: { 'consultas-iguais': 9000, 'p99-produto': 4000, 'preco-velho': 2 },
          scene: { update: [{ id: 'replicas', state: 'falha', meta: '9.000 de uma vez' }] },
        },
        {
          id: 'aquecer',
          label: 'Montar as cópias das 0h antes e gravá-las por cima à 0h00',
          consequence: 'Às 23h50, uma tarefa agendada monta os 300 produtos com os preços novos; à 0h00, grava por cima das cópias antigas. Nenhuma falta, nenhuma consulta a mais, e as cópias das instâncias pegam o preço novo em até 2 s.',
          hud: { 'consultas-iguais': 0, 'p99-produto': 60, 'preco-velho': 2 },
        },
        {
          id: 'esperar',
          label: 'Validade de 1 min: o preço novo entra quando vencer',
          consequence: 'Cada cópia vence num momento entre 0h00 e 0h01, e cada uma que vence traz 30 buscas, uma por instância. Até 60 s de R$ 399 na tela, e as reclamações começam antes da 0h02.',
          hud: { 'consultas-iguais': 30, 'p99-produto': 60, 'preco-velho': 60 },
        },
        {
          id: 'banco',
          label: 'Ler o preço sempre no primário, só nesta noite',
          consequence: 'São 3.300 leituras de preço por segundo no primário, que também recebe todas as compras: CPU 100%, e as compras começam a falhar.',
          hud: { 'consultas-iguais': 0, 'p99-produto': 2000, 'preco-velho': 0, 'cpu-escritas': 100 },
          scene: { update: [{ id: 'primario', state: 'falha', meta: '100% de CPU' }] },
        },
      ],
      recommended: 'aquecer',
      explanation: [
        'Na lição Cache: escrever junto ou depois, gravar e apagar venceu. Aqui, apagar à 0h00 dispara a manada no pior segundo, e o caso vira o contrário: há um escritor só, a tarefa agendada, e a ordem é garantida. Escrever junto no cache vence. Só falta uma trava: cada cópia leva o número da versão, para uma leitura lenta das 23h59 não trocar o preço novo pelo antigo.',
        'É **aquecer o cache antes do pico**: as cópias das 0h ficam prontas antes, e nenhuma leitura falta.',
      ],
      diff: [
        { op: '+', text: 'Tarefa das 23h50 monta os 300 produtos' },
        { op: '+', text: '0h00: grava por cima, sem apagar' },
      ],
      hud: { 'consultas-iguais': 0, 'preco-velho': 2 },
      scene: {
        add: [{ id: 'tarefa', kind: 'servico', label: 'Tarefa da 0h', col: 4, row: 0, meta: '300 preços novos' }],
        addLinks: [{ id: 'tarefa-cache', from: 'tarefa', to: 'cache', label: 'por cima' }],
        trace: [
          { link: 'tarefa-cache', kind: 'req', note: '0h00: R$ 199' },
          { link: 'app-cache', kind: 'hit', note: 'em até 2 s' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache'],
      objetivo: 1,
    },
    {
      id: 'cobrado',
      kind: 'solucao',
      short: 'Cobrado',
      title: 'O preço da tela e o preço da compra',
      body: [
        'A cópia de 2 s nas instâncias quer dizer que, à 0h00min01s, alguém ainda vê R$ 399. Na tela, tudo bem. Na cobrança, não: o preço que vale é o do banco, naquele segundo.',
        'Por isso o checkout nunca lê o preço do cache: lê no primário, como toda leitura que decide uma escrita, e mostra o valor cobrado antes de confirmar. No fim da promoção, quem viu R$ 199 por 2 s a mais vê R$ 399 no checkout, antes de pagar.',
      ],
      conceitos: [
        {
          id: 'preco-exibido-e-cobrado',
          termo: 'Preço exibido e preço cobrado',
          texto: 'O preço exibido pode vir de uma cópia com segundos de atraso; o preço cobrado sai sempre do primário, no checkout, e é mostrado antes de a pessoa confirmar.',
          formas: ['preço exibido', 'preço cobrado'],
        },
      ],
      callout: { tone: 'cuidado', text: 'Cópia serve para mostrar. O número que vira cobrança sai da fonte de verdade.' },
      diff: [{ op: '+', text: 'Checkout: preço lido no primário' }],
      hud: {},
      scene: {
        trace: [
          { link: 'app-cache', kind: 'hit', note: 'preço exibido' },
          { link: 'app-primario', kind: 'req', note: 'preço cobrado' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache'],
      objetivo: 1,
    },
    {
      id: 'avaliacoes',
      kind: 'decisao',
      short: 'Opiniões',
      title: 'As avaliações do produto',
      prompt: 'As avaliações mais úteis da air fryer (de 12 mil) viajam no item do produto, no cache. Na noite, chegam ≈50 avaliações novas por segundo. De onde, e a cada quanto, o cache refaz essa lista?',
      body: ['O painel mostra a CPU do primário e a latência p99 da página do produto.'],
      options: [
        {
          id: 'primario',
          label: 'Do primário, a cada avaliação nova gravada',
          consequence: 'Cada uma das ≈50 avaliações por segundo refaz a lista no primário, numa consulta de 200 ms: CPU a ≈90%, e as compras ficam lentas.',
          hud: { 'cpu-escritas': 90, 'p99-produto': 900 },
          scene: { update: [{ id: 'primario', state: 'sobrecarga', meta: '90% de CPU' }] },
        },
        {
          id: 'cache',
          label: 'Das réplicas, renovando a cada minuto',
          consequence: 'A cada minuto, uma busca por instância refaz a lista nas réplicas: 30 por minuto. Quem avaliar agora aparece para os outros em até 1 min, e ninguém nota.',
          hud: { 'cpu-escritas': 40, 'p99-produto': 60 },
        },
        {
          id: 'replicas',
          label: 'Das réplicas, a cada abertura, sem guardar',
          consequence: 'A consulta das mais úteis leva 200 ms; com 3.300 por segundo, as réplicas enchem e a página chega a ≈1,5 s.',
          hud: { 'cpu-escritas': 40, 'p99-produto': 1500 },
          scene: { update: [{ id: 'replicas', state: 'sobrecarga', meta: '3.300 consultas/s' }] },
        },
      ],
      recommended: 'cache',
      explanation: ['Avaliações são leitura pura e aceitam 1 min de atraso: o cache as refaz a partir das réplicas de leitura, e o primário fica para as compras.'],
      diff: [{ op: '+', text: 'Avaliações: refeitas das réplicas a cada minuto' }],
      hud: { 'cpu-escritas': 40, 'p99-produto': 60 },
      scene: {
        trace: [
          { link: 'app-cache', kind: 'hit', note: 'avaliações' },
          { link: 'app-replicas', kind: 'req', note: '30 por minuto' },
        ],
      },
      aprofundar: ['banco-de-dados/17-replicacao-e-replicas-de-leitura'],
      objetivo: 0,
    },
    {
      id: 'restam',
      kind: 'decisao',
      short: 'Restam',
      title: 'Restam 12 unidades',
      prompt: 'À 0h04, restam 12 air fryers e chegam 20 compras por segundo. Na página, o "restam poucas" sai de uma contagem regravada no cache a cada segundo. E a compra, onde confere o estoque?',
      body: ['O painel passa a mostrar as air fryers vendidas além do estoque.'],
      options: [
        {
          id: 'replicas',
          label: 'Nas réplicas, que aguentam mais leitura',
          consequence: 'No pico, as réplicas ficam de 1 a 4 s atrás: a compra vê "restam 12" depois de elas acabarem, ≈40 air fryers vendidas sem existir.',
          hud: { 'cpu-escritas': 40, 'a-mais': 40 },
        },
        {
          id: 'primario',
          label: 'No primário, ao reservar a unidade por 10 min',
          consequence: 'Quem aperta comprar tem a unidade reservada por 10 min no primário, com a reserva com prazo do módulo 11. A conta é exata, e nenhuma air fryer sai a mais.',
          hud: { 'cpu-escritas': 45, 'a-mais': 0 },
        },
        {
          id: 'contagem',
          label: 'Na mesma contagem da página, renovada a cada segundo',
          consequence: 'A contagem tem até ≈3 s de atraso (1 s da contagem e 2 s da cópia nas instâncias): 20 compras por segundo × 3 s ≈ 60 air fryers vendidas sem existir.',
          hud: { 'cpu-escritas': 40, 'a-mais': 60 },
        },
      ],
      recommended: 'primario',
      explanation: [
        'O número na página só mostra, e pode vir de uma cópia: é a disponibilidade servida pela borda do módulo 11, aqui pelo cache. O "restam" é contado uma vez por segundo no primário e regravado no cache; com a cópia de 2 s nas instâncias, a página o mostra com até ≈3 s de atraso.',
        'A compra é uma leitura que decide uma escrita: lê o estoque no primário e segura a unidade com prazo.',
      ],
      diff: [
        { op: '+', text: 'Página: "restam poucas", contado a cada segundo' },
        { op: '+', text: 'Compra: estoque no primário, reserva de 10 min' },
      ],
      hud: { 'cpu-escritas': 45, 'a-mais': 0 },
      scene: {
        trace: [
          { link: 'app-cache', kind: 'hit', note: 'restam poucas' },
          { link: 'app-primario', kind: 'req', note: 'reservar 1' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica'],
      objetivo: 2,
    },
    {
      id: 'carrinho',
      kind: 'decisao',
      short: 'Carrinho',
      title: 'O carrinho que esvazia',
      prompt: 'No pico, as réplicas ficam de 1 a 4 s atrás. Quem põe a air fryer no carrinho às vezes vê, na tela seguinte, o carrinho vazio, e põe de novo. Como resolver?',
      body: ['O painel passa a mostrar os carrinhos que aparecem vazios logo depois de adicionar.'],
      options: [
        {
          id: 'primario',
          label: 'Ler todo carrinho no primário',
          consequence: 'O carrinho é lido uma vez por abertura, numa consulta curta: 3.300 leituras por segundo no primário, CPU a ≈90% no pico.',
          hud: { 'carrinho-vazio': 0, 'cpu-escritas': 90 },
        },
        {
          id: 'marca',
          label: 'O carrinho lê réplica que já tem a escrita dela',
          consequence: 'A escrita no carrinho devolve a posição, e a próxima leitura só vai a uma réplica que já passou dela, ou ao primário. CPU do primário de 45% para ≈47%.',
          hud: { 'carrinho-vazio': 0, 'cpu-escritas': 47 },
        },
        {
          id: 'janela',
          label: 'Por 2 s depois de pôr no carrinho, ler no primário',
          consequence: 'Com as réplicas a 4 s no pico, quem abre o carrinho entre 2 e 4 s depois ainda o vê vazio: ≈200 por minuto.',
          hud: { 'carrinho-vazio': 200, 'cpu-escritas': 46 },
        },
      ],
      recommended: 'marca',
      explanation: ['É ler o que acabou de escrever: a marca da última escrita garante que a pessoa vê o próprio carrinho sem mandar toda leitura ao primário. A janela fixa perde quando o atraso passa dela.'],
      diff: [{ op: '+', text: 'Carrinho: marca da última escrita' }],
      hud: { 'carrinho-vazio': 0, 'cpu-escritas': 47 },
      scene: {
        trace: [
          { link: 'app-primario', kind: 'req', note: 'pôr no carrinho' },
          { link: 'app-primario', kind: 'res', reverse: true, note: 'posição' },
          { link: 'app-replicas', kind: 'req', note: 'já tem?' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/08-garantias-de-sessao'],
      objetivo: 0,
    },
    {
      id: 'vencem',
      kind: 'decisao',
      short: '0h10',
      title: 'Às 0h10, tudo vence junto',
      prompt: 'Os 300 produtos foram gravados à 0h00, todos com validade de 10 min. Às 0h10, no auge, vencem juntos. O que fazer?',
      body: ['O painel mostra as consultas iguais que chegam ao banco de uma vez e a latência p99 da página do produto.'],
      options: [
        {
          id: 'longa',
          label: 'Validade de 1 dia para os 300 produtos da noite',
          consequence: 'Nada vence esta noite. Mas uma ficha corrigida à 1h fica errada até amanhã, e se o cache reiniciar, os 300 faltam juntos: 9.000 consultas de uma vez.',
          hud: { 'consultas-iguais': 9000, 'p99-produto': 4000 },
        },
        {
          id: 'sortear',
          label: 'Sortear a validade; servir a cópia antiga',
          consequence: 'Com 10 min e até 20% para mais ou para menos, os vencimentos se espalham por 4 min: 300 ÷ 240 s ≈ 1,3 por segundo. Em cada um, uma busca por instância renova (30) e os outros pedidos levam a cópia antiga.',
          hud: { 'consultas-iguais': 30, 'p99-produto': 60 },
        },
        {
          id: 'replicas',
          label: 'Mais réplicas, só para a madrugada',
          consequence: 'As réplicas novas recebem as mesmas 9.000 consultas às 0h10, divididas por mais máquinas: a página ainda chega a ≈2 s.',
          hud: { 'consultas-iguais': 9000, 'p99-produto': 2000 },
          scene: { update: [{ id: 'replicas', meta: 'A, B, C e D' }] },
        },
      ],
      recommended: 'sortear',
      explanation: ['Trezentas cópias gravadas juntas vencem juntas: uma avalanche no cache. A validade com sorteio espalha os vencimentos, e servir o velho enquanto renova tira a espera de quem chega no segundo da renovação.'],
      diff: [{ op: '+', text: 'Validade 10 min ± 20%; servir a antiga' }],
      hud: { 'consultas-iguais': 30, 'p99-produto': 60 },
      scene: {
        update: [{ id: 'cache', meta: 'vencem espalhados' }],
        trace: [
          { link: 'app-cache', kind: 'hit', note: 'cópia antiga' },
          { link: 'app-replicas', kind: 'req', note: '30 renovam' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache'],
      objetivo: 0,
    },
    {
      id: 'primario-cai',
      kind: 'decisao',
      short: '0h20',
      title: '0h20: o primário cai',
      prompt: 'À 0h20, com 20 compras e 300 itens de carrinho por segundo, o primário cai. O que preparar para a queda do primário no pico?',
      body: ['O painel passa a mostrar as escritas que o novo banco não tem.'],
      options: [
        {
          id: 'comum',
          label: 'Troca automática para a réplica comum mais em dia no momento',
          consequence: 'As sondas confirmam, o antigo é cortado e a réplica é promovida em ≈1 min. Mas a mais em dia está ≈2 s atrás no pico: 320 escritas por segundo × 2 s = 640 escritas somem, entre elas ≈40 compras pagas sem pedido.',
          hud: { 'sem-vender': 1, perdidas: 640 },
        },
        {
          id: 'sincrona',
          label: 'Troca automática para uma réplica síncrona, na outra sala',
          consequence: 'O primário passa a esperar a réplica A: só diz "gravado" depois que ela também gravou (≈2 ms a mais por compra). Na queda, as sondas confirmam, o antigo é cortado e a A é promovida em ≈1 min, sem perder nada.',
          hud: { 'sem-vender': 1, perdidas: 0 },
        },
        {
          id: 'mao',
          label: 'O plantão troca à mão, já que é uma noite só',
          consequence: 'O plantão está acordado, mas conferir e trocar leva ≈40 min, no meio da maior venda do ano. E a réplica que ele promove é a comum: as mesmas 640 escritas somem.',
          hud: { 'sem-vender': 40, perdidas: 640 },
          scene: { update: [{ id: 'app', meta: 'espera o plantão' }] },
        },
      ],
      recommended: 'sincrona',
      explanation: ['Na Vó Nena, com 2 escritas por segundo e 50 ms de atraso, perder 0,1 comentário por queda era aceitável. Aqui, com o atraso do pico, a conta das escritas perdidas na troca dá 640, com compras pagas: a réplica síncrona as zera, pelo preço de ≈2 ms em cada escrita. As sondas e o corte do antigo evitam dois primários ao mesmo tempo.'],
      diff: [
        { op: '+', text: 'Réplica A síncrona, na outra sala' },
        { op: '~', text: '0h20: A promovida em ≈1 min' },
      ],
      hud: { 'sem-vender': 1, perdidas: 0 },
      scene: {
        removeLinks: ['app-primario', 'app-replicas', 'primario-replicas'],
        update: [
          { id: 'primario', state: 'falha', label: 'Primário antigo', meta: 'cortado' },
          { id: 'replicas', label: 'Novo primário', meta: 'e a réplica B', parts: ['ex-réplica A', 'réplica B'] },
        ],
        add: [{ id: 'vigias', kind: 'nota', label: 'Sondas em 3 lugares: 2 de 3 confirmam', col: 4, row: 2 }],
        addLinks: [{ id: 'app-novo', from: 'app', to: 'replicas', label: 'escrita e leitura' }],
        trace: [
          { link: 'app-novo', kind: 'req', note: 'comprar' },
          { link: 'app-novo', kind: 'res', reverse: true, note: 'gravado' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover'],
      objetivo: 3,
    },
    {
      id: 'cache-cai',
      kind: 'decisao',
      short: 'Vazio',
      title: 'E se o cache cair inteiro?',
      prompt: 'Se o cache reiniciar no meio do pico, ele volta vazio. A cópia de 2 s nas instâncias ainda segura a air fryer, mas os outros 299 produtos, abertos ≈2.300 vezes por segundo, mandam ≈7.000 pedidos por segundo ao banco. O que fazer antes da noite?',
      body: ['O painel mostra o tempo sem vender e a latência p99 da página do produto.'],
      conceitos: [
        {
          id: 'cache-de-capacidade',
          termo: 'Cache que segura o sistema',
          texto: 'Um cache sem o qual o banco não aguenta a carga: se ele esvazia, o sistema cai. Deixa de ser só para ficar rápido e vira parte da capacidade (por isso, cache de capacidade).',
          formas: ['cache de capacidade', 'caches que seguram o sistema'],
        },
      ],
      options: [
        {
          id: 'confiar',
          label: 'Seguir como está: o cache reinicia pouco',
          consequence: 'No dia em que reiniciar, as réplicas recebem ≈7.000 pedidos por segundo e caem; o site fica fora, como no ano passado.',
          hud: { 'sem-vender': 40, 'p99-produto': null },
          scene: { update: [{ id: 'cache', state: 'falha', meta: 'vazio' }] },
        },
        {
          id: 'testar',
          label: 'Testar com o cache vazio e descartar o excesso',
          consequence: 'Um teste de carga com o cache vazio mostra que as réplicas aguentam ≈2.000 pedidos por segundo. Se o cache esvaziar, o App descarta o excesso, mostrando "tente de novo em 1 minuto" a parte das pessoas, até o cache encher de novo, em ≈1 min.',
          hud: { 'sem-vender': 1, 'p99-produto': 300 },
        },
        {
          id: 'replicas',
          label: 'Réplicas suficientes para o caso de o cache sumir',
          consequence: 'As réplicas aguentam ≈1.000 pedidos por segundo cada: para ≈7.000 sem cache, seriam ≈7 réplicas pagas a noite toda, paradas enquanto o cache funciona.',
          hud: { 'sem-vender': 1, 'p99-produto': 60 },
          scene: { update: [{ id: 'replicas', meta: '+5 réplicas' }] },
        },
      ],
      recommended: 'testar',
      explanation: [
        'Nesta noite, o cache é um **cache que segura o sistema**: sem ele, o banco não aguenta. Quem depende assim de um cache testa a noite sem ele (o teste de carga do módulo 11) e combina o que fazer se ele sumir: descartar carga até as cópias voltarem.',
        'Pagar réplicas para o pior caso também funciona, e custa caro todas as noites.',
      ],
      diff: [
        { op: '+', text: 'Teste de carga com o cache vazio' },
        { op: '+', text: 'Cache vazio: descartar o excesso' },
      ],
      hud: { 'sem-vender': 1, 'p99-produto': 300 },
      scene: {
        update: [{ id: 'app', meta: 'descarta o excesso' }],
        trace: [
          { link: 'app-cache', kind: 'req', note: 'vazio' },
          { link: 'app-novo', kind: 'req', note: 'leitura: 2.000/s' },
          { link: 'clientes-app', kind: 'falha', reverse: true, note: 'tente em 1 min' },
        ],
      },
      pratica: {
        text: 'Onde isso aparece na prática:',
        techs: ['teste de carga com o cache esvaziado', 'Redis com réplica e reinício gradual', 'descarte de carga no App quando a taxa de acerto cai'],
      },
      aprofundar: ['escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache'],
      objetivo: 3,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Na noite da eleição, a página de resultados de um portal de notícias é lida 50 mil vezes por segundo e muda a cada urna apurada. Como servir?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'app',
          label: 'Montar no App a cada leitura, com o resultado do momento',
          consequence: '50 mil montagens por segundo da mesma página: o banco cai na primeira hora.',
          hud: {},
        },
        {
          id: 'borda',
          label: 'Na borda, por 5 s, com uma busca só para renovar',
          consequence: 'Isso: o resultado tem até 5 s de atraso, e o App recebe uma busca a cada 5 s por ponto da borda.',
          hud: {},
        },
        {
          id: 'longa',
          label: 'Na borda com validade de 10 min, para aliviar o banco',
          consequence: 'Dez minutos de atraso numa apuração é notícia velha.',
          hud: {},
        },
      ],
      recommended: 'borda',
      explanation: ['Uma página igual para todos, muito lida, que muda sempre: na borda com validade curta, e uma busca só renovando de cada vez.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'A noite em que só se lia',
      body: [
        'A página foi para a borda, e a air fryer, chave quente, ficou 2 s na memória de cada instância: a máquina de cache foi de 10.000 para 15 pedidos por segundo. Os preços da 0h foram montados antes e gravados por cima (**aquecer o cache antes do pico**), com validade sorteada para não vencerem juntos às 0h10.',
        'O **preço exibido e o preço cobrado** saem de lugares diferentes: a tela, do cache; o checkout, do primário. O estoque da compra e o carrinho de quem acabou de mexer nele também. Uma réplica síncrona levou a queda das 0h20 sem perder compra, e o **cache que segura o sistema** foi testado vazio antes da noite.',
      ],
      callout: { tone: 'ideia', text: 'Para cada número na tela, pergunte: ele só mostra, ou decide alguma coisa? O que só mostra pode vir de uma cópia.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
