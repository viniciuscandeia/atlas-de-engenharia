import type { Case, MetricDef } from './types';
import { metricasMudar } from './licoes-mudar';

// Caso que fecha o módulo 06. Roteiro em docs/planejamento/modulos/06-mudar-sem-derrubar.md.
// Pedidos errados, erros por deploy e minutos fora do ar saem das premissas (contas fechadas); tempos de
// investigação e de volta são ilustrativos. Na noite: 50 pedidos por minuto, 1 em 20 com o cupom da promoção.

const M = {
  errados: { id: 'errados', curto: 'Errados', label: 'Pedidos com erro ou desconto errado na sexta', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'alvo' },
  travada: { id: 'travada', curto: 'Travada', label: 'Tabela de pedidos travada no deploy (previsto)', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'relogio' },
  apagados: { id: 'apagados', curto: 'Apagados', label: 'Pedidos apagados ou não feitos', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
  parado: { id: 'parado', curto: 'Fora', label: 'Minutos fora do ar nesta semana', unit: 'min', origem: 'calculado', better: 'down', format: 'int', icon: 'relogio' },
} satisfies Record<string, MetricDef>;

export const noiteDaPromocao = {
  id: 'a-noite-da-promocao',
  locale: 'pt-br',
  title: 'A noite da promoção',
  summary: 'O deploy de sexta quebra só parte dos pedidos.',
  minutes: 30,
  formato: 'caso',
  modulo: '06-mudar-sem-derrubar',
  objetivos: [
    'Testar a versão e a mudança de tabela num lugar que se comporta como a produção',
    'Pôr a versão no ar longe do pico, aos poucos e sem erros na troca',
    'Ligar a novidade da noite aos poucos, com um jeito de desligar',
    'Quando der errado, voltar em minutos e cuidar do que voltar não desfaz',
  ],
  premises: [
    { id: 'P1', text: 'Loja on-line de utilidades domésticas. Num dia comum, ≈3.000 pedidos em ≈15 horas de movimento: ≈200 por hora (≈3,3 por minuto). Cada pedido faz ≈20 requisições: à tarde, ≈66 requisições por minuto.' },
    { id: 'P2', text: 'Promoção de sexta, das 20h à meia-noite: ≈12.000 pedidos, 3.000 por hora (50 por minuto), 15 vezes a hora comum.' },
    { id: 'P3', text: 'O App roda em 6 instâncias atrás de um balanceador, com banco; os e-mails de confirmação saem por uma fila de tarefas. A tabela de pedidos tem 2 milhões de linhas.' },
    { id: 'P4', text: 'Ano passado: o deploy das 18h parou o site 3 min (3 × 3,3 ≈ 10 pedidos) e trouxe um defeito que quebrava 40% dos pedidos com cupom. Como ≈7,5% dos pedidos usam cupom, eram 3% do total: ≈12 pedidos das 18h03 às 20h e, na promoção, 50 × 3% = 1,5 por minuto. O suporte percebeu às 21h; a volta saiu às 21h30: 90 × 1,5 = 135. Total: ≈157 pedidos.' },
    { id: 'P5', text: 'Este ano, o cupom da promoção (SEXTA20, 20% de desconto) vale das 20h à meia-noite. ≈1 em 20 pedidos da noite o usa: 2,5 por minuto.' },
  ],
  metrics: [M.errados, metricasMudar.recuperar, metricasMudar.vazamento, M.travada, M.parado, metricasMudar.errosDeploy, metricasMudar.exposicao, M.apagados],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Não quero perder a noite',
      body: [
        'Uma loja on-line de utilidades domésticas faz ≈200 pedidos por hora num dia comum. Sexta, das 20h à meia-noite, é a maior promoção do ano: 3.000 pedidos por hora, 15 vezes o normal. O App roda em 6 instâncias atrás de um balanceador, com banco, e os e-mails de confirmação saem por uma fila de tarefas.',
        'A dona pede: "No ano passado, o deploy das 18h quebrou parte dos pedidos e só descobrimos às 21h, pelo suporte. Este ano não quero perder a noite."',
        'A conta do ano passado (P4): 3 min fora do ar às 18h e um defeito nos pedidos com cupom que ficou no ar até 21h30. ≈157 pedidos errados e 210 min até voltar ao normal.',
        'Este ano vai ao ar a versão 2.41: frete grátis acima de R$ 199 e a origem de cada cupom registrada no pedido, numa coluna nova da tabela de pedidos. O cupom da promoção, SEXTA20, é um cadastro na tabela de cupons, feito pelo marketing.',
      ],
      diff: [
        { op: '+', text: 'App 2.40 em 6 instâncias, banco, fila de e-mails' },
        { op: '+', text: 'Versão 2.41: frete grátis e origem do cupom' },
      ],
      hud: { errados: 157, recuperar: 210 },
      hudTargets: { errados: 70, recuperar: 30 },
      scene: {
        add: [
          { id: 'pessoa', kind: 'ator', label: 'Suporte', col: 0, row: 0, meta: 'viu às 21h' },
          { id: 'clientes', kind: 'cliente', label: 'Clientes', col: 0, row: 1 },
          { id: 'bal', kind: 'balanceador', label: 'Balanceador', col: 1, row: 1 },
          { id: 'pipeline', kind: 'servico', label: 'Pipeline', col: 2, row: 0, meta: 'versão 2.41' },
          { id: 'app', kind: 'servico', label: 'App 2.40', col: 2, row: 1, meta: '6 instâncias' },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 2, row: 2, parts: ['pedidos · 2 mi', 'cupons'] },
          { id: 'fila', kind: 'fila', label: 'Fila de e-mails', col: 3, row: 1 },
          { id: 'trab', kind: 'servico', label: 'Trabalhador', col: 4, row: 1, meta: 'confirmações' },
          { id: 'email', kind: 'externo', label: 'E-mail', col: 4, row: 2 },
        ],
        addLinks: [
          { id: 'pessoa-clientes', from: 'pessoa', to: 'clientes', dashed: true, label: 'reclamam' },
          { id: 'clientes-bal', from: 'clientes', to: 'bal', label: 'pedidos' },
          { id: 'bal-app', from: 'bal', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'app-fila', from: 'app', to: 'fila' },
          { id: 'fila-trab', from: 'fila', to: 'trab' },
          { id: 'trab-email', from: 'trab', to: 'email' },
          { id: 'pipe-app', from: 'pipeline', to: 'app', label: 'deploy' },
        ],
        trace: [
          { link: 'pipe-app', kind: 'falha', note: '18h: 3 min fora' },
          { link: 'clientes-bal', kind: 'req' },
          { link: 'bal-app', kind: 'falha', note: 'cupom: 40% erro' },
          { link: 'pessoa-clientes', kind: 'res', reverse: true, note: '21h' },
        ],
      },
      aprofundar: ['entrega-continua/01-fundamentos-de-entrega-continua', 'entrega-continua/06-gestao-de-releases'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Métricas?',
      prompt: 'No ano passado, o painel mostrava 3% de erro no total, e ninguém se alarmou. Que mudança no painel teria mostrado o problema logo depois das 18h?',
      body: ['Uma pergunta de uma lição anterior, antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'limiar',
          label: 'Baixar o alarme do total de 5% para 2%, para tocar mais cedo',
          consequence: 'Teria tocado, e também em toda noite comum com um soluço de 2%: falso alarme toda semana, e o time aprende a ignorar.',
          hud: {},
        },
        {
          id: 'rotulo',
          label: 'Separar a taxa de erro por um rótulo: com cupom e sem cupom',
          consequence: 'Isso: com o rótulo, o painel mostra 40% de erro nos pedidos com cupom e quase nada nos outros. O problema aparece em minutos e já diz onde procurar.',
          hud: {},
        },
        {
          id: 'log',
          label: 'Escrever uma linha de log a mais em cada pedido com cupom',
          consequence: 'Ajuda a investigar depois, mas ninguém lê log às 20h sem um motivo. O que avisa é um número no painel.',
          hud: {},
        },
      ],
      recommended: 'rotulo',
      explanation: [
        'Uma métrica com rótulo mostra a parte que quebra quando o total parece normal. Este ano, o painel já tem o rótulo "com cupom" e um alarme por ele. Guarde isso para as 20h.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'homologacao',
      kind: 'decisao',
      short: 'Ensaio',
      title: 'Funcionou na homologação',
      prompt: 'Quarta. Na homologação, o script da coluna nova (origem do cupom, obrigatória e ligada a cupons) levou 200 ms. O que fazer antes de sexta?',
      body: [
        'A homologação tem 1 instância e 5 mil pedidos inventados; a produção, 6 instâncias e 2 milhões de pedidos. O painel passa a mostrar, também, quanto tempo a tabela de pedidos ficaria travada no deploy e se algum dado pessoal vai parar na homologação.',
      ],
      options: [
        {
          id: 'repetir',
          label: 'Repetir o teste 10 vezes na homologação de hoje e tirar a média dos tempos',
          consequence: 'A média dá 210 ms, e todos ficam tranquilos. Com 5 mil linhas, o teste mede a velocidade do script, não o tamanho da tabela de sexta.',
          hud: { travada: 0 },
          scene: { add: [{ id: 'hom', kind: 'banco', label: 'Homologação', col: 3, row: 0, meta: '5 mil pedidos', zona: 'Homologação' }] },
        },
        {
          id: 'copia',
          label: 'Copiar a tabela de pedidos da produção para a homologação, para testar com o real',
          consequence: 'O teste mostra o problema: ≈4 min de tabela travada. Mas nomes, endereços e telefones de 2 milhões de pedidos passam a morar num lugar que todo o time usa para testar.',
          hud: { travada: 4, vazamento: 2 },
          scene: { add: [{ id: 'hom', kind: 'banco', label: 'Homologação', col: 3, row: 0, meta: 'dados reais', state: 'falha', zona: 'Homologação' }] },
        },
        {
          id: 'volume',
          label: 'Gerar 2 milhões de pedidos inventados no banco da homologação e repetir o teste',
          consequence: 'Com o tamanho de sexta e nenhum dado de cliente, o mesmo script leva ≈4 min, com a tabela de pedidos travada o tempo todo. O problema aparece na quarta, não às 14h de sexta.',
          hud: { travada: 4, vazamento: 0 },
        },
      ],
      recommended: 'volume',
      explanation: [
        'Paridade não é cópia: o mesmo tipo de banco, com o volume de verdade e dados inventados. A homologação ganha também a 2ª instância, para testar o balanceador. Com 5 mil linhas, criar uma coluna obrigatória é instantâneo; com 2 milhões, a tabela inteira fica presa por minutos.',
      ],
      diff: [
        { op: '~', text: 'Homologação: 2 instâncias, 2 milhões de pedidos inventados' },
        { op: '+', text: 'Previsto: script trava a tabela ≈4 min' },
      ],
      hud: { travada: 4, vazamento: 0 },
      hudTargets: { travada: 0, vazamento: 0 },
      scene: {
        add: [{ id: 'hom', kind: 'banco', label: 'Homologação', col: 3, row: 0, meta: '2 mi inventados', zona: 'Homologação' }],
        addLinks: [{ id: 'pipe-hom', from: 'pipeline', to: 'hom', label: 'testa' }],
        trace: [
          { link: 'pipe-hom', kind: 'req', note: 'script da coluna' },
          { link: 'pipe-hom', kind: 'falha', reverse: true, note: 'travou 4 min' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/14-ambientes-e-paridade', 'entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao'],
      objetivo: 0,
    },
    {
      id: 'ramo',
      kind: 'solucao',
      short: 'Quinta',
      title: 'O ramo da promoção',
      body: [
        'Quinta de manhã. O código da promoção (frete grátis, origem do cupom e um checkout novo) está num ramo de 4 semanas, que ninguém juntou à linha principal ainda.',
        'Juntar tudo de uma vez, na véspera, repetiria o ano passado. O time separa em pedaços e junta um por vez ao longo da quinta, cada um com build verde: primeiro a origem do cupom, depois o frete grátis, que entra **sem botão na tela**. O checkout novo fica para depois da promoção: não é preciso para sexta e é a parte mais arriscada.',
        'À noite, a linha principal tem a 2.41 com duas mudanças, não três, e o frete grátis desligado.',
      ],
      diff: [
        { op: '+', text: '2 junções na quinta, cada uma com build verde' },
        { op: '-', text: 'Checkout novo fica para depois da promoção' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'pipeline', meta: '2.41: build verde' }],
        trace: [
          { link: 'pipe-hom', kind: 'req', note: 'junção 1 de 2' },
          { link: 'pipe-hom', kind: 'res', reverse: true, note: 'verde' },
        ],
      },
      aprofundar: ['entrega-continua/02-integracao-continua', 'entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao'],
      objetivo: 0,
    },
    {
      id: 'coluna',
      kind: 'decisao',
      short: 'Coluna',
      title: 'A coluna nova na tabela de pedidos',
      prompt: 'Quinta à tarde. Como criar a coluna "origem do cupom" na tabela de 2 milhões de pedidos?',
      body: [
        'No ensaio de quarta, o script travou a tabela ≈4 min. O painel mostra o tempo previsto de tabela travada e os minutos fora do ar nesta semana.',
      ],
      options: [
        {
          id: 'um-comando',
          label: 'O script como está, coluna obrigatória e ligada a cupons, no deploy de sexta às 14h',
          consequence: 'Às 14h, a tabela fica travada ≈4 min: os pedidos param esperando, as conexões do App acabam esperando junto, e o site para: ≈260 requisições com erro (66 por minuto × 4).',
          hud: { parado: 4 },
          scene: { update: [{ id: 'banco', state: 'falha' }] },
        },
        {
          id: 'fechar',
          label: 'Fechar a loja sexta à 1h da manhã e rodar o script inteiro de uma vez',
          consequence: 'Ninguém compra à 1h, mas são ≈20 min fora do ar, alguém acordado, e a coluna obrigatória já impede de voltar à 2.40 na sexta.',
          hud: { travada: 0, parado: 20 },
          scene: { update: [{ id: 'app', meta: 'fechado à 1h', state: 'adiado' }] },
        },
        {
          id: 'passos',
          label: 'Em passos: coluna opcional, a 2.41 grava nela, obrigatória só depois',
          consequence: 'Sexta às 14h, primeiro passo do deploy, a coluna nasce opcional (instantâneo, com timeout de 2 s). A 2.41 grava a origem; o histórico é preenchido em lotes de 1.000; a ligação com cupons é registrada agora e conferida depois, sem travar. A coluna só vira obrigatória na semana que vem.',
          hud: { travada: 0, parado: 0 },
        },
      ],
      recommended: 'passos',
      explanation: [
        'É expandir, migrar, contrair, com a contração marcada para depois da promoção. Até lá, a tabela serve às duas versões: a 2.40 ignora a coluna opcional, e voltar a ela continua possível na sexta à noite.',
      ],
      diff: [
        { op: '+', text: 'Sexta 14h: coluna opcional; histórico em lotes' },
        { op: '+', text: 'Obrigatória só na semana que vem: a 2.40 segue compatível' },
      ],
      hud: { travada: 0, parado: 0 },
      hudTargets: { parado: 0 },
      scene: {
        update: [{ id: 'banco', parts: ['pedidos · 2 mi', 'cupons', 'origem (opcional)'] }],
        trace: [
          { link: 'pipe-app', kind: 'req', note: '14h: opcional' },
          { link: 'app-banco', kind: 'req', note: 'lotes de 1.000' },
        ],
      },
      aprofundar: ['entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao', 'banco-de-dados/15-migrations-de-schema'],
      objetivo: 0,
    },
    {
      id: 'troca',
      kind: 'decisao',
      short: 'Troca',
      title: 'Erros na troca de instâncias',
      prompt: 'Quinta, ensaio da troca na homologação, agora com 2 instâncias: cada instância trocada fecha na hora e derruba as requisições dos ≈10 s em que ainda recebe. O que mudar antes de sexta?',
      body: [
        'Na produção, trocando as 6 uma a uma à tarde, seriam ≈11 requisições com erro por deploy: 66 ÷ 6 = 11 por minuto em cada instância, ≈1,8 em 10 s. O painel mostra os erros por deploy e os minutos fora do ar nesta semana.',
      ],
      options: [
        {
          id: 'banco',
          label: 'Uma verificação que também testa o banco, para tirar a instância com problema',
          consequence: 'No pico, o banco fica lento de vez em quando. Às 20h30, lento por 1 min, as 6 instâncias falham juntas na verificação e o balanceador tira todas: 1 min fora do ar no pico. E as trocas continuam derrubando ≈11 requisições.',
          hud: { parado: 1, 'erros-deploy': 11 },
          scene: { update: [{ id: 'app', meta: 'as 6 fora às 20h30', state: 'falha' }] },
        },
        {
          id: 'devagar',
          label: 'Trocar uma instância a cada 5 min, para os erros não se juntarem',
          consequence: 'As 6 trocas levam 30 min, e cada uma ainda derruba ≈1,8 requisição: os mesmos ≈11, espalhados.',
          hud: { 'erros-deploy': 11 },
          scene: { update: [{ id: 'pipeline', meta: 'uma a cada 5 min', state: 'adiado' }] },
        },
        {
          id: 'saida',
          label: 'Só receber depois de pronta e, ao sair, esperar, terminar e fechar',
          consequence: 'A instância nova entra quando a prontidão passa; a velha avisa que não está pronta, espera ≈10 s ainda atendendo, drena os pedidos e sai. Nenhuma das duas perguntas olha o banco.',
          hud: { 'erros-deploy': 0 },
        },
      ],
      recommended: 'saida',
      explanation: [
        'Prontidão e vivacidade separadas, sem o banco, e desligamento gracioso na saída, ensaiados na homologação na quinta. As trocas de sexta à tarde vão passar sem erro, e a lentidão do banco às 20h30 deixa o site devagar por 1 min, não fora.',
      ],
      diff: [
        { op: '+', text: 'Prontidão e vivacidade sem o banco' },
        { op: '+', text: 'Saída em ordem: espera, drena, fecha' },
        { op: '~', text: 'Erros por deploy previstos: 11 → 0' },
      ],
      hud: { 'erros-deploy': 0 },
      hudTargets: { 'erros-deploy': 0 },
      scene: {
        trace: [
          { link: 'pipe-hom', kind: 'req', note: 'ensaio da troca' },
          { link: 'pipe-hom', kind: 'res', reverse: true, note: '0 erros' },
        ],
      },
      aprofundar: ['infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao', 'infraestrutura-e-runtime/11-desligamento-gracioso'],
      objetivo: 1,
    },
    {
      id: 'quando',
      kind: 'decisao',
      short: 'Quando',
      title: 'Quando pôr a 2.41 no ar',
      prompt: 'Quando e como pôr a versão 2.41 no ar na sexta?',
      body: [
        'O painel mostra os erros por deploy e os minutos fora do ar nesta semana. Desde o ensaio de quinta, trocar uma instância por vez não derruba requisições.',
      ],
      conceitos: [
        {
          id: 'janela-de-mudanca',
          termo: 'Janela de mudança',
          texto: 'Os horários combinados em que versões podem ir ao ar: longe do pico, com o time acordado e tempo para voltar antes do movimento. Fora deles, só entra o que é emergência.',
          formas: ['janelas de mudança'],
        },
      ],
      options: [
        {
          id: 'dezoito',
          label: 'Às 18h, parando tudo, como sempre',
          consequence: 'São 3 min fora do ar (3 × 66 ≈ 200 requisições com erro) a 2 h da promoção. Se algo quebrar, sobra pouco tempo para perceber e voltar antes das 20h.',
          hud: { parado: 3, 'erros-deploy': 200 },
          scene: { update: [{ id: 'app', meta: '18h: 3 min fora', state: 'falha' }] },
        },
        {
          id: 'vinte',
          label: 'Às 20h05, logo depois de abrir a promoção, trocando uma instância por vez',
          consequence: 'A troca não derruba requisições, mas cai no pico, sem canário antes: qualquer defeito da 2.41 aparece já com 50 pedidos por minuto, e não sobra tempo de voltar antes de a noite encher.',
          hud: {},
          scene: { update: [{ id: 'app', meta: 'troca no pico', state: 'sobrecarga' }] },
        },
        {
          id: 'tarde',
          label: 'Às 14h, por canário, e em todas as instâncias até as 16h',
          consequence: 'Uma instância 2.41 com 10% dos pedidos das 14h às 15h, comparada às 2.40; depois 50% e 100% até as 16h. Sem parar o site e sem erro nas trocas.',
          hud: { 'erros-deploy': 0, parado: 0 },
        },
      ],
      recommended: 'tarde',
      explanation: [
        'Sexta das 14h às 16h é a **janela de mudança** da promoção: longe do pico, com o time inteiro trabalhando e 4 h para voltar se algo der errado. Depois das 16h, nada novo entra até segunda, salvo emergência.',
      ],
      diff: [
        { op: '+', text: 'Janela: sexta 14h–16h; depois, só emergência' },
        { op: '+', text: 'Canário 2.41: 10% das 14h às 15h' },
      ],
      hud: { 'erros-deploy': 0, parado: 0 },
      scene: {
        add: [{ id: 'canario', kind: 'servico', label: 'App 2.41', col: 1, row: 0, meta: '10%' }],
        addLinks: [
          { id: 'bal-canario', from: 'bal', to: 'canario', label: '10%' },
          { id: 'pipe-canario', from: 'pipeline', to: 'canario' },
        ],
        update: [{ id: 'app', meta: '90% · controle' }],
        trace: [
          { link: 'pipe-canario', kind: 'req', note: '14h' },
          { link: 'bal-canario', kind: 'req' },
          { link: 'bal-app', kind: 'req' },
        ],
      },
      aprofundar: ['entrega-continua/14-governanca-de-mudancas', 'entrega-continua/08-estrategias-de-implantacao'],
      objetivo: 1,
    },
    {
      id: 'canario-tarde',
      kind: 'tradeoff',
      short: 'Não viu',
      title: 'O que o canário da tarde não vê',
      body: [
        '15h. Em 1 h, a fatia de 10% atendeu ≈20 pedidos, 1 ou 2 com algum cupom e nenhum com o SEXTA20, que só vale a partir das 20h. A 2.41 errou igual à 2.40, e às 16h está em todas as instâncias.',
        'O canário só compara o que acontece durante ele. O caminho do SEXTA20 não passou por ali, e nem poderia: à tarde, o cupom não existe para o cliente. Uma fatia não prova nada sobre o que não acontece nela.',
        'Por isso a noite começa preparada: o alarme por rótulo "com cupom", a 2.40 guardada no pipeline, e a Bia de plantão, sabendo onde fica cada chave.',
      ],
      callout: { tone: 'cuidado', text: 'Canário verde à tarde diz que a versão vai bem com o movimento da tarde. O que só acontece à noite, só se vê à noite.' },
      diff: [
        { op: '~', text: '16h: 2.41 em todas as instâncias' },
        { op: '+', text: 'Noite: alarme "com cupom", 2.40 guardada, Bia de plantão' },
      ],
      hud: {},
      scene: {
        remove: ['canario'],
        removeLinks: ['pessoa-clientes'],
        update: [
          { id: 'app', label: 'App 2.41', meta: '6 instâncias' },
          { id: 'pessoa', label: 'Bia', meta: 'plantão' },
          { id: 'pipeline', meta: '2.40 guardada' },
        ],
        trace: [
          { link: 'clientes-bal', kind: 'req' },
          { link: 'bal-app', kind: 'req', note: 'sem SEXTA20' },
        ],
      },
      aprofundar: ['entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao'],
      objetivo: 1,
    },
    {
      id: 'frete',
      kind: 'decisao',
      short: 'Frete',
      title: 'Ligar o frete grátis',
      prompt: '19h30. O frete grátis acima de R$ 199 está no ar, desligado. Como ligá-lo para a promoção?',
      body: [
        'O painel passa a mostrar se a novidade fica exposta antes da hora.',
      ],
      options: [
        {
          id: 'relogio',
          label: 'A página mostra o frete grátis quando o relógio do celular do cliente marcar 20h em ponto',
          consequence: 'Quem adianta o relógio do celular ganha frete grátis às 18h, e a dica corre nos grupos de promoção antes de a noite começar.',
          hud: { exposicao: 2 },
          scene: { update: [{ id: 'clientes', meta: 'frete às 18h', state: 'falha' }] },
        },
        {
          id: 'versao',
          label: 'Uma versão 2.42 com o frete ligado no código, publicada às 20h em todas',
          consequence: 'Um deploy no pico, fora da janela. E, se for preciso desligar o frete, é outro deploy, com a loja cheia.',
          hud: {},
          scene: { update: [{ id: 'pipeline', meta: '2.42 às 20h', state: 'sobrecarga' }] },
        },
        {
          id: 'todos',
          label: 'Ligar para todos os clientes às 20h em ponto, junto com o e-mail da promoção',
          consequence: 'Se o frete tiver um defeito, ele chega a todos no minuto em que a loja mais vende, sem ninguém ter visto antes.',
          hud: {},
          scene: { update: [{ id: 'clientes', meta: 'todos às 20h', state: 'sobrecarga' }] },
        },
        {
          id: 'etapas',
          label: 'Funcionários às 19h30; às 20h, 10% dos clientes, sempre os mesmos; às 20h30, todos',
          consequence: 'Os funcionários fazem compras de verdade com frete grátis por 30 min. Às 20h, 10% dos clientes, escolhidos pelo número de cada um; às 20h30, todos. Uma chave de desligamento, separada, fica com a Bia.',
          hud: { exposicao: 0 },
        },
      ],
      recommended: 'etapas',
      explanation: [
        'Implantar não é liberar: o frete grátis entrou às 14h, desligado, e a chave de funcionalidade o abre aos poucos, com percentual estável. A chave de desligamento apaga o frete em segundos, sem deploy, se algo der errado.',
      ],
      diff: [
        { op: '+', text: 'Frete grátis: funcionários → 10% → 100% até 20h30' },
        { op: '+', text: 'Chave de desligamento com a Bia' },
      ],
      hud: { exposicao: 0 },
      hudTargets: { exposicao: 0 },
      scene: {
        add: [{ id: 'chaves', kind: 'arquivo', label: 'Chaves', col: 3, row: 0, meta: 'frete: 10%' }],
        remove: ['hom'],
        addLinks: [{ id: 'pipe-chaves', from: 'pipeline', to: 'chaves' }],
        trace: [{ link: 'pipe-chaves', kind: 'req', note: '20h: 10%' }],
      },
      aprofundar: ['entrega-continua/07-feature-flags'],
      objetivo: 2,
    },
    {
      id: 'cupons',
      kind: 'decisao',
      short: '20h12',
      title: '20h12, cupons falhando',
      prompt: '20h12. Metade dos pedidos com SEXTA20 dá erro ao pagar; a outra metade passa com 40% de desconto em vez de 20%. O frete já foi desligado, sem efeito. O que a Bia faz agora?',
      body: [
        '20h04: o alarme "com cupom" toca. O painel mostra o erro nos pedidos com cupom subindo desde as 20h. A Bia desliga a chave do frete grátis às 20h08, porque é a novidade mais recente: nada muda. Às 20h10, confere a mudança da tabela: a coluna nova é opcional, nada foi apagado, e a 2.40 lê a tabela como está.',
        'O painel mostra os pedidos errados (com erro ou com desconto errado) e o tempo para voltar ao normal, contado desde as 20h.',
      ],
      conceitos: [
        {
          id: 'congelar-mudancas',
          termo: 'Congelar mudanças',
          texto: 'Enquanto o alarme toca, ninguém publica nada além da saída escolhida: nem versão, nem configuração, nem chave. Assim, o que mudar no painel vem da ação do plantão, e não de outra mudança no meio.',
          formas: ['congelamento de mudanças'],
        },
      ],
      options: [
        {
          id: 'corrigir',
          label: 'Achar o defeito do SEXTA20 e publicar a correção, passando pelo canário',
          consequence: 'Achar e testar a correção leva até ≈20h55; o canário, mesmo encurtado para 30 min, e a troca das 6 levam mais ≈45. Das 20h às 21h40, 100 min × 2,5 = 250 pedidos errados, metade deles com desconto em dobro.',
          hud: { errados: 250, recuperar: 100 },
          scene: { update: [{ id: 'pessoa', meta: 'caçando o defeito' }] },
        },
        {
          id: 'backup',
          label: 'Restaurar a cópia do banco de antes do deploy das 14h',
          consequence: '45 min fora do ar no pico: 45 × 50 = 2.250 pedidos não feitos. Os ≈1.800 feitos das 14h às 20h12 (6 h × 200 + 12 min × 50) são apagados. E a 2.41 continua no ar: às 20h57, ainda é preciso voltar a versão, mais 12 min. Pedidos errados: 30 antes e ≈15 durante a volta, ≈45.',
          hud: { errados: 45, recuperar: 69, parado: 45, apagados: 4050 },
          scene: { update: [{ id: 'banco', state: 'falha' }] },
        },
        {
          id: 'voltar',
          label: 'Voltar para a 2.40, que está guardada e lê a tabela como está',
          consequence: 'O pipeline põe a 2.40 nas 6 instâncias, uma a uma (2 min cada), sem erro na troca: às 20h24, o SEXTA20 volta a funcionar, porque a 2.40 aplica qualquer cupom da tabela. O frete grátis, que é código da 2.41, sai junto. Das 20h às 20h12, 12 × 2,5 = 30 pedidos errados; durante a volta, metade das instâncias em média, 12 × 2,5 ÷ 2 = 15. ≈45 no total.',
          hud: { errados: 45, recuperar: 24 },
        },
      ],
      recommended: 'voltar',
      explanation: [
        'A ordem: a chave do frete foi o primeiro degrau, em segundos, e não resolveu. Não há versão velha ainda no ar. O próximo é voltar o artefato, e é seguro porque a mudança da tabela foi só um acréscimo. Corrigir para frente fica para amanhã, com calma. (No sábado, o time acha a causa: a 2.41 procura a origem de cada cupom, e o SEXTA20, cadastrado pelo marketing por outra tela, não tem origem.)',
        'Às 20h10, o Caio quis publicar um ajuste no texto do frete. Com o alarme tocando, nada entra: é **congelar mudanças**. Se o painel melhorar, todos sabem que foi a volta à 2.40.',
      ],
      diff: [
        { op: '~', text: '20h24: App 2.41 → 2.40' },
        { op: '+', text: 'Congelado: nada mais entra enquanto o alarme toca' },
      ],
      hud: { errados: 45, recuperar: 24 },
      scene: {
        update: [
          { id: 'app', label: 'App 2.40', meta: 'voltou às 20h24' },
          { id: 'chaves', meta: 'frete: desligado' },
          { id: 'pipeline', meta: 'congelado' },
        ],
        trace: [
          { link: 'bal-app', kind: 'falha', note: 'SEXTA20: erro' },
          { link: 'pipe-app', kind: 'req', note: 'volta à 2.40' },
          { link: 'bal-app', kind: 'res', reverse: true, note: '20h24: ok' },
        ],
      },
      aprofundar: ['entrega-continua/12-rollback-e-roll-forward', 'entrega-continua/14-governanca-de-mudancas'],
      objetivo: 3,
    },
    {
      id: 'efeito',
      kind: 'solucao',
      short: 'Efeitos',
      title: 'O que voltar atrás não desfaz',
      body: [
        '20h25. A loja está normal, sem o frete grátis, que saiu com a 2.41 e só volta com a correção; a promoção segue com o SEXTA20. Mas a 2.40 não desfaz o que a 2.41 fez em 24 min: ≈22 pedidos foram pagos com 40% de desconto, e o e-mail de confirmação de cada um já saiu, com o valor errado. Outros ≈23 clientes viram erro e desistiram.',
        'A loja decide honrar o preço. Um script corrige o registro dos ≈22 pedidos e manda a cada cliente um e-mail explicando o que houve. Ele é revisado por outra pessoa, roda primeiro em modo de ensaio (mostra o que faria, sem fazer) e é idempotente: só pega pedidos ainda não marcados, então rodar duas vezes não manda dois e-mails. Os ≈23 que desistiram recebem o SEXTA20 válido até domingo.',
      ],
      conceitos: [
        {
          id: 'efeito-que-nao-volta',
          termo: 'O que voltar atrás não desfaz',
          texto: 'Voltar a versão interrompe o estrago, mas não desfaz o que já saiu do sistema: dinheiro cobrado, e-mail enviado, pedido gravado errado. Isso se corrige à parte, com um script revisado e idempotente, e avisando os clientes.',
        },
      ],
      callout: { tone: 'cuidado', text: 'Ao voltar a versão, pergunte logo: o que ela já fez lá fora? Cobranças e mensagens não voltam com o código.' },
      diff: [
        { op: '+', text: 'Script revisado, em ensaio e idempotente para os ≈22 pedidos' },
        { op: '+', text: 'E-mail a cada cliente afetado; SEXTA20 até domingo' },
      ],
      hud: {},
      scene: {
        update: [{ id: 'chaves', meta: 'frete: fora' }],
        trace: [
          { link: 'app-fila', kind: 'req', note: '22 e-mails' },
          { link: 'fila-trab', kind: 'req' },
          { link: 'trab-email', kind: 'req', note: 'uma vez só' },
        ],
      },
      aprofundar: ['entrega-continua/12-rollback-e-roll-forward'],
      objetivo: 3,
    },
    {
      id: 'config',
      kind: 'decisao',
      short: '20h38',
      title: 'Só um número na configuração',
      prompt: '20h38. O alarme parou. O gerente de vendas pede para subir o limite de itens por pedido de 20 para 50, agora: kits com mais de 20 itens, o produto mais vendido da noite, estão sendo recusados. A dona aprova como exceção à janela. Como fazer a mudança?',
      body: [
        'Não há código novo: é só um número na configuração, que as 6 instâncias leem. O painel mostra os pedidos errados na sexta e o tempo para voltar ao normal.',
      ],
      conceitos: [
        {
          id: 'configuracao-como-mudanca',
          termo: 'Configuração também é mudança',
          texto: 'Mudar a configuração em produção é tão arriscado quanto mudar o código, e passa pelo mesmo caminho: revisão, uma parte primeiro, volta em um passo e marca no painel. "É só um número" já derrubou muito sistema.',
        },
      ],
      options: [
        {
          id: 'direto',
          label: 'Editar o valor direto na configuração, que as 6 instâncias leem em segundos',
          consequence: 'Em segundos, o checkout quebra nas 6: o cálculo de estoque não foi feito para tantos itens num pedido. Ninguém liga a queda a um número mudado à mão: 6 min até alguém desfazer, 6 × 50 = 300 pedidos com erro. Na noite, 45 + 300 = 345.',
          hud: { errados: 345, recuperar: 6 },
          scene: { update: [{ id: 'app', meta: 'limite 50: quebrou', state: 'falha' }] },
        },
        {
          id: 'tabela',
          label: 'Gravar o limite numa tabela de ajustes no banco, que o App lê a cada pedido',
          consequence: 'Parece diferente, mas é a mesma coisa: as 6 instâncias leem o valor novo no pedido seguinte. 6 min até achar e desfazer: 345 pedidos errados na noite.',
          hud: { errados: 345, recuperar: 6 },
          scene: { update: [{ id: 'banco', meta: 'limite 50', state: 'falha' }] },
        },
        {
          id: 'pipeline',
          label: 'Pelo pipeline, como uma versão: revisado, numa instância primeiro',
          consequence: 'A mudança passa pela revisão e entra numa instância só, com marca no painel. O checkout quebra nela (o cálculo de estoque não foi feito para 50 itens), o alarme compara com as outras 5, e o pipeline volta sozinho em 2 min: ≈50 ÷ 6 × 2 ≈ 17 pedidos com erro. Na noite, 45 + 17 = 62.',
          hud: { errados: 62, recuperar: 2 },
        },
      ],
      recommended: 'pipeline',
      explanation: [
        '**Configuração também é mudança**: o limite de itens passou pelo mesmo caminho da 2.41. A exceção à janela foi aprovada pela dona, e não pulou nenhuma etapa. O defeito ficou numa instância por 2 min, em vez de nas 6 por 6 min.',
      ],
      diff: [
        { op: '+', text: 'Configuração pelo pipeline: revisão, 1 instância, volta sozinha' },
        { op: '~', text: 'Limite 50: 17 pedidos com erro em vez de 300' },
      ],
      hud: { errados: 62, recuperar: 2 },
      scene: {
        update: [{ id: 'pipeline', meta: 'config em 1' }],
        trace: [
          { link: 'pipe-app', kind: 'req', note: 'limite 50 em 1' },
          { link: 'bal-app', kind: 'falha', note: '1 de 6 quebrou' },
          { link: 'pipe-app', kind: 'req', note: 'volta: 2 min' },
        ],
      },
      aprofundar: ['entrega-continua/13-implantacao-declarativa-e-entrega-de-configuracao', 'entrega-continua/09-entrega-progressiva-e-verificacao-pos-implantacao'],
      objetivo: 3,
    },
    {
      id: 'pratique',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma academia vai mudar o cálculo da mensalidade. As cobranças do mês saem todas no dia 1º, às 6h. Quando e como publicar?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'dia-31',
          label: 'Na noite do dia 31, para o cálculo novo já valer na primeira cobrança',
          consequence: 'Se o cálculo tiver defeito, ninguém vê até as 6h, quando todas as cobranças saem erradas de uma vez.',
          hud: {},
        },
        {
          id: 'antes',
          label: 'Dias antes, por canário e atrás de uma chave, e nada novo no dia 1º',
          consequence: 'Isso: a versão roda dias antes com o cálculo desligado; a chave liga o cálculo novo para os funcionários e para uma parte dos alunos antes do dia 1º. No dia das cobranças, mudanças congeladas.',
          hud: {},
        },
        {
          id: 'dia-1',
          label: 'No dia 1º às 6h, para todos de uma vez, junto com as cobranças',
          consequence: 'O deploy e o maior movimento do mês no mesmo minuto: qualquer defeito vira cobrança errada para todos os alunos.',
          hud: {},
        },
      ],
      recommended: 'antes',
      explanation: [
        'A mesma noite da promoção, com cobranças no lugar dos pedidos: a mudança entra na janela, longe do pico, liga aos poucos e fica parada no dia de maior movimento.',
      ],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'A noite que não se perdeu',
      body: [
        'A homologação com o volume de verdade achou a tabela travada na quarta. A 2.41 foi juntada em pedaços na quinta, a coluna nova entrou em passos, e a troca de instâncias foi ensaiada; a versão foi ao ar às 14h, na **janela de mudança**, por canário e sem erros na troca. O frete grátis ligou aos poucos.',
        'Às 20h12, o defeito que o canário da tarde não podia ver apareceu. Com as mudanças **congeladas**, a volta à 2.40 levou 12 min (o frete grátis saiu junto, até a correção), e o script cuidou do **que voltar atrás não desfaz**. Às 20h38, a **configuração** passou pelo mesmo caminho do código. A noite fechou com ≈62 pedidos errados, contra ≈157 no ano passado, e 24 min no pior incidente, contra 210.',
      ],
      callout: { tone: 'ideia', text: 'Mudar sem derrubar é decidir antes: quando entra, quem vê primeiro, que número decide e como se volta.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
