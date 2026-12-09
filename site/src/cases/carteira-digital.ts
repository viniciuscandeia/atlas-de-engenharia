import type { Case, MetricDef } from './types';
import { metricasGlobal } from './licoes-escala-global';

// Caso que fecha o módulo 26. Roteiro em docs/planejamento/modulos/26-escala-global-e-desastres.md.
// Contas: 10 M carteiras usadas por dia × 3 = 30 M transferências por dia; 30 M ÷ 86.400 ≈ 350 por segundo, pico 5× = 1.750.
// ≈ 7 gravações por transferência ≈ 12.000 por segundo no pico: cabe num primário; células e regiões entram por
// estrago e continuidade, não por volume. ≈ 3 linhas de razão por transferência × 30 M = 90 M × 150 B ≈ 13,5 GB por dia.
// Regiões (deste caso): São Paulo, Rio (≈ 8 ms de ida e volta) e Brasília (≈ 25 ms de São Paulo).
// Ana tem R$ 500 no passo dos dois toques: 500 − 125,50 − 300 = 74,50; três gravações sem condição dão −51.
// Custo de máquinas: 100.000 (hoje) → 130.000 (três zonas) → 190.000 (plano das metas: razão em três regiões e API em duas)
// → 209.000 (células). Tempos, taxas e custos são ilustrativos. Estados no painel: 0 = ok, 1 = em risco, 2 = violado.

const metricas = {
  dinheiro: { id: 'dinheiro-errado', curto: 'Centavo', label: 'Dinheiro perdido, duplicado ou inventado?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'moedas' },
  p99: { id: 'p99-transferencia', curto: 'Transferência', label: 'p99 da transferência, do nosso lado', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  foraZona: { id: 'fora-zona-carteira', curto: 'Zona fora', label: 'Tempo sem transferir numa queda de zona', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'relogio' },
  foraRegiao: { id: 'fora-regiao-carteira', curto: 'Região fora', label: 'Tempo sem transferir numa perda de região', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'dec1', icon: 'relogio' },
  perdidos: { id: 'lancamentos-perdidos', curto: 'Perdidos', label: 'Lançamentos confirmados que somem numa perda de região', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
  devolvidos: { id: 'creditos-devolvidos', curto: 'Devolvidos', label: 'Créditos de outros bancos devolvidos com uma região isolada', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'voltar' },
  ordens: { id: 'ordens-de-dono-antigo', curto: 'Ordens velhas', label: 'Ordens de um enviador antigo aceitas, por mês', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  raio: { id: 'raio-carteiras', curto: 'Raio', label: 'Carteiras atingidas na primeira onda de uma mudança ruim', unit: '%', origem: 'calculado', better: 'down', format: 'dec1', icon: 'alvo' },
  quente: { id: 'p99-conta-quente', curto: 'Conta quente', label: 'p99 dos pagamentos ao varejista mais movimentado', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
} satisfies Record<string, MetricDef>;

const m = metricas;

export const carteiraDigital = {
  id: 'carteira-digital-com-transferencia-instantanea',
  locale: 'pt-br',
  title: 'Carteira digital com transferência instantânea',
  summary: 'Dinheiro que muda de mão em segundos, mesmo com uma região fora.',
  minutes: 35,
  formato: 'caso',
  modulo: '26-escala-global-e-desastres',
  objetivos: [
    'Gravar cada centavo uma vez só, com toque duplo e com outro banco que não responde',
    'Espalhar o razão e a API por zonas e regiões, com metas de tempo fora e de perda por parte',
    'Decidir o que uma região isolada faz, e barrar quem mandava antes da troca',
    'Limitar o estrago de uma mudança ruim e provar, o tempo todo, que o dinheiro fecha',
  ],
  premises: [
    { id: 'P1', text: 'Trocado, carteira digital: 50 milhões de carteiras, 10 milhões usadas por dia, ≈ 3 transferências cada: 30 milhões por dia. 30.000.000 ÷ 86.400 ≈ 350 por segundo; no pico, 5× isso, ≈ 1.750.' },
    { id: 'P2', text: 'Cada transferência faz ≈ 7 gravações (lançamento, chave, saldo, extrato, aviso): ≈ 12.000 por segundo no pico, que cabem num primário bem dimensionado. O razão guarda ≈ 3 linhas por transferência (2 entre carteiras, 4 para outro banco): 90 milhões por dia × 150 B ≈ 13,5 GB por dia.' },
    { id: 'P3', text: '≈ 40% das transferências vão para outros bancos, pelo trilho da transferência instantânea, que pede resposta em segundos. A nossa parte: p99 abaixo de 1 s.' },
    { id: 'P4', text: 'Regiões da nuvem usadas neste caso: São Paulo, Rio (≈ 8 ms de ida e volta) e Brasília (≈ 25 ms de São Paulo).' },
    { id: 'P5', text: 'Hoje tudo roda numa zona de São Paulo, com o primário do razão e a réplica síncrona lado a lado. Custo de máquinas: R$ 100.000 por mês.' },
  ],
  metrics: [m.dinheiro, m.p99, m.foraZona, m.foraRegiao, m.perdidos, m.devolvidos, m.ordens, m.raio, m.quente, metricasGlobal.custo],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Nenhum centavo a mais, nenhum a menos',
      body: [
        'A **Trocado** pede: "Somos uma carteira digital: 50 milhões de carteiras, 10 milhões usadas por dia. O cliente manda dinheiro para outra carteira ou, pelo trilho da transferência instantânea, que liga os bancos, para outro banco. No ano passado a região ficou 3 h fora, e ninguém pagou nada; noutra vez, um deploy ruim derrubou todo mundo. Não podemos perder, duplicar nem inventar um centavo."',
        'São ≈ 1.750 transferências por segundo no pico. Volume cabe num banco; o difícil é continuar com uma região fora.',
      ],
      callout: { tone: 'ideia', text: 'Aqui não há doca que guarde a viagem perdida: um lançamento confirmado que some é dinheiro de alguém.' },
      diff: [
        { op: '+', text: 'Carteira digital: 30 milhões de transferências por dia' },
        { op: '~', text: 'Tudo numa zona de São Paulo' },
      ],
      hud: { 'dinheiro-errado': null, 'p99-transferencia': 300, 'fora-zona-carteira': 180, 'fora-regiao-carteira': 180, 'lancamentos-perdidos': null, 'creditos-devolvidos': null, 'ordens-de-dono-antigo': null, 'raio-carteiras': 100, 'p99-conta-quente': null, 'custo-mes': 100000 },
      hudTargets: { 'dinheiro-errado': 0, 'p99-transferencia': 1000, 'fora-regiao-carteira': 5, 'lancamentos-perdidos': 0, 'raio-carteiras': 15 },
      scene: {
        add: [
          { id: 'clientes', kind: 'pessoas', label: 'Clientes', col: 0, row: 2 },
          { id: 'entrada', kind: 'balanceador', label: 'Balanceador', col: 1, row: 2 },
          { id: 'trilho', kind: 'externo', label: 'Trilho', col: 1, row: 0, meta: 'outros bancos' },
          { id: 'api', kind: 'servico', label: 'API', col: 2, row: 0, meta: 'uma zona', zona: 'São Paulo' },
          { id: 'razao', kind: 'banco', label: 'Razão', col: 3, row: 0, meta: 'primário e síncrona juntos', zona: 'São Paulo' },
        ],
        addLinks: [
          { id: 'clientes-entrada', from: 'clientes', to: 'entrada', label: 'transferir' },
          { id: 'entrada-api', from: 'entrada', to: 'api' },
          { id: 'api-razao', from: 'api', to: 'razao', label: 'lança' },
          { id: 'api-trilho', from: 'api', to: 'trilho', label: 'ordens' },
        ],
        trace: [
          { link: 'clientes-entrada', kind: 'req', note: 'R$ 125,50' },
          { link: 'entrada-api', kind: 'req' },
          { link: 'api-razao', kind: 'req', note: 'lança' },
        ],
      },
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Razão de partidas dobradas?',
      prompt: 'A Ana manda R$ 125,50 para o Bruno, os dois na Trocado. Como isso entra no razão?',
      body: ['Uma pergunta do módulo 7, antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'saldos',
          label: 'Atualizar os dois saldos na tabela de carteiras, numa transação',
          consequence: 'O saldo muda, mas não fica escrito por quê: na primeira divergência, ninguém consegue refazer a conta.',
          hud: {},
        },
        {
          id: 'lancamento',
          label: 'Um lançamento com duas linhas que somam zero',
          consequence: 'Isso: −125,50 na carteira da Ana, +125,50 na do Bruno, juntas e para sempre. O saldo é a soma das linhas.',
          hud: {},
        },
        {
          id: 'extratos',
          label: 'Uma linha em cada extrato, gravadas uma depois da outra',
          consequence: 'Se a segunda não grava, o dinheiro saiu da Ana e não chegou ao Bruno, e nada no razão mostra isso.',
          hud: {},
        },
      ],
      recommended: 'lancamento',
      explanation: ['Partidas dobradas: todo lançamento soma zero, e só se acrescenta, nunca se edita. Tudo o que vem depois neste caso protege essa soma.'],
      aprofundar: ['componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'dois-toques',
      kind: 'decisao',
      short: 'Toques',
      title: 'Dois toques, um saldo',
      prompt: 'A Ana toca duas vezes em "enviar", e no mesmo segundo um boleto agendado usa o mesmo saldo. Como o débito é gravado?',
      body: [
        'A Ana tem R$ 500 e manda R$ 125,50. O boleto é de R$ 300. O celular repete o pedido quando a rede oscila.',
        'O painel mostra se dinheiro foi perdido, duplicado ou inventado, e o p99 da transferência.',
      ],
      options: [
        {
          id: 'le-e-grava',
          label: 'Lê o saldo, confere se cobre e grava o débito logo em seguida',
          consequence: 'Os três pedidos leem R$ 500 ao mesmo tempo, os três cobrem, os três gravam: o envio sai duas vezes e a carteira fica em R$ −51 (500 − 251 − 300).',
          hud: { 'dinheiro-errado': 2, 'p99-transferencia': 300 },
          scene: { update: [{ id: 'razao', state: 'falha', meta: 'saldo −51' }] },
        },
        {
          id: 'chave-depois',
          label: 'Débito só se o disponível cobre; a chave do pedido gravada em seguida, à parte',
          consequence: 'O saldo nunca fica negativo. Mas a instância cai entre o débito e a chave; o celular repete antes do boleto, a chave não existe: o envio sai duas vezes (sobram R$ 249), e o boleto, que cabia, é recusado.',
          hud: { 'dinheiro-errado': 2, 'p99-transferencia': 300 },
        },
        {
          id: 'mesma-transacao',
          label: 'Débito só se o disponível cobre, e a chave do pedido na mesma transação',
          consequence: 'O segundo toque acha a chave e devolve a mesma resposta; o boleto cabe e passa: sobram R$ 74,50. Ou tudo grava, ou nada grava.',
          hud: { 'dinheiro-errado': 0, 'p99-transferencia': 300 },
        },
      ],
      recommended: 'mesma-transacao',
      explanation: [
        'É a escrita condicional (módulo 3), "só se o disponível cobre", e a chave de idempotência (módulo 7) gravada na mesma transação do lançamento. Separar as duas gravações abre uma janela em que uma existe e a outra não.',
      ],
      diff: [
        { op: '+', text: 'Débito condicional ao disponível' },
        { op: '+', text: 'Chave do pedido na mesma transação' },
      ],
      hud: { 'dinheiro-errado': 0, 'p99-transferencia': 300 },
      scene: {
        update: [{ id: 'razao', parts: ['lançamentos', 'chaves dos pedidos'] }],
        trace: [
          { link: 'entrada-api', kind: 'req', note: '2º toque' },
          { link: 'api-razao', kind: 'res', reverse: true, note: 'chave já existe' },
        ],
      },
      aprofundar: ['apis-e-contratos/12-idempotency-keys'],
      objetivo: 0,
    },
    {
      id: 'tres-zonas',
      kind: 'decisao',
      short: 'Zonas',
      title: 'Três zonas para o razão',
      prompt: 'O primário do razão e a réplica síncrona estão lado a lado, numa zona só. Como espalhar o razão e a API?',
      body: [
        'Numa queda de zona, hoje, nada transfere até a energia voltar.',
        'O painel mostra o tempo sem transferir numa queda de zona, o p99 da transferência e o custo de máquinas.',
      ],
      options: [
        {
          id: 'separados',
          label: 'Primário numa zona, réplicas nas outras duas; API em três, cada a até 2/3',
          consequence: 'O primário confirma quando a primeira das duas réplicas grava. Cai uma zona: a API que sobra aguenta o pico, e a réplica com o último lançamento vira primário em ≈ 1 min, sem perder nada. Custo R$ 100.000 → R$ 130.000.',
          hud: { 'fora-zona-carteira': 1, 'p99-transferencia': 300, 'custo-mes': 130000 },
        },
        {
          id: 'juntos',
          label: 'API em três zonas; primário e síncrona juntos na zona mais rápida',
          consequence: 'A API sobrevive, mas a zona do razão leva as duas cópias: ou se espera a energia, ≈ 3 h, ou se promove uma cópia atrasada e se perdem lançamentos.',
          hud: { 'fora-zona-carteira': 180, 'p99-transferencia': 300, 'custo-mes': 120000 },
        },
        {
          id: 'escala',
          label: 'Três zonas, a API no tamanho exato do pico, e a escala automática cobre a queda',
          consequence: 'Cai uma zona: sobram 2/3 da API no pico, e as máquinas novas esperam um plano de controle engarrafado. p99 300 ms → ≈ 3 s por ≈ 15 min.',
          hud: { 'fora-zona-carteira': 1, 'p99-transferencia': 3000, 'custo-mes': 110000 },
        },
      ],
      recommended: 'separados',
      explanation: [
        'A mesma conta da Pedal Livre: com 3 zonas e uma perda tolerada, cada zona trabalha a no máximo 2/3 do que aguenta, e a folga já está ligada (estabilidade estática). Com uma réplica em cada outra zona, e a primeira das duas confirmando, perder qualquer zona não trava a escrita nem perde lançamento.',
      ],
      diff: [
        { op: '~', text: 'Primário numa zona, réplicas nas outras duas' },
        { op: '~', text: 'API em três zonas, cada uma a até 2/3' },
      ],
      hud: { 'fora-zona-carteira': 1, 'p99-transferencia': 300, 'custo-mes': 130000 },
      hudTargets: { 'fora-zona-carteira': 5 },
      scene: {
        update: [
          { id: 'api', meta: '3 zonas · até 2/3' },
          { id: 'razao', meta: 'primário e 2 réplicas, uma por zona' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/14-estabilidade-estatica-e-planos-de-controle-e-de-dados'],
      objetivo: 1,
    },
    {
      id: 'metas',
      kind: 'decisao',
      short: 'Metas',
      title: 'Metas por parte da carteira',
      prompt: 'A região de São Paulo pode cair inteira, como no ano passado. Que metas de volta e de perda para cada parte?',
      body: [
        'Partes: o razão (os lançamentos), o extrato que o cliente consulta e a análise de fraude pesada, que roda sobre o histórico.',
        'O painel mostra o tempo sem transferir numa perda de região, os lançamentos confirmados que somem e o custo de máquinas do plano.',
      ],
      options: [
        {
          id: 'iguais',
          label: 'A mesma meta para todas as partes: nada perdido e volta em minutos',
          consequence: 'Extrato e análise de fraude também passam a gravar em outras regiões antes de responder: p99 300 → 380 ms, e o plano custa + R$ 130.000 por mês.',
          hud: { 'fora-regiao-carteira': 5, 'lancamentos-perdidos': 0, 'p99-transferencia': 380, 'custo-mes': 260000 },
        },
        {
          id: 'por-parte',
          label: 'Razão sem perda e de volta em minutos; o resto com folga',
          consequence: 'Só o razão paga a cópia sem perda entre regiões. O extrato se refaz do razão; a fraude pesada se reconstrói do histórico em horas. O plano custa + R$ 60.000: o razão em mais duas regiões e a API também em outra.',
          hud: { 'fora-regiao-carteira': 5, 'lancamentos-perdidos': 0, 'p99-transferencia': 300, 'custo-mes': 190000 },
        },
        {
          id: 'backup',
          label: 'Cópia noturna de tudo em outra região, como já pede a auditoria interna',
          consequence: 'A auditoria fica feliz; o cliente, não. Perdida a região, volta a cópia da noite: até um dia de lançamentos, ≈ 30 milhões, e ≈ 9 h para montar tudo.',
          hud: { 'fora-regiao-carteira': 540, 'lancamentos-perdidos': 30000000, 'p99-transferencia': 300, 'custo-mes': 132000 },
        },
      ],
      recommended: 'por-parte',
      explanation: [
        'RTO e RPO por parte: o razão tem RPO zero e RTO de minutos; o extrato, RPO de minutos, porque se refaz do razão; a análise de fraude pesada, RTO de horas. Só a parte que não pode perder paga o preço de não perder.',
        'A cópia isolada da noite continua, para o comando errado. Os próximos passos mostram como o razão cumpre a meta.',
      ],
      diff: [
        { op: '+', text: 'Razão: nada perdido, de volta em minutos' },
        { op: '+', text: 'Extrato: minutos; fraude pesada: horas' },
      ],
      hud: { 'fora-regiao-carteira': 5, 'lancamentos-perdidos': 0, 'p99-transferencia': 300, 'custo-mes': 190000 },
      hudTargets: { 'custo-mes': 200000 },
      scene: {
        update: [{ id: 'razao', parts: ['lançamentos: sem perda', 'extrato: minutos'] }],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo'],
      objetivo: 1,
    },
    {
      id: 'outro-banco',
      kind: 'decisao',
      short: 'Banco',
      title: 'Enviar para outro banco',
      prompt: 'A Ana manda R$ 300 para uma conta em outro banco. O trilho às vezes demora ou não responde. Como debitar?',
      body: [
        'Sem resposta do trilho, a Trocado não sabe se o dinheiro chegou: é o resultado desconhecido do módulo 7.',
        'O painel mostra se dinheiro foi perdido, duplicado ou inventado.',
      ],
      conceitos: [
        {
          id: 'saldo-retido',
          termo: 'Saldo retido',
          texto: 'A parte do saldo separada para uma transferência em andamento: sai do disponível na hora, num lançamento para a conta de passagem, e só vira saída ou volta quando o resultado é conhecido.',
          formas: ['saldos retidos', 'valor retido'],
        },
      ],
      options: [
        {
          id: 'retem',
          label: 'Tira o valor do disponível na hora, num lançamento para a conta de passagem',
          consequence: 'Os R$ 300 saem do disponível já no pedido. Sem resposta, a transferência fica indefinida: a Trocado reenvia e consulta com o mesmo identificador e só conclui com resposta definitiva.',
          hud: { 'dinheiro-errado': 0 },
        },
        {
          id: 'no-fim',
          label: 'Debita só quando o trilho confirmar; até lá, o saldo fica como está',
          consequence: 'Enquanto o trilho pensa, a Ana gasta os mesmos R$ 300 em outra transferência. Quando a confirmação chega, o débito não cabe mais.',
          hud: { 'dinheiro-errado': 2 },
        },
        {
          id: 'devolve',
          label: 'Debita na hora e, se o trilho não responder em 10 s, devolve os R$ 300 à Ana',
          consequence: 'O trilho tinha pago, só demorou a avisar. A Ana recebeu a devolução e o amigo dela, o dinheiro: R$ 300 inventados.',
          hud: { 'dinheiro-errado': 2 },
          scene: { update: [{ id: 'trilho', state: 'falha', meta: 'pagou, e a Ana foi devolvida' }] },
        },
      ],
      recommended: 'retem',
      explanation: [
        'O **saldo retido** sai do disponível na hora, para a conta de passagem (módulo 7). Confirmado, a passagem vai à conta que liquida com o outro banco; recusado, volta à Ana. Sem resposta, nada se devolve às cegas: "não achei" no trilho não é "recusada". Só se devolve com resposta definitiva (recusada ou vencida), e a conciliação diária confere o resto.',
      ],
      diff: [
        { op: '+', text: 'Valor retido na conta de passagem' },
        { op: '~', text: 'Sem resposta: indefinida, consulta, depois conclui' },
      ],
      hud: { 'dinheiro-errado': 0 },
      scene: {
        update: [{ id: 'razao', parts: ['lançamentos', 'conta de passagem'] }],
        trace: [
          { link: 'api-razao', kind: 'req', note: 'retém R$ 300' },
          { link: 'api-trilho', kind: 'req', note: 'ordem' },
          { link: 'api-trilho', kind: 'falha', reverse: true, note: 'sem resposta' },
        ],
      },
      aprofundar: ['integracao-e-legado/11-reconciliacao-com-sistemas-externos'],
      objetivo: 0,
    },
    {
      id: 'tres-regioes',
      kind: 'decisao',
      short: 'Regiões',
      title: 'O razão sobrevive à perda de uma região',
      prompt: 'O razão não pode perder nenhum lançamento confirmado nem parar se uma região cair. Como copiá-lo entre regiões?',
      body: [
        'O Rio fica a ≈ 8 ms de São Paulo; Brasília, a ≈ 25 ms. No pico, o razão recebe ≈ 1.750 lançamentos por segundo.',
        'O painel mostra os lançamentos que somem numa perda de região, o tempo sem transferir, se dinheiro fica errado, o p99 e o custo.',
      ],
      options: [
        {
          id: 'continua',
          label: 'Primário em São Paulo e uma cópia contínua no Rio, ≈ 1 s atrás dele',
          consequence: 'Perdido São Paulo, o Rio assume sem o último segundo: ≈ 1.750 lançamentos que o cliente viu confirmados somem.',
          hud: { 'lancamentos-perdidos': 1750, 'fora-regiao-carteira': 5, 'dinheiro-errado': 2, 'p99-transferencia': 300, 'custo-mes': 170000 },
        },
        {
          id: 'sincrona-rio',
          label: 'Primário em São Paulo e uma síncrona no Rio, que confirma cada gravação',
          consequence: 'Nada se perde. Mas, perdido São Paulo, o Rio sozinho é 1 de 2 e não pode decidir que o primário morreu: a troca volta para o plantão, ≈ 40 min.',
          hud: { 'lancamentos-perdidos': 0, 'fora-regiao-carteira': 40, 'dinheiro-errado': 0, 'p99-transferencia': 308, 'custo-mes': 170000 },
        },
        {
          id: 'lider',
          label: 'Três regiões guardam o razão; um líder grava com 2 de 3 confirmando',
          consequence: 'O líder fica em São Paulo, onde está a maior parte da escrita. Cada lançamento espera a cópia do Rio: + ≈ 8 ms. Perdido São Paulo, Rio e Brasília elegem um líder novo e seguem, sem perder nada.',
          hud: { 'lancamentos-perdidos': 0, 'fora-regiao-carteira': 1, 'dinheiro-errado': 0, 'p99-transferencia': 308, 'custo-mes': 190000 },
        },
        {
          id: 'sem-lider',
          label: 'Três regiões, e qualquer uma grava quando 2 de 3 confirmam',
          consequence: 'Dois débitos do mesmo saldo chegam juntos a São Paulo e ao Rio, e cada um junta 2 confirmações: os grupos se cruzam, mas ninguém os pôs em ordem. Saldo negativo.',
          hud: { 'lancamentos-perdidos': 0, 'fora-regiao-carteira': 1, 'dinheiro-errado': 2, 'p99-transferencia': 308, 'custo-mes': 190000 },
        },
      ],
      recommended: 'lider',
      explanation: [
        'É o quórum com consenso: um líder põe os lançamentos em ordem, e cada um só vale quando 2 de 3 regiões o têm. Se o Rio cai, a confirmação vem de Brasília: + ≈ 25 ms, longe de 1 s. A região que fica sozinha para de debitar, porque só o lado com maioria decide.',
        'Brasília só vota e guarda o razão, sem atender a API: o voto dela é o que deixa perder uma região sem perder lançamento. E só o razão paga as idas e voltas entre regiões.',
      ],
      diff: [
        { op: '+', text: 'Razão em São Paulo, Rio e Brasília' },
        { op: '~', text: 'Líder em São Paulo; vale com 2 de 3' },
        { op: '~', text: 'Transferência: + ≈ 8 ms' },
      ],
      hud: { 'lancamentos-perdidos': 0, 'fora-regiao-carteira': 1, 'dinheiro-errado': 0, 'p99-transferencia': 308, 'custo-mes': 190000 },
      scene: {
        update: [{ id: 'razao', meta: 'líder · mandato 1' }],
        add: [
          { id: 'razao-rio', kind: 'banco', label: 'Razão', col: 3, row: 2, meta: 'vota e guarda', zona: 'Rio' },
          { id: 'razao-bsb', kind: 'banco', label: 'Razão', col: 4, row: 1, meta: 'só vota e guarda', zona: 'Brasília' },
        ],
        addLinks: [
          { id: 'razao-razao-rio', from: 'razao', to: 'razao-rio', label: '≈ 8 ms', dashed: true },
          { id: 'razao-razao-bsb', from: 'razao', to: 'razao-bsb', label: '≈ 25 ms', dashed: true },
        ],
        trace: [
          { link: 'api-razao', kind: 'req', note: 'lança' },
          { link: 'razao-razao-rio', kind: 'req', note: '2 de 3' },
          { link: 'api-razao', kind: 'res', reverse: true, note: 'confirmado' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada', 'sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes'],
      objetivo: 1,
    },
    {
      id: 'api-duas-regioes',
      kind: 'tradeoff',
      short: 'API',
      title: 'A API em duas regiões',
      body: [
        'A API atende em São Paulo e no Rio, as duas ao mesmo tempo. Extrato e saldo são lidos na cópia local de cada região, com a hora; o débito vai ao líder do razão.',
        'Na Pedal Livre, cada cidade tinha uma região dona. Aqui as três regiões ficam a menos de 25 ms, e o razão tem um líder só.',
        'A folga se conta pelas regiões que atendem: com 2, cada uma aguenta o pico inteiro, pico ÷ (2 − 1).',
      ],
      callout: { tone: 'cuidado', text: 'Brasília não tem API: contá-la na folga seria contar com quem não recebe ninguém.' },
      diff: [
        { op: '+', text: 'API no Rio, com folga para o pico inteiro' },
        { op: '~', text: 'Leitura local; débito vai ao líder' },
      ],
      hud: {},
      scene: {
        add: [{ id: 'api-rio', kind: 'servico', label: 'API', col: 2, row: 2, meta: '3 zonas', zona: 'Rio' }],
        addLinks: [
          { id: 'entrada-api-rio', from: 'entrada', to: 'api-rio' },
          { id: 'api-rio-razao-rio', from: 'api-rio', to: 'razao-rio', label: 'lê' },
          { id: 'api-rio-razao', from: 'api-rio', to: 'razao', label: 'débito' },
        ],
        trace: [
          { link: 'entrada-api-rio', kind: 'req', note: 'extrato' },
          { link: 'api-rio-razao-rio', kind: 'res', note: 'local' },
          { link: 'api-rio-razao', kind: 'req', note: 'débito ao líder' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/18-arquitetura-multi-regiao'],
      objetivo: 1,
    },
    {
      id: 'regiao-isolada',
      kind: 'decisao',
      short: 'Isolada',
      title: 'O Rio isolado por 15 min',
      prompt: 'O Rio perde a ligação com São Paulo e Brasília por 15 min. A API do Rio segue recebendo pedidos de clientes e créditos de outros bancos pelo trilho. O que ela faz?',
      body: [
        'O trilho entrega metade dos créditos pela ligação do Rio. Recusar um crédito devolve o dinheiro ao banco de origem.',
        'O painel mostra se dinheiro fica errado e os créditos devolvidos.',
      ],
      conceitos: [
        {
          id: 'receber-sem-coordenar',
          termo: 'Receber sem esperar o dono do saldo',
          texto: 'O que só soma, como um crédito, nunca deixa o saldo negativo: pode ser aceito sem o dono do saldo e lançado depois. O que tira, como um débito, precisa do dono. O crédito anotado só fica disponível quando é lançado.',
        },
      ],
      options: [
        {
          id: 'local',
          label: 'Debita e credita na cópia local do razão, e acerta tudo quando a rede voltar',
          consequence: 'A Ana gasta o mesmo saldo no Rio e em São Paulo. Quando a rede volta, a carteira dela tem duas histórias e saldo negativo.',
          hud: { 'dinheiro-errado': 2, 'creditos-devolvidos': 0 },
          scene: { update: [{ id: 'razao-rio', state: 'falha', meta: 'grava sozinho' }] },
        },
        {
          id: 'anota',
          label: 'Recusa os débitos; anota os créditos e os lança quando o razão responder',
          consequence: 'Débitos no Rio recebem "tente de novo", e quem alcança São Paulo segue por lá. Os créditos entram numa fila durável do Rio e aparecem como "a receber". Nada devolvido, nada errado.',
          hud: { 'dinheiro-errado': 0, 'creditos-devolvidos': 0 },
        },
        {
          id: 'recusa',
          label: 'Recusa débitos e créditos até a rede voltar',
          consequence: 'Nenhum centavo errado, mas metade dos créditos que chegam em 15 min volta ao banco de origem, e quem esperava receber liga reclamando.',
          hud: { 'dinheiro-errado': 0, 'creditos-devolvidos': 50 },
          scene: { update: [{ id: 'api-rio', state: 'falha', meta: 'recusa tudo' }] },
        },
      ],
      recommended: 'anota',
      explanation: [
        'É **receber sem esperar o dono do saldo**: crédito só soma, e a regra que nunca pode quebrar (saldo não negativo) não corre risco. A fila grava cada crédito em três zonas do Rio antes do "ok" ao trilho, com o identificador do trilho como chave; quando o razão volta, cada um é lançado uma vez.',
        'O crédito anotado não fica disponível para gastar até ser lançado. Se o Rio se perde antes de lançar, a conciliação diária com o trilho recupera esses créditos. O extrato do Rio mostra a cópia local, com a hora.',
      ],
      diff: [
        { op: '+', text: 'Créditos anotados numa fila durável do Rio' },
        { op: '~', text: 'Débitos no Rio: recusados enquanto isolado' },
      ],
      hud: { 'dinheiro-errado': 0, 'creditos-devolvidos': 0 },
      hudTargets: { 'creditos-devolvidos': 0 },
      scene: {
        update: [{ id: 'api-rio', parts: ['créditos anotados'], meta: 'isolada' }],
        addLinks: [{ id: 'trilho-api-rio', from: 'trilho', to: 'api-rio', label: 'créditos' }],
        trace: [
          { link: 'trilho-api-rio', kind: 'req', note: 'crédito' },
          { link: 'trilho-api-rio', kind: 'res', reverse: true, note: 'anotado' },
          { link: 'api-rio-razao', kind: 'falha', note: 'débito: sem líder' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes'],
      objetivo: 2,
    },
    {
      id: 'enviador-antigo',
      kind: 'decisao',
      short: 'Enviador',
      title: 'O enviador antigo acorda',
      prompt: 'Depois de uma troca de líder, o processo que mandava as ordens ao trilho na região antiga volta de uma pausa de 30 s, com 200 ordens na memória. O que impede que elas saiam?',
      body: [
        'Entre as 200, há ordens que a camada do trilho nunca registrou e que o enviador novo cancelou e devolveu à carteira. Se o antigo as manda agora, o dinheiro sai duas vezes.',
        'O painel mostra as ordens de enviador antigo aceitas por mês e se dinheiro fica errado.',
      ],
      options: [
        {
          id: 'confere',
          label: 'O enviador confere se ainda é o dono antes de cada ordem',
          consequence: 'A pausa pode cair entre conferir e mandar, ou a ordem pode ficar presa na rede: ≈ 3 por mês passam, cada uma um pagamento inventado.',
          hud: { 'ordens-de-dono-antigo': 3, 'dinheiro-errado': 2 },
        },
        {
          id: 'camada',
          label: 'A camada do trilho recusa dono com número menor',
          consequence: 'Cada troca de dono do envio traz um número maior. A camada grava cada ordem no razão só se o número for o maior já visto: as 200 do antigo são recusadas.',
          hud: { 'ordens-de-dono-antigo': 0, 'dinheiro-errado': 0 },
        },
        {
          id: 'id-novo',
          label: 'Cada nova tentativa leva um identificador novo, para o trilho não confundir as duas',
          consequence: 'O trilho passa a ver duas ordens diferentes para a mesma transferência, e paga as duas.',
          hud: { 'ordens-de-dono-antigo': 6, 'dinheiro-errado': 2 },
        },
      ],
      recommended: 'camada',
      explanation: [
        'É o token de cerca, conferido em quem executa: a camada na frente do trilho. Ela guarda o maior número numa escrita condicional no razão, que já sobrevive à perda de uma região, e não na memória de uma máquina.',
        'O enviador novo só devolve ordem que a camada nunca registrou, e a marca como cancelada, com o número 9, na mesma escrita condicional: a do 8 chega depois e é recusada. Ordem já registrada nunca volta à carteira sem resposta definitiva do trilho; é reenviada com o mesmo identificador, e o trilho paga uma vez.',
      ],
      diff: [
        { op: '+', text: 'Camada do trilho: número de dono conferido' },
        { op: '~', text: 'Mesmo identificador em toda repetição' },
      ],
      hud: { 'ordens-de-dono-antigo': 0, 'dinheiro-errado': 0 },
      scene: {
        add: [{ id: 'portao', kind: 'servico', label: 'Camada do trilho', col: 1, row: 1, meta: 'maior número: 9' }],
        removeLinks: ['api-trilho'],
        addLinks: [
          { id: 'api-portao', from: 'api', to: 'portao', label: 'ordens' },
          { id: 'portao-trilho', from: 'portao', to: 'trilho' },
        ],
        trace: [
          { link: 'api-portao', kind: 'falha', note: 'dono 8: recusada' },
          { link: 'api-portao', kind: 'req', note: 'dono 9' },
          { link: 'portao-trilho', kind: 'req', note: 'ordem' },
        ],
      },
      aprofundar: ['concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens'],
      objetivo: 2,
    },
    {
      id: 'deploy',
      kind: 'decisao',
      short: 'Deploy',
      title: 'O deploy que derrubou todos',
      prompt: 'No ano passado, um deploy ruim derrubou todas as carteiras. Como limitar quem sente o próximo?',
      body: [
        'Zonas e regiões não seguram uma versão com defeito: ela entra em todas as cópias.',
        'O painel mostra as carteiras atingidas na primeira onda de uma mudança ruim e o custo de máquinas.',
      ],
      options: [
        {
          id: 'por-regiao',
          label: 'Deploy uma região por vez: primeiro o Rio, depois São Paulo',
          consequence: 'A primeira onda pega todo cliente que cai no Rio: ≈ 50%. E o razão, que é um só para as três regiões, recebe a versão de uma vez.',
          hud: { 'raio-carteiras': 50, 'custo-mes': 190000 },
        },
        {
          id: 'mais-folga',
          label: 'Uma quarta zona em cada região e mais folga',
          consequence: 'A versão ruim chega à quarta zona como chegou às outras: 100%. Custo + R$ 25.000.',
          hud: { 'raio-carteiras': 100, 'custo-mes': 215000 },
        },
        {
          id: 'pequenas',
          label: 'Uma cópia isolada para cada grupo de 100 mil carteiras, 500 cópias ao todo',
          consequence: 'Primeira onda de 0,2%, mas 500 razões em três regiões cada, 500 pilhas para operar e um deploy que leva semanas: custo + ≈ 300%.',
          hud: { 'raio-carteiras': 0.2, 'custo-mes': 760000 },
        },
        {
          id: 'celulas',
          label: 'Oito cópias isoladas por faixa de contas e uma camada fina na frente',
          consequence: 'Cada cópia com API, razão em três regiões e fila próprios; a camada lê a conta e encaminha. A versão nova entra numa cópia, depois na seguinte: 100% → 12,5%. Custo + ≈ 10%.',
          hud: { 'raio-carteiras': 12.5, 'custo-mes': 209000 },
        },
      ],
      recommended: 'celulas',
      explanation: [
        'Arquitetura em células: a chave é a conta, o roteador de células lê a conta e consulta o mapa, guardado na última versão boa. Implantar célula por célula leva a primeira onda a 1 em 8, 12,5%.',
        'Oito é pouco para o custo crescer muito e bastante para um defeito não chegar a todos. Cada célula continua em três zonas e com o razão em três regiões.',
      ],
      diff: [
        { op: '+', text: '8 células por conta; roteador na frente' },
        { op: '~', text: 'Primeira onda: 100% → 12,5%' },
      ],
      hud: { 'raio-carteiras': 12.5, 'custo-mes': 209000 },
      hudTargets: { 'custo-mes': 230000 },
      scene: {
        update: [
          { id: 'entrada', label: 'Roteador de células', parts: ['conta → célula'] },
          { id: 'api', meta: 'célula 3 de 8' },
          { id: 'api-rio', meta: 'célula 3 de 8' },
        ],
        trace: [
          { link: 'clientes-entrada', kind: 'req', note: 'conta da Ana' },
          { link: 'entrada-api', kind: 'req', note: 'célula 3' },
        ],
      },
      aprofundar: ['resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto'],
      objetivo: 3,
    },
    {
      id: 'entre-celulas',
      kind: 'decisao',
      short: 'Células',
      title: 'A Ana na célula 3, o Bruno na 6',
      prompt: 'Com 8 células, 7 em cada 8 transferências entre carteiras cruzam células. A Ana está na 3; o Bruno, na 6. Como mover o dinheiro?',
      body: [
        'Cada célula tem o seu razão; nenhuma transação abraça as duas de graça.',
        'O painel mostra se dinheiro fica errado e o p99 da transferência.',
      ],
      conceitos: [
        {
          id: 'transferencia-entre-celulas',
          termo: 'Transferência entre células em duas etapas',
          texto: 'Mover valor de uma célula para outra sem transação entre elas: reservar na origem, creditar no destino com chave de idempotência, confirmar a reserva. As passagens das duas células se anulam; se o crédito falha de vez, a reserva volta.',
        },
      ],
      options: [
        {
          id: 'reserva',
          label: 'Reserva na 3, crédito com chave na 6, depois confirma a reserva',
          consequence: 'R$ 125,50 vão da Ana para a passagem da célula 3; a 6 credita o Bruno com a chave da transferência, a partir da passagem dela; a 3 confirma. As passagens das duas células se anulam. + ≈ 20 ms.',
          hud: { 'dinheiro-errado': 0, 'p99-transferencia': 330 },
        },
        {
          id: 'aviso',
          label: 'Debita na 3 e manda um aviso direto à 6, sem guardar nem chave',
          consequence: 'O aviso se perde numa queda, e o dinheiro some; ou chega duas vezes, e o Bruno recebe em dobro.',
          hud: { 'dinheiro-errado': 2, 'p99-transferencia': 320 },
        },
        {
          id: 'transacao',
          label: 'Uma transação que trava as duas células e grava os dois lados juntos',
          consequence: 'Funciona até o coordenador cair no meio: R$ 125,50 ficam presos, nem na Ana nem no Bruno, até alguém destravar. E cada transferência espera as duas células: p99 308 → 700 ms.',
          hud: { 'dinheiro-errado': 1, 'p99-transferencia': 700 },
        },
      ],
      recommended: 'reserva',
      explanation: [
        'A **transferência entre células em duas etapas** é uma saga (módulo 10): cada passo grava numa célula, com chave, e pode ser repetido. Se a 6 recusar de vez (carteira encerrada), a compensação devolve a reserva à Ana.',
        'As contas de passagem são conta transitória (módulo 7): a soma das passagens de todas as células que não volta a zero em minutos é alerta.',
      ],
      diff: [
        { op: '+', text: 'Reserva, crédito com chave, confirmação' },
        { op: '~', text: 'Passagens das células que se anulam' },
      ],
      hud: { 'dinheiro-errado': 0, 'p99-transferencia': 330 },
      scene: {
        update: [{ id: 'razao', parts: ['passagem: +125,50'] }],
        add: [{ id: 'cel-6', kind: 'banco', label: 'Célula 6', col: 4, row: 0, meta: 'razão em 3 regiões', parts: ['passagem: −125,50'] }],
        addLinks: [{ id: 'razao-cel-6', from: 'razao', to: 'cel-6', label: 'crédito com chave' }],
        trace: [
          { link: 'api-razao', kind: 'req', note: 'reserva' },
          { link: 'razao-cel-6', kind: 'req', note: 'crédito do Bruno' },
          { link: 'razao-cel-6', kind: 'res', reverse: true, note: 'ok' },
          { link: 'api-razao', kind: 'req', note: 'confirma' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos', 'sistemas-distribuidos-e-consistencia/15-saga'],
      objetivo: 3,
    },
    {
      id: 'conta-quente',
      kind: 'decisao',
      short: 'Quente',
      title: 'O varejista que recebe demais',
      prompt: 'Numa promoção, um grande varejista recebe ≈ 200 pagamentos por segundo, todos no mesmo saldo. O que fazer?',
      body: [
        'Cada lançamento trava a linha do saldo até as regiões confirmarem, ≈ 8 ms: uma linha aguenta ≈ 1.000 ÷ 8 = 125 por segundo, um depois do outro.',
        'O painel mostra o p99 dos pagamentos ao varejista e se dinheiro fica errado.',
      ],
      options: [
        {
          id: 'fila',
          label: 'Enfileirar os pagamentos ao varejista e lançar um de cada vez',
          consequence: 'Chegam 200 por segundo e saem 125: a fila cresce 75 por segundo. Em 1 min de promoção, ≈ 36 s de espera, e só cresce.',
          hud: { 'p99-conta-quente': 36000, 'dinheiro-errado': 0 },
        },
        {
          id: 'fatias',
          label: 'Dividir o saldo do varejista em 16 fatias',
          consequence: '≈ 12 por segundo em cada fatia, longe das 125. O saldo é a soma das fatias; um saque tira de uma fatia, ou junta várias. p99 ≈ 330 ms.',
          hud: { 'p99-conta-quente': 330, 'dinheiro-errado': 0 },
        },
        {
          id: 'memoria',
          label: 'Somar os pagamentos em memória e lançar o total no razão a cada segundo',
          consequence: 'Rápido, até a instância cair com um segundo de pagamentos somados só na memória: confirmados ao cliente e perdidos no razão.',
          hud: { 'p99-conta-quente': 310, 'dinheiro-errado': 2 },
        },
      ],
      recommended: 'fatias',
      explanation: [
        'É o contador fragmentado do módulo 14, aplicado a um saldo: crédito só soma, então cada fatia recebe sem esperar as outras. Nenhuma fatia fica negativa, então a soma também não.',
        'As contas internas mais tocadas também passam do limite: a de passagem de cada célula recebe ≈ 88 envios para outros bancos por segundo, com duas linhas cada, ≈ 175. Elas usam as mesmas fatias.',
      ],
      diff: [
        { op: '+', text: 'Saldo do varejista em 16 fatias' },
        { op: '~', text: 'p99 do varejista: ≈ 330 ms' },
      ],
      hud: { 'p99-conta-quente': 330, 'dinheiro-errado': 0 },
      hudTargets: { 'p99-conta-quente': 1000 },
      scene: {
        update: [{ id: 'razao', parts: ['célula 3', 'varejista: 16 fatias'] }],
      },
      aprofundar: ['banco-de-dados/13-locks-e-contencao-no-banco'],
      objetivo: 3,
    },
    {
      id: 'provar',
      kind: 'solucao',
      short: 'Provar',
      title: 'Provar que o dinheiro fecha',
      body: [
        'Um **verificador contínuo das regras do dinheiro** confere sem parar, em cada célula: as linhas do razão somam zero e cada saldo é a soma dos seus lançamentos. Uma conferência geral soma as passagens de todas as células, que se anulam. Tudo fica gravado, com a hora.',
        'Num domingo, a equipe tirou de verdade a região de São Paulo. Rio e Brasília elegeram um líder novo, e as transferências voltaram em **40 s**. O razão novo tinha até o último lançamento confirmado, conferido contra as chaves dos pedidos e os recibos do trilho.',
      ],
      conceitos: [
        {
          id: 'verificador-de-invariantes',
          termo: 'Verificador contínuo das regras do dinheiro',
          texto: 'Um processo que confere o tempo todo, e não só no fechamento, as regras que nunca podem quebrar: soma zero, saldo igual aos lançamentos, passagens que se anulam entre células. Guarda cada conferência e avisa na primeira diferença.',
        },
      ],
      callout: { tone: 'ideia', text: 'Teste diz que o código estava certo ontem; o verificador diz que o dinheiro está certo agora.' },
      diff: [
        { op: '+', text: 'Verificador por célula e geral, com histórico' },
        { op: '~', text: 'Ensaio: São Paulo fora, 40 s, nada perdido' },
      ],
      hud: { 'fora-regiao-carteira': 0.7, 'lancamentos-perdidos': 0 },
      scene: {
        add: [{ id: 'verificador', kind: 'servico', label: 'Verificador', col: 0, row: 1, meta: 'soma zero?' }],
        addLinks: [{ id: 'verificador-razao', from: 'verificador', to: 'razao', label: 'confere', dashed: true }],
        update: [{ id: 'razao', state: 'falha', meta: 'ensaio: região fora' }],
        trace: [
          { link: 'api-rio-razao-rio', kind: 'req', note: 'Rio é o líder' },
          { link: 'verificador-razao', kind: 'req', note: 'nada perdido' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/18-razao-contabil-de-partidas-dobradas', 'resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo'],
      objetivo: 3,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, o mesmo raciocínio',
      prompt: 'Um programa de pontos de uma companhia aérea guarda o saldo de pontos em três regiões, com um líder e 2 de 3 confirmando. Uma região fica isolada. O que ela aceita?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu neste módulo.'],
      options: [
        {
          id: 'acumulo',
          label: 'Acúmulo anotado e lançado depois; resgate, só com o líder',
          consequence: 'Isso: somar pontos não quebra nenhuma regra e pode esperar o líder; gastar precisa dele.',
          hud: {},
        },
        {
          id: 'tudo',
          label: 'Acúmulo e resgate na cópia local, acertando quando a rede voltar',
          consequence: 'O cliente resgata a mesma passagem com os mesmos pontos nas duas regiões.',
          hud: {},
        },
        {
          id: 'nada',
          label: 'Nada, até a rede voltar',
          consequence: 'Os pontos de quem voou somem por horas, e o cliente liga achando que perdeu.',
          hud: {},
        },
      ],
      recommended: 'acumulo',
      explanation: ['O que só soma pode ser aceito sem o dono do saldo e lançado depois, com chave; o que tira passa pelo líder, e o lado isolado recusa.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Uma região fora, nenhum centavo errado',
      body: [
        'Débito condicional e chave na mesma transação; **saldo retido** para outro banco; o razão em três regiões com líder e 2 de 3, + 8 ms por transferência; **receber sem esperar o dono do saldo** no lado isolado; o número de dono na camada do trilho; 8 células, com a **transferência entre células em duas etapas** e o saldo quente em fatias.',
        'O **verificador contínuo das regras do dinheiro** e o ensaio provam: São Paulo fora, 40 s, nenhum lançamento perdido, por R$ 209.000 por mês.',
      ],
      callout: { tone: 'ideia', text: 'Cada garantia tem preço: pague onde a regra não pode quebrar, e só ali.' },
      diff: [],
      hud: {},
      scene: { update: [{ id: 'razao', state: 'ok', meta: 'São Paulo de volta' }] },
    },
  ],
} satisfies Case;
