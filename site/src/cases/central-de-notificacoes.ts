import type { Case, MetricDef } from './types';
import { metricasServicos } from './licoes-servicos';

// Caso que fecha o módulo 10. Roteiro em docs/planejamento/modulos/10-servicos-e-mensagens.md.
// O Banco Ipê, banco digital com 2 milhões de clientes.
// Avisos de compra: 2.000.000 × 1,5 compra por dia = 3 milhões por dia, ≈35 por segundo na média;
// no almoço (12h às 14h, 25% do dia), 750.000 ÷ 7.200 s ≈ 104 por segundo.
// Códigos de acesso: 200 mil por dia por SMS, a R$ 0,05: R$ 10 mil por dia. A compra por SMS custaria R$ 150 mil por dia.
// Repetidos: 0,1% de 3 milhões = 3.000 por dia. Perdidos entre gravar e chamar: ≈0,01%, 300 por dia.
// Campanha: 2 milhões de clientes; 1,8 milhão com o app (push) e 200 mil sem o app (SMS).
// O provedor de push aceita 500 por segundo da conta do banco; a campanha usa 450: 1.800.000 ÷ 450 = 4.000 s ≈ 67 min.
// O provedor de SMS aceita 100 por segundo: os 200 mil SMS da campanha levam 2.000 s ≈ 33 min, e a central
// os lê em páginas de 4.000: um código que chega atrás de uma página espera até ≈38 s.
// Código por push primeiro: 70% veem em até 10 s; o SMS vai para 30%: 60 mil por dia, R$ 3 mil.
// As contagens por dia e por campanha são estimativas para comparar opções.

const S = metricasServicos;

const M = {
  timesCanal: { id: 'times-canal', curto: 'Canal novo', label: 'Times que mudam código para avisar por um canal novo', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'pecas' },
  dispAvisos: { id: 'disp-avisos', curto: 'No ar', label: 'Disponibilidade dos avisos de compra', unit: '%', origem: 'calculado', better: 'up', format: 'dec1', icon: 'escudo' },
  duplicados: { id: 'duplicados', curto: 'Repetidos', label: 'Avisos de compra repetidos por dia', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
  perdidos: { id: 'perdidos-compra', curto: 'Perdidos', label: 'Avisos de compra perdidos por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'alvo' },
  estornoAntes: { id: 'estorno-antes', curto: 'Fora de ordem', label: 'Clientes que veem o estorno antes da compra, por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'passos' },
  foraDeHora: { id: 'fora-de-hora', curto: 'Fora de hora', label: 'Promoções entregues depois das 22h, por campanha', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'lua' },
  codigo: { id: 'codigo', curto: 'Código', label: 'Tempo até o código de acesso chegar, no pior caso', unit: 's', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  semCampanha: { id: 'sem-campanha', curto: 'Sem campanha', label: 'Clientes que deixam de receber campanhas', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'alvo' },
  custoSms: { id: 'custo-sms', curto: 'SMS', label: 'Gasto com SMS de códigos por dia', unit: 'R$', origem: 'calculado', better: 'down', format: 'brl', icon: 'moedas' },
} satisfies Record<string, MetricDef>;

export const centralDeNotificacoes = {
  id: 'central-de-notificacoes',
  locale: 'pt-br',
  title: 'Central de notificações',
  summary: 'E-mail, push e SMS a partir de um evento.',
  minutes: 35,
  formato: 'caso',
  modulo: '10-servicos-e-mensagens',
  objetivos: [
    'Tirar os avisos de cada time para um serviço com os próprios dados',
    'Avisar sem perder, sem repetir e na ordem certa',
    'Aguentar a campanha sem atrasar a compra nem o código',
    'Gastar menos com SMS sem deixar o código sem chegar',
  ],
  premises: [
    { id: 'P1', text: 'O Banco Ipê é um banco digital com 2 milhões de clientes, que fazem ≈1,5 compra por dia no cartão.' },
    { id: 'P2', text: 'Três times mandam avisos: o cartão (compra aprovada), o login (código de acesso) e o marketing (campanhas). Telefone, aparelho e o que o cliente aceita receber estão no serviço Cadastro.' },
    { id: 'P3', text: 'O provedor de push aceita 500 avisos por segundo da conta do banco; o de SMS, 100 por segundo, a R$ 0,05 cada.' },
  ],
  metrics: [M.timesCanal, S.quebras, M.dispAvisos, M.duplicados, M.perdidos, M.estornoAntes, S.idade, S.separadas, M.foraDeHora, M.semCampanha, M.codigo, M.custoSms],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Cada time avisa do seu jeito',
      body: [
        'O Banco Ipê pede: "Cada time manda avisos do seu jeito. O cartão chama o provedor de push direto, o login manda o código de acesso por SMS, o marketing dispara campanhas de uma planilha. Na noite da campanha o código chega atrasado, a promoção de ontem chegou às 3h da manhã e o aviso de compra às vezes chega duas vezes. Queremos um lugar só para avisar o cliente."',
        'As contas: 2 milhões de clientes × 1,5 compra = **3 milhões** de avisos de compra por dia, ≈35 por segundo na média. No almoço, das 12h às 14h, saem 25% do dia: 750.000 ÷ 7.200 s ≈ **104 por segundo**. Os 200 mil códigos por dia vão por SMS: 200.000 × R$ 0,05 = **R$ 10 mil por dia**. Mandar a compra por SMS custaria R$ 150 mil por dia; por isso ela vai por push.',
        'A promoção chegou às 3h porque a planilha manda tudo de uma vez: o provedor recusa o que passa de 500 por segundo, com um aviso de quando tentar de novo, e a planilha ignora o aviso e repete cada recusa, com pausas cada vez maiores. ≈600 mil clientes receberam a promoção depois das 22h.',
      ],
      conceitos: [
        {
          id: 'notificacao-push',
          termo: 'Notificação push',
          texto: 'Aviso que o sistema do celular (Android ou iPhone) entrega ao aparelho, mesmo com o app fechado. O app registra um **token do aparelho**; quem avisa manda o texto e o token ao provedor de push da plataforma. Não custa por aviso, mas só chega a quem tem o app.',
          formas: ['notificações push', 'push'],
        },
      ],
      diff: [
        { op: '+', text: 'Cartão → push; login → SMS; marketing → planilha' },
        { op: '+', text: '3 milhões de compras por dia; 104 por segundo no almoço' },
      ],
      hud: { 'times-canal': 3, quebras: null, 'disp-avisos': 99.9, duplicados: 3000, 'perdidos-compra': 300, 'estorno-antes': 30, idade: null, separadas: null, 'fora-de-hora': 600000, 'sem-campanha': 0, codigo: 40, 'custo-sms': 10000 },
      hudTargets: { 'times-canal': 1, duplicados: 0, 'perdidos-compra': 0, 'estorno-antes': 0, 'fora-de-hora': 0, codigo: 15, 'custo-sms': 5000 },
      scene: {
        add: [
          { id: 'times', kind: 'servico', label: 'Serviços do banco', col: 0, row: 1, parts: ['cartão: push direto', 'login: SMS', 'marketing: planilha'] },
          { id: 'push', kind: 'externo', label: 'Provedor de push', col: 3, row: 0, meta: '500 por segundo' },
          { id: 'sms', kind: 'externo', label: 'Provedor de SMS', col: 3, row: 1, meta: '100 por segundo' },
          { id: 'clientes', kind: 'pessoas', label: 'Clientes', col: 4, row: 1, meta: '2 milhões' },
        ],
        addLinks: [
          { id: 'times-push', from: 'times', to: 'push', label: 'compra, campanha' },
          { id: 'times-sms', from: 'times', to: 'sms', label: 'código, campanha' },
          { id: 'push-clientes', from: 'push', to: 'clientes' },
          { id: 'sms-clientes', from: 'sms', to: 'clientes' },
        ],
        trace: [
          { link: 'times-push', kind: 'req', note: 'compra aprovada' },
          { link: 'times-push', kind: 'falha', reverse: true, note: 'recusado: limite' },
          { link: 'times-sms', kind: 'req', note: 'código: 40 s' },
          { link: 'sms-clientes', kind: 'res' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/10-arquitetura-de-notificacoes', 'componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Gravar e avisar sem perder?',
      prompt: 'O cartão grava a compra aprovada no banco dele e, logo depois, chama o provedor de push. Quando cai entre os dois, o aviso se perde. O que fazer?',
      body: ['Uma pergunta de um módulo anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'antes',
          label: 'Chamar o provedor antes de gravar a compra no banco',
          consequence: 'Troca um erro pelo outro: o cliente recebe o aviso de uma compra que não foi gravada.',
          hud: {},
        },
        {
          id: 'caixa',
          label: 'Gravar o aviso na caixa de saída, com a compra',
          consequence: 'Isso: compra e aviso entram na mesma transação, e o retransmissor leva o aviso depois.',
          hud: {},
        },
        {
          id: 'repetir',
          label: 'Repetir a chamada ao provedor até ela dar certo',
          consequence: 'Repetir não ajuda quando quem caiu foi o próprio cartão: ninguém sobra para repetir.',
          hud: {},
        },
      ],
      recommended: 'caixa',
      explanation: ['Gravar e chamar em seguida é a escrita dupla do módulo 7; a caixa de saída garante que o aviso sai. Falta decidir para onde ele vai: hoje, cada time fala com os provedores do seu jeito.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'servico',
      kind: 'decisao',
      short: 'Central',
      title: 'Um serviço à parte?',
      prompt: 'Três times mandam avisos de três jeitos, e o time de segurança quer avisar por WhatsApp no ano que vem. Como organizar os avisos?',
      body: ['O painel mostra quantos times mudam código para avisar por um canal novo, além do que o pedido já trouxe: avisos repetidos e perdidos, a promoção fora de hora, o código atrasado e o gasto com SMS.'],
      options: [
        {
          id: 'biblioteca',
          label: 'Uma biblioteca de envio comum, usada dentro de cada um dos serviços',
          consequence: 'O código de envio fica igual, mas cada time ainda tem a sua cópia e o seu deploy: para o WhatsApp, três times atualizam a biblioteca. E a campanha continua rodando dentro do marketing, disputando o provedor com a compra.',
          hud: { 'times-canal': 3 },
          scene: { update: [{ id: 'times', meta: 'biblioteca comum' }] },
        },
        {
          id: 'central',
          label: 'Um serviço de notificações, avisado pelos times com eventos',
          consequence: 'A central recebe "compra aprovada", "código gerado" e "campanha" e decide canal, texto e ritmo. O WhatsApp entra mudando só a central.',
          hud: { 'times-canal': 1 },
        },
        {
          id: 'por-canal',
          label: 'Um serviço para cada canal: push, SMS e e-mail',
          consequence: 'Cada time precisa saber qual serviço chamar para cada cliente, e o WhatsApp vira um quarto serviço que os três times aprendem a chamar. Decidir "push, senão SMS" exige conversar com os três a cada aviso.',
          hud: { 'times-canal': 3 },
          scene: {
            add: [
              { id: 's-push', kind: 'servico', label: 'Serviço de push', col: 2, row: 0 },
              { id: 's-sms', kind: 'servico', label: 'Serviço de SMS', col: 2, row: 1 },
            ],
            removeLinks: ['times-push', 'times-sms'],
            addLinks: [
              { id: 'times-spush', from: 'times', to: 's-push' },
              { id: 'times-ssms', from: 'times', to: 's-sms' },
              { id: 'spush-push', from: 's-push', to: 'push' },
              { id: 'ssms-sms', from: 's-sms', to: 'sms' },
            ],
          },
        },
      ],
      recommended: 'central',
      explanation: [
        'A central tem os motivos medidos da lição Quando separar um serviço: carga muito diferente (uma campanha de 2 milhões contra ≈104 compras por segundo), provedores de fora que falham e mudam, e três times produzindo avisos. Separada, ela passa no teste do deploy independente: o WhatsApp entra sem mexer no cartão.',
        'Um serviço por canal seria um monolito distribuído: decidir o canal de cada aviso precisa dos três juntos. Dentro da central, cada provedor fica atrás de um adaptador do parceiro, como no módulo 7: trocar de provedor de SMS mexe no adaptador, e não no resto da central.',
      ],
      diff: [
        { op: '+', text: 'Central de notificações' },
        { op: '+', text: 'Times publicam eventos; a central escolhe o canal' },
      ],
      hud: { 'times-canal': 1 },
      scene: {
        removeLinks: ['times-push', 'times-sms'],
        add: [
          { id: 'eventos', kind: 'fila', label: 'Eventos', col: 1, row: 1 },
          { id: 'central', kind: 'servico', label: 'Central', col: 2, row: 1, parts: ['canal', 'texto', 'ritmo'] },
        ],
        addLinks: [
          { id: 'times-eventos', from: 'times', to: 'eventos', label: 'publica' },
          { id: 'eventos-central', from: 'eventos', to: 'central' },
          { id: 'central-push', from: 'central', to: 'push' },
          { id: 'central-sms', from: 'central', to: 'sms' },
        ],
        trace: [
          { link: 'times-eventos', kind: 'fila', note: 'compra aprovada' },
          { link: 'eventos-central', kind: 'fila' },
          { link: 'central-push', kind: 'req', note: 'push' },
          { link: 'push-clientes', kind: 'res' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/10-arquitetura-de-notificacoes', 'arquitetura-e-estilos/09-microsservicos'],
      objetivo: 0,
    },
    {
      id: 'contatos',
      kind: 'decisao',
      short: 'Contatos',
      title: 'Para onde mandar',
      prompt: 'Para mandar, a central precisa do token do aparelho, do telefone e do que o cliente aceita receber. Tudo isso é do Cadastro. Como a central obtém esses dados?',
      body: ['O painel passa a mostrar as quebras por mudança do outro time e a disponibilidade dos avisos de compra.'],
      conceitos: [
        {
          id: 'preferencias-de-notificacao',
          termo: 'Preferências de notificação',
          texto: 'O que cada cliente aceita receber e por onde: promoções sim ou não, por quais canais, e um horário de silêncio. Valem para promoções e novidades; código de acesso e alerta de segurança chegam sempre.',
        },
      ],
      options: [
        {
          id: 'ler-banco',
          label: 'Ler as tabelas de contatos direto no banco do Cadastro',
          consequence: 'Funciona até o Cadastro mudar uma tabela. Como as rotas da Feira em Casa, os avisos param sem nada de errado na central: ≈3 quebras por trimestre.',
          hud: { quebras: 3, 'disp-avisos': 99.9 },
          scene: {
            add: [{ id: 'cadastro', kind: 'servico', label: 'Cadastro', col: 1, row: 0 }],
            addLinks: [{ id: 'central-cadastro', from: 'central', to: 'cadastro', label: 'lê as tabelas' }],
          },
        },
        {
          id: 'perguntar',
          label: 'Perguntar ao Cadastro, pela API dele, antes de cada aviso',
          consequence: 'No almoço, ≈104 perguntas por segundo chegam ao Cadastro, e cada aviso de compra passa a depender de dois serviços no ar: 0,999 × 0,999 ≈ 99,8%.',
          hud: { quebras: 0, 'disp-avisos': 99.8 },
          scene: {
            add: [{ id: 'cadastro', kind: 'servico', label: 'Cadastro', col: 1, row: 0, state: 'sobrecarga', meta: '104 por segundo' }],
            addLinks: [{ id: 'central-cadastro', from: 'central', to: 'cadastro', label: 'pergunta' }],
          },
        },
        {
          id: 'copia',
          label: 'Guardar uma cópia, atualizada pelos eventos do Cadastro',
          consequence: 'O Cadastro publica "contato alterado", e a central guarda token, telefone e o que o cliente aceita, no próprio banco. Os avisos não dependem do Cadastro estar no ar; a cópia fica alguns segundos atrás.',
          hud: { quebras: 0, 'disp-avisos': 99.9 },
        },
      ],
      recommended: 'copia',
      explanation: [
        'É a cópia local da lição Cada serviço com seus dados: o Cadastro é o dono, e a central guarda só o que usa. Entre o que ela guarda estão as **preferências de notificação**: promoção sim ou não, por quais canais, e o horário de silêncio, das 22h às 8h.',
        'A cópia é só leitura. Quando a central descobre um token que não funciona mais, ela avisa o Cadastro, que é quem apaga.',
      ],
      diff: [
        { op: '+', text: 'Cópia de contatos e preferências na central' },
        { op: '+', text: 'Cadastro publica "contato alterado"' },
      ],
      hud: { quebras: 0, 'disp-avisos': 99.9 },
      scene: {
        add: [
          { id: 'cadastro', kind: 'servico', label: 'Cadastro', col: 1, row: 0 },
          { id: 'banco-central', kind: 'banco', label: 'Banco da central', col: 2, row: 2, parts: ['contatos', 'preferências'] },
        ],
        addLinks: [
          { id: 'cadastro-eventos', from: 'cadastro', to: 'eventos', label: 'contato alterado' },
          { id: 'central-banco', from: 'central', to: 'banco-central' },
        ],
        trace: [
          { link: 'cadastro-eventos', kind: 'fila', note: 'telefone novo' },
          { link: 'eventos-central', kind: 'fila' },
          { link: 'central-banco', kind: 'req', note: 'atualiza a cópia' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes', 'arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos'],
      objetivo: 0,
    },
    {
      id: 'eventos',
      kind: 'solucao',
      short: 'Eventos',
      title: 'Um evento, quem quiser ouvir',
      body: [
        'O cartão não chama mais ninguém: grava a compra e o evento "compra aprovada" na mesma transação, na caixa de saída, e o retransmissor publica no tópico "compras". A central assina; o antifraude também. O cartão não sabe quem ouve, e os 300 avisos perdidos por dia entre gravar e chamar acabam.',
        'Os tópicos são logs de eventos com retenção de 7 dias. Quando o app ganhou a caixa de avisos (o sininho com as últimas compras), ela começou do início do log e já abriu com a semana inteira.',
      ],
      diff: [
        { op: '+', text: 'Tópicos "compras", "códigos", "campanhas", "contatos"' },
        { op: '+', text: 'Caixa de saída no cartão; log de 7 dias' },
      ],
      hud: { 'perdidos-compra': 0, idade: 1, separadas: 0 },
      scene: {
        update: [
          { id: 'eventos', meta: 'log de 7 dias' },
          { id: 'times', parts: ['cartão: caixa de saída', 'login', 'marketing'] },
        ],
        trace: [
          { link: 'times-eventos', kind: 'fila', note: 'compra aprovada' },
          { link: 'eventos-central', kind: 'fila', note: 'assinatura' },
          { link: 'central-push', kind: 'req', note: 'push' },
        ],
      },
      aprofundar: ['mensageria-e-processamento-assincrono/02-modelos-de-troca-e-roteamento-de-mensagens', 'mensageria-e-processamento-assincrono/03-filas-versus-logs-de-eventos'],
      objetivo: 1,
    },
    {
      id: 'duas-vezes',
      kind: 'decisao',
      short: 'Repetido',
      title: 'O push de compra que chegou duas vezes',
      prompt: 'Como já acontecia no cartão, num deploy da central ≈0,1% dos eventos de compra voltam a ser entregues ao leitor depois de o push já ter saído: 3.000 avisos repetidos por dia. Compras acima de R$ 1.000 avisam por push e por e-mail. Como evitar a repetição?',
      body: ['O painel mostra os avisos de compra repetidos e perdidos por dia.'],
      options: [
        {
          id: 'antes',
          label: 'Confirmar cada mensagem assim que ela chega, antes de mandar o push',
          consequence: 'Nada se repete, mas a mensagem confirmada e não mandada, quando o leitor cai, some: ≈3.000 compras por dia sem aviso.',
          hud: { duplicados: 0, 'perdidos-compra': 3000 },
          scene: { update: [{ id: 'clientes', meta: '3.000 sem aviso' }] },
        },
        {
          id: 'registro',
          label: 'Anotar (evento, cliente, canal) e mandar a chave ao provedor',
          consequence: 'A central confere o registro antes de mandar e anota depois; o id vai como chave de idempotência ao provedor. A compra de R$ 1.500 sai uma vez por push e uma vez por e-mail.',
          hud: { duplicados: 0, 'perdidos-compra': 0 },
        },
        {
          id: 'exatamente',
          label: 'Ligar a opção "exatamente uma vez" do intermediário',
          consequence: 'A promessa vale dentro do intermediário. O push já saiu para o provedor quando o leitor cai: ≈3.000 por dia continuam repetidos.',
          hud: { duplicados: 3000, 'perdidos-compra': 0 },
          scene: { update: [{ id: 'eventos', meta: '"exatamente uma vez"' }] },
        },
      ],
      recommended: 'registro',
      explanation: [
        'É a deduplicação da lição Entrega repetida: confirmar depois do efeito e conferir o registro de mensagens processadas. Aqui a chave é (evento, cliente, canal), porque o mesmo evento pode sair por push e por e-mail, e cada canal sai uma vez.',
        'Na queda exata entre mandar e anotar, a chave de idempotência faz o provedor reconhecer o segundo envio.',
      ],
      diff: [
        { op: '+', text: 'Registro único por (evento, cliente, canal)' },
        { op: '+', text: 'Chave de idempotência no provedor' },
      ],
      hud: { duplicados: 0, 'perdidos-compra': 0 },
      scene: {
        update: [{ id: 'banco-central', parts: ['contatos', 'preferências', 'enviados'] }],
        trace: [
          { link: 'eventos-central', kind: 'fila', note: 'de novo' },
          { link: 'central-banco', kind: 'req', note: 'já enviado?' },
          { link: 'eventos-central', kind: 'res', reverse: true, note: 'confirma' },
        ],
      },
      aprofundar: ['mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao'],
      objetivo: 1,
    },
    {
      id: 'ordem',
      kind: 'decisao',
      short: 'Ordem',
      title: 'Compra e estorno fora de ordem',
      prompt: 'A central lê os eventos com 8 leitores. Quando a loja estorna uma compra logo depois de aprovar, ≈30 clientes por dia recebem o estorno antes da compra e ligam assustados. Qual a chave de partição?',
      body: ['O painel mostra os clientes que veem o estorno antes da compra e a idade do item mais antigo esperando.'],
      options: [
        {
          id: 'tipo',
          label: 'O tipo do evento: compra, estorno, código',
          consequence: 'A compra e o estorno do mesmo cartão caem em partes diferentes e continuam correndo um contra o outro: ≈30 por dia.',
          hud: { 'estorno-antes': 30, idade: 1 },
          scene: { update: [{ id: 'eventos', meta: 'dividido por tipo' }] },
        },
        {
          id: 'conta',
          label: 'O número da conta do cartão',
          consequence: 'Compra e estorno da mesma conta caem na mesma partição, em ordem. As contas diferentes seguem em paralelo nos 8 leitores.',
          hud: { 'estorno-antes': 0, idade: 1 },
        },
        {
          id: 'canal',
          label: 'O canal do aviso: push, SMS ou e-mail',
          consequence: 'Três partes para 8 leitores: 5 ficam parados, e a parte do push recebe quase tudo. No almoço, a idade chega a ≈5 minutos, e a compra e o estorno continuam fora de ordem quando vão por canais diferentes.',
          hud: { 'estorno-antes': 30, idade: 5 },
          scene: { update: [{ id: 'central', state: 'sobrecarga', meta: '5 leitores parados' }] },
        },
      ],
      recommended: 'conta',
      explanation: ['A ordem que importa é a de cada conta: a chave de partição é o número da conta, como na transferência da lição Ordem e partições. Com 24 partições, os 8 leitores de hoje podem virar 24 sem mudar a chave.'],
      diff: [{ op: '+', text: 'Partições pelo número da conta' }],
      hud: { 'estorno-antes': 0, idade: 1 },
      scene: {
        update: [{ id: 'eventos', meta: '24 partes, por conta' }],
        trace: [
          { link: 'times-eventos', kind: 'fila', note: 'conta 51: compra' },
          { link: 'times-eventos', kind: 'fila', note: 'conta 51: estorno' },
          { link: 'eventos-central', kind: 'fila', note: 'em ordem' },
        ],
      },
      aprofundar: ['mensageria-e-processamento-assincrono/07-particionamento-ordem-e-grupos-de-consumidores'],
      objetivo: 1,
    },
    {
      id: 'token-vencido',
      kind: 'decisao',
      short: 'Token',
      title: 'Token vencido e número inválido',
      prompt: 'No almoço, ≈1% dos pushes de compra voltam com "token inválido": o cliente reinstalou o app. Alguns SMS voltam com "número inexistente". O leitor tenta cada um 5 vezes, e a partição espera. O que fazer com os que falham?',
      body: ['Ontem, no almoço, a idade do item mais antigo chegou a 12 minutos por causa dessas tentativas.'],
      options: [
        {
          id: 'insistir',
          label: 'Tentar de novo, com uma pausa, até o provedor aceitar o push daquele token',
          consequence: 'Token inválido não volta a valer: cada um prende a partição até o fim das tentativas. No almoço, a idade volta a ≈12 minutos.',
          hud: { idade: 12, separadas: 0 },
          scene: { update: [{ id: 'central', state: 'sobrecarga', meta: 'tenta 5 vezes' }] },
        },
        {
          id: 'por-motivo',
          label: 'Token inválido: avisar o Cadastro e seguir; erro desconhecido: separar',
          consequence: 'Para token inválido e número inexistente, a central guarda o token recusado numa lista própria, deixa de usá-lo e publica o aviso para o Cadastro, que é quem apaga. O erro que ela não conhece vai para as mortas, com o motivo e um alerta: ≈1 por dia. Provedor fora do ar: o leitor pausa.',
          hud: { idade: 1, separadas: 1 },
        },
        {
          id: 'separar-tudo',
          label: 'Separar à parte todo push que falhar, com o motivo',
          consequence: 'O dia normal vai bem. Mas na próxima queda de 20 minutos do provedor de push, no almoço, ≈125 mil avisos de compra vão para as mortas, para alguém devolver à mão.',
          hud: { idade: 1, separadas: 125000 },
          scene: { update: [{ id: 'central', meta: '125 mil separadas' }] },
        },
      ],
      recommended: 'por-motivo',
      explanation: [
        'Três motivos, três respostas, como na lição Fila de mensagens mortas. "Token inválido" é um erro permanente do destino: tentar de novo não adianta, e o dono do contato é o Cadastro, que apaga o token. O erro desconhecido pode ser mensagem venenosa: vai para as mortas, com motivo e alerta.',
        'E quando o provedor inteiro cai, nenhuma mensagem tem defeito: a central pausa o consumo e segue quando ele volta.',
      ],
      diff: [
        { op: '+', text: 'Token inválido: lista própria, avisa o Cadastro' },
        { op: '+', text: 'Erro desconhecido: mensagens mortas, com alerta' },
        { op: '~', text: 'Provedor fora: pausa' },
      ],
      hud: { idade: 1, separadas: 1 },
      scene: {
        update: [{ id: 'central', meta: 'separa por motivo' }],
        trace: [
          { link: 'central-push', kind: 'req', note: 'push' },
          { link: 'central-push', kind: 'falha', reverse: true, note: 'token inválido' },
          { link: 'eventos-central', kind: 'fila', reverse: true, note: 'publica o aviso' },
          { link: 'cadastro-eventos', kind: 'fila', reverse: true, note: 'Cadastro apaga' },
        ],
      },
      aprofundar: ['mensageria-e-processamento-assincrono/08-retentativas-no-consumidor-e-mensagens-venenosas', 'componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app'],
      objetivo: 1,
    },
    {
      id: 'campanha',
      kind: 'decisao',
      short: 'Campanha',
      title: 'A campanha de 2 milhões',
      prompt: 'A próxima campanha vai a 2 milhões de clientes às 19h: 1,8 milhão por push e 200 mil, sem o app, por SMS. A noite também tem compras. Como a campanha sai?',
      body: ['O painel mostra a idade do item mais antigo esperando, agora com as compras da noite, e as promoções entregues depois das 22h.'],
      options: [
        {
          id: 'de-uma-vez',
          label: 'O marketing publica os 2 milhões de uma vez, e a central manda',
          consequence: 'A central recebe 2 milhões de avisos na frente das compras da noite. O provedor de push aceita 500 por segundo: uma compra feita às 19h01 espera atrás da campanha, até ≈60 minutos.',
          hud: { idade: 60, 'fora-de-hora': 0 },
          scene: { update: [{ id: 'eventos', state: 'sobrecarga', meta: '2 milhões na frente' }] },
        },
        {
          id: 'ritmo',
          label: 'A central lê os clientes aos poucos, no ritmo do provedor',
          consequence: 'A central pede a próxima página de clientes só quando a anterior saiu, e manda 450 pushes por segundo, deixando 50 para as compras da noite (≈40 por segundo) e os códigos. 1.800.000 ÷ 450 = 4.000 s, ≈67 minutos: a campanha termina às 20h07.',
          hud: { idade: 1, 'fora-de-hora': 0 },
        },
        {
          id: 'pausas',
          label: 'Manter a planilha, com pausas maiores entre as tentativas',
          consequence: 'As pausas maiores esticam a noite ainda mais: os últimos recebem às 3h, e ≈600 mil clientes acordam com a promoção.',
          hud: { idade: 1, 'fora-de-hora': 600000 },
          scene: { update: [{ id: 'times', meta: 'planilha até as 3h' }] },
        },
      ],
      recommended: 'ritmo',
      explanation: [
        'É limitar o consumo ao destino, da lição Pressão de volta: o destino é o provedor, que aceita 500 por segundo da conta do banco: o limite por cliente do módulo 8, visto do lado de quem chama. A campanha é lida em páginas, e a próxima só vem quando a anterior saiu: nada se acumula na frente das compras.',
        'O horário de silêncio das preferências também vale: quem não quer promoção depois das 22h não recebe, mesmo se a campanha atrasar.',
      ],
      diff: [
        { op: '~', text: 'Campanha em páginas, 450 por segundo' },
        { op: '+', text: '50 por segundo reservados para as compras' },
      ],
      hud: { idade: 1, 'fora-de-hora': 0 },
      scene: {
        update: [{ id: 'central', meta: 'campanha: 450/s' }],
        trace: [
          { link: 'times-eventos', kind: 'fila', note: 'campanha' },
          { link: 'eventos-central', kind: 'fila', note: 'página 1' },
          { link: 'central-push', kind: 'req', note: '450 por segundo' },
          { link: 'eventos-central', kind: 'fila', note: 'página 2' },
        ],
      },
      aprofundar: ['mensageria-e-processamento-assincrono/10-back-pressure-e-controle-de-fluxo'],
      objetivo: 2,
    },
    {
      id: 'codigo',
      kind: 'decisao',
      short: 'Código',
      title: 'O código que levou 40 s',
      prompt: 'Nas noites de campanha, o código de acesso ainda leva até 40 s. O rastro de um código lento mostra: 2 ms no login, 38 s esperando na central atrás dos SMS da campanha, 1 s no provedor de SMS. O que fazer?',
      body: [
        'Os 200 mil SMS da campanha saem a 100 por segundo, o limite do provedor: 2.000 s, ≈33 minutos. A central os lê em páginas de 4.000, e um código que chega atrás de uma página espera a vez. O painel mostra o tempo até o código chegar e o gasto com SMS de códigos.',
      ],
      conceitos: [
        {
          id: 'faixa-de-prioridade',
          termo: 'Faixa de prioridade',
          texto: 'Uma fila e uma parte do limite de cada provedor reservadas para um tipo de aviso: o código e o alerta de segurança nunca esperam atrás da campanha. A campanha usa o que sobra.',
          formas: ['faixas de prioridade'],
        },
      ],
      options: [
        {
          id: 'instancias',
          label: 'Mais instâncias da central, ligadas só nas noites de campanha',
          consequence: 'A central fica mais rápida, mas o limite é do provedor de SMS, 100 por segundo: o código continua atrás da página da campanha, ≈40 s.',
          hud: { codigo: 40 },
          scene: { update: [{ id: 'central', meta: '2× instâncias' }] },
        },
        {
          id: 'faixa',
          label: 'Uma fila à parte para códigos, com limite de SMS reservado',
          consequence: 'Os códigos têm a sua fila e uma parte reservada em cada provedor: 30 SMS por segundo e, no push, a folga deixada fora da campanha. A campanha usa os outros 70 SMS e termina em ≈48 minutos. O código chega em ≈3 s, com ou sem campanha.',
          hud: { codigo: 3 },
        },
        {
          id: 'sem-sms',
          label: 'Tirar o SMS da campanha e mandar a promoção só a quem tem o app',
          consequence: 'O código volta a ≈3 s, mas 200 mil clientes sem o app nunca mais recebem campanha, e a próxima campanha por SMS traz o problema de volta.',
          hud: { codigo: 3, 'sem-campanha': 200000 },
          scene: { update: [{ id: 'times', meta: '200 mil sem campanha' }] },
        },
        {
          id: 'email',
          label: 'Mandar o código por e-mail nas noites de campanha',
          consequence: 'O e-mail não tem fila de campanha, mas chega em até 2 minutos e às vezes no lixo eletrônico. O cliente pede outro código.',
          hud: { codigo: 120 },
          scene: { update: [{ id: 'clientes', meta: 'código no lixo' }] },
        },
      ],
      recommended: 'faixa',
      explanation: [
        'A cascata do rastro apontou onde o tempo foi: na fila da central, não no provedor. A resposta é uma **faixa de prioridade**: fila própria e parte do limite reservada para códigos e alertas de segurança. A campanha fica com o que sobra; termina um pouco depois, e ninguém espera o código.',
        'Com 70 SMS por segundo, os 200 mil da campanha levam ≈2.860 s, ≈48 minutos: às 19h48, longe das 22h.',
      ],
      diff: [
        { op: '+', text: 'Faixa de códigos: fila própria, 30 SMS por segundo' },
        { op: '~', text: 'Campanha usa o que sobra' },
      ],
      hud: { codigo: 3 },
      scene: {
        update: [{ id: 'central', parts: ['faixa: códigos', 'faixa: compras', 'faixa: campanha'], meta: 'faixas' }],
        trace: [
          { link: 'times-eventos', kind: 'fila', note: 'código gerado' },
          { link: 'eventos-central', kind: 'fila', note: 'faixa de códigos' },
          { link: 'central-sms', kind: 'req', note: '≈3 s' },
          { link: 'sms-clientes', kind: 'res' },
        ],
      },
      aprofundar: ['observabilidade-e-operacao/06-tracing-distribuido', 'componentes-comuns-de-produto/10-arquitetura-de-notificacoes'],
      objetivo: 2,
    },
    {
      id: 'push-depois-sms',
      kind: 'decisao',
      short: 'Canais',
      title: 'Push, depois SMS',
      prompt: 'Os códigos por SMS custam R$ 10 mil por dia, e 70% dos clientes estão com o celular na mão e o app instalado quando pedem um. O código vale 5 minutos. Como mandar?',
      body: ['O painel mostra o tempo até o código chegar, no pior caso, e o gasto com SMS de códigos por dia.'],
      conceitos: [
        {
          id: 'validade-da-notificacao',
          termo: 'Validade da notificação',
          texto: 'Até quando um aviso ainda serve: o código, 5 minutos; a promoção "só hoje", até as 22h. Passado o prazo, a central não manda, e o SMS que sairia tarde é cancelado.',
          formas: ['validade do aviso'],
        },
      ],
      options: [
        {
          id: 'os-dois',
          label: 'Mandar push e SMS ao mesmo tempo',
          consequence: 'O código chega rápido, e o gasto não muda: os 200 mil SMS continuam saindo, R$ 10 mil por dia.',
          hud: { codigo: 3, 'custo-sms': 10000 },
          scene: { update: [{ id: 'sms', meta: '200 mil por dia' }] },
        },
        {
          id: 'so-push',
          label: 'Só push, que não custa nada a cada envio',
          consequence: 'Sai de graça, mas 30% dos clientes não estão com o app à mão: para eles o código não chega, e pedem outro, e outro.',
          hud: { codigo: null, 'custo-sms': 0 },
          scene: { update: [{ id: 'clientes', meta: '30% sem código' }] },
        },
        {
          id: 'coordenador',
          label: 'Push primeiro; SMS só se em 10 s o push não chegar ao app',
          consequence: 'A central manda o push e espera 10 s pelo aviso do app de que ele chegou. Se não chegou, manda o SMS; se o cliente já entrou, não manda nada. 30% vão por SMS: 60 mil por dia, R$ 3 mil. O pior caso passa a ≈13 s.',
          hud: { codigo: 13, 'custo-sms': 3000 },
        },
        {
          id: 'reage',
          label: 'O push publica quando falha, e o serviço de SMS reage ao evento',
          consequence: 'Ninguém sabe que o cliente já entrou nem que o código venceu: SMS saem para quem já está no app e para códigos vencidos. ≈80 mil por dia, R$ 4 mil.',
          hud: { codigo: 13, 'custo-sms': 4000 },
          scene: { update: [{ id: 'central', meta: 'sem coordenador' }] },
        },
      ],
      recommended: 'coordenador',
      explanation: [
        'O código vira uma saga com orquestração: a central coordena push, espera e SMS, e guarda em que passo cada código está. Mandar um aviso é o passo sem volta: não se desmanda um push. Por isso a decisão de mandar o SMS vem depois de conferir se o cliente já entrou, e o único jeito de compensar um aviso errado é outro aviso, de correção.',
        'Cada aviso tem a sua **validade da notificação**: o código vale 5 minutos, e o SMS de um código vencido não sai. A promoção "só hoje" vale até as 22h; o que não saiu até lá é cancelado.',
      ],
      diff: [
        { op: '+', text: 'Código: push, espera 10 s, SMS se preciso' },
        { op: '+', text: 'Validade: 5 min no código, 22h na promoção' },
        { op: '~', text: 'SMS de códigos: 200 mil → 60 mil por dia' },
      ],
      hud: { codigo: 13, 'custo-sms': 3000 },
      scene: {
        update: [
          { id: 'central', meta: 'coordena o código' },
          { id: 'sms', meta: '60 mil códigos/dia' },
        ],
        trace: [
          { link: 'central-push', kind: 'req', note: 'código' },
          { link: 'push-clientes', kind: 'falha', note: 'não chegou' },
          { link: 'central-sms', kind: 'req', note: 'após 10 s' },
          { link: 'sms-clientes', kind: 'res' },
        ],
      },
      aprofundar: ['sistemas-distribuidos-e-consistencia/15-saga', 'componentes-comuns-de-produto/13-notificacoes-push-sms-e-in-app'],
      objetivo: 3,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, o mesmo raciocínio',
      prompt: 'Um hospital avisa pacientes de três coisas: resultado de exame pronto, lembrete da consulta de daqui a 1 hora e uma campanha de vacinação para 300 mil pessoas. Na noite da campanha, os lembretes atrasam. O que fazer?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'instancias',
          label: 'Mais instâncias durante a campanha de vacinação',
          consequence: 'Se o limite é do provedor, mais instâncias só fazem a fila andar no mesmo ritmo.',
          hud: {},
        },
        {
          id: 'faixa',
          label: 'Faixa à parte para lembretes, com validade até a consulta',
          consequence: 'Isso: o lembrete não espera a campanha e, se a consulta já passou, não sai.',
          hud: {},
        },
        {
          id: 'madrugada',
          label: 'Mandar a campanha de madrugada, quando ninguém tem consulta',
          consequence: 'Os lembretes ficam livres, mas 300 mil pessoas recebem a campanha de madrugada.',
          hud: {},
        },
      ],
      recommended: 'faixa',
      explanation: ['Faixa de prioridade para o que é urgente, validade para o que perde o sentido, e a campanha no ritmo do provedor: o mesmo desenho do Banco Ipê.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Um lugar só para avisar',
      body: [
        'A central de notificações saiu como serviço por motivos medidos e guarda uma cópia dos contatos e das **preferências de notificação**. Os times publicam eventos pela caixa de saída; a central assina, deduplica por (evento, cliente, canal), lê em ordem por conta, separa por motivo o que falha e manda a campanha no ritmo do provedor. O rastro mostrou o código atrás da campanha, e a **faixa de prioridade** resolveu. O código vai por **notificação push** primeiro, com SMS só quando preciso, e cada aviso tem a sua **validade da notificação**.',
        'Avisos repetidos, perdidos e fora de ordem foram a zero, a promoção não chega depois das 22h, o código chega em até ≈13 s, e o SMS de códigos caiu de R$ 10 mil para R$ 3 mil por dia.',
      ],
      callout: { tone: 'ideia', text: 'Quem produz o fato não decide o canal: publica, e a central avisa do jeito certo, na hora certa.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
