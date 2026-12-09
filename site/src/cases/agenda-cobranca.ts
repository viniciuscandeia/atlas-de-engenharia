import type { Case } from './types';
import { metricasVenda as mv } from './licoes-vender-como-servico';

// Caso que fecha o módulo 21. Roteiro em docs/planejamento/modulos/21-vender-como-servico.md; fontes:
// entrevistas/system-design/05-sistema-de-pagamentos.md (idempotência, razão, conciliação; deixa assinaturas e
// disputas fora, e o caso continua daí), os casos reais 25 (cobrança que não repete) e 51 (comando com entrada errada,
// piso e ritmo). Não há entrevista de assinatura ou de produto vendido como serviço.
// Continua a agenda do M20 (agenda-para-clinicas.ts): 1.500 clínicas pequenas (≈4 profissionais) + a rede (60 unidades,
// 600 dentistas) = 6.600 profissionais; 79.200 consultas por dia útil; 22 dias úteis por mês; 1,6 milhão de pacientes.
// Contas:
// - Planos: Consultório R$ 89 × 3.600 = 320.400; Clínica R$ 129 × 2.400 = 309.600; rede R$ 70 × 600 = 42.000.
//   Receita R$ 672.000. Fatura média de clínica pequena: 630.000 ÷ 1.500 = R$ 420 + R$ 12,80 de lembretes = R$ 432,80.
// - Lembretes: 200 por profissional incluídos, R$ 0,05 além. 4 × 12 × 22 = 1.056 − 800 = 256 × 0,05 = R$ 12,80.
//   1.500 × 1.056 = 1.584.000 por mês.
// - Assento novo em 15/04, período 10/04 a 10/05: 12.900 × 25 ÷ 30 = 10.750 centavos.
// - Reajuste de 5%: 8.900 → 9.345 → 9.812 (9.812,25 arredondado); R$ 4,67 por profissional; 210 × 4 × 4,67 = R$ 3.922,80.
// - Recusas: 75 de 1.500 (5%); 48 consultas por clínica por dia.
// Estados: 0 = ok, 1 = em risco, 2 = violado. Números ilustrativos, contas fechadas.

export const agendaCobranca = {
  id: 'agenda-para-clinicas-a-cobranca',
  locale: 'pt-br',
  title: 'Agenda para clínicas: a cobrança',
  summary: 'A agenda vira assinatura com planos e cobrança por uso.',
  minutes: 30,
  formato: 'caso',
  modulo: '21-vender-como-servico',
  objetivos: [
    'Cobrar 1.501 clínicas por profissional e por contrato, com o código perguntando pelo direito',
    'Contar os lembretes ao centavo e manter a agenda de pé quando a cobrança cai',
    'Lidar com cartão recusado sem parar a consulta de ninguém',
    'Dar ao suporte ferramentas sem prontuário, corrigir sem piorar e devolver os dados de quem sai',
  ],
  premises: [
    { id: 'P1', text: 'A agenda do módulo 20: 1.500 clínicas pequenas (≈4 profissionais cada: 6.000) e a rede odontológica (60 unidades, 600 dentistas). 79.200 consultas por dia útil; 22 dias úteis por mês; 1,6 milhão de pacientes.' },
    { id: 'P2', text: 'Planos por profissional: Consultório R$ 89 (3.600 profissionais) e Clínica R$ 129 (2.400). A rede, em contrato, R$ 70 por dentista (600). 320.400 + 309.600 + 42.000 = R$ 672.000 por mês.' },
    { id: 'P3', text: 'Lembretes: 200 por profissional incluídos, R$ 0,05 cada além. Clínica típica: 4 × 12 × 22 = 1.056 − 800 = 256 × R$ 0,05 = R$ 12,80 por mês.' },
    { id: 'P4', text: 'Teste de 14 dias: ≈120 clínicas novas por mês, 35% assinam (42). Cartões: 1.500, ≈5% recusados (75). Suporte: 4 pessoas, 300 chamados por semana. ≈30 clínicas saem por mês.' },
  ],
  metrics: [
    { id: 'receita', curto: 'Receita', label: 'Receita dos planos por mês', unit: 'R$/mês', origem: 'calculado', better: 'up', format: 'brl', icon: 'moedas' },
    mv.lugares,
    mv.erroCobranca,
    { id: 'agenda-parada', curto: 'Parada', label: 'Minutos sem marcar consulta quando a cobrança cai', unit: 'min', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
    { id: 'consultas-bloqueadas', curto: 'Bloqueadas', label: 'Consultas já marcadas bloqueadas pela cobrança, por dia', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'bandeira' },
    mv.divida,
    { id: 'cancelamentos', curto: 'Cancelam', label: 'Clínicas que cancelam no mês por causa disso', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
    mv.autorERegra,
    { id: 'prontuario-a-vista', curto: 'Prontuário', label: 'Prontuário à vista do suporte', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'escudo' },
    { id: 'prontuarios-perdidos', curto: 'Perdidos', label: 'Prontuários que as clínicas que saem perdem, por mês', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'livro' },
    { id: 'dados-sem-motivo', curto: 'Sem motivo', label: 'Clínicas encerradas com dados guardados sem motivo, por ano', unit: '', origem: 'calculado', better: 'down', format: 'int', icon: 'livro' },
  ],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: 'Até agora, era tudo teste',
      body: [
        'O pedido: "A agenda está no ar para **1.501 clínicas** e, fora a rede, ninguém pagou nada: era tudo teste. A rede paga desde fevereiro, por contrato e com fatura feita à mão. Precisamos cobrar por profissional, cobrar os lembretes que passarem da franquia, lidar com cartão recusado, dar ferramentas ao suporte sem que ele veja prontuário e devolver os prontuários de quem sair."',
        'Hoje o suporte, 4 pessoas e 300 chamados por semana, entra no banco com um usuário só, e o banco tem os prontuários. O caso segue o primeiro ano da cobrança.',
      ],
      callout: { tone: 'ideia', text: 'Cada lição do módulo vira um passo deste caso, agora com clínicas no lugar das academias.' },
      diff: [{ op: '+', text: '1.501 clínicas; só a rede paga, por fatura à mão' }],
      hud: {
        receita: 42000,
        'lugares-plano-no-codigo': null,
        'erro-cobranca-mes': null,
        'agenda-parada': null,
        'consultas-bloqueadas': null,
        divida: null,
        cancelamentos: null,
        'autor-e-regra': 2,
        'prontuario-a-vista': 2,
        'prontuarios-perdidos': null,
        'dados-sem-motivo': null,
      },
      hudTargets: {
        receita: 672000,
        'lugares-plano-no-codigo': 0,
        'erro-cobranca-mes': 0,
        'agenda-parada': 0,
        'consultas-bloqueadas': 0,
        'autor-e-regra': 0,
        'prontuario-a-vista': 0,
        'prontuarios-perdidos': 0,
        'dados-sem-motivo': 0,
      },
      scene: {
        add: [
          { id: 'clinicas', kind: 'empresa', label: 'Clínicas pequenas', col: 0, row: 0, meta: '1.500, em teste' },
          { id: 'rede', kind: 'empresa', label: 'Rede odontológica', col: 0, row: 2, meta: '60 unidades' },
          { id: 'app', kind: 'servico', label: 'App da agenda', col: 2, row: 1 },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 4, row: 1, parts: ['consultas · clínica', 'prontuários · clínica'] },
          { id: 'suporte', kind: 'pessoas', label: 'Suporte', col: 4, row: 2, meta: '4 pessoas' },
        ],
        addLinks: [
          { id: 'clinicas-app', from: 'clinicas', to: 'app' },
          { id: 'rede-app', from: 'rede', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'suporte-banco', from: 'suporte', to: 'banco', label: 'usuário único' },
        ],
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'agenda de hoje' },
          { link: 'app-banco', kind: 'req' },
          { link: 'app-banco', kind: 'res', reverse: true },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/19-catalogo-precos-e-entitlements'],
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Uma ideia de antes',
      prompt: 'A recepção clicou duas vezes em "pagar", e saíram dois pedidos de cobrança ao provedor. O que impede a cobrança dupla?',
      body: ['Uma pergunta do módulo 07, antes de começar. Responda de cabeça.'],
      options: [
        {
          id: 'botao',
          label: 'Desabilitar o botão depois do primeiro clique',
          consequence: 'Ajuda na tela, mas a rede pode repetir o pedido sozinha depois de um timeout, e aí o botão não está no caminho.',
          hud: {},
        },
        {
          id: 'chave',
          label: 'A mesma chave de idempotência nos dois pedidos ao provedor',
          consequence: 'Isso: o provedor vê a mesma chave e devolve o resultado do primeiro, sem cobrar de novo.',
          hud: {},
        },
        {
          id: 'depois',
          label: 'Conferir no dia seguinte se houve cobrança dupla e devolver',
          consequence: 'Devolver depois custa tarifa e chamado, e a clínica vê duas cobranças no extrato.',
          hud: {},
        },
      ],
      recommended: 'chave',
      explanation: ['Chave de idempotência, uma por tentativa de pagamento. O caso usa a mesma ideia em outros lugares: no lembrete, no reajuste.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'assento',
      kind: 'decisao',
      short: 'Preço',
      title: 'Como cobrar as 1.500 clínicas',
      prompt: 'Como cobrar as 1.500 clínicas pequenas?',
      body: [
        'As clínicas têm de 1 a 12 profissionais, ≈4 em média, e a odontologia quer o prontuário com odontograma, que custa caro manter. A rede segue no contrato, a R$ 70 por dentista. O painel mostra a receita dos planos por mês e as perguntas pelo nome do plano no código.',
      ],
      conceitos: [
        {
          id: 'preco-por-assento',
          termo: 'Preço por assento',
          texto: 'O preço multiplicado pelo número de profissionais ativos. Desativar um profissional tira o assento da próxima cobrança, sem apagar a agenda nem os prontuários dele.',
          formas: ['preços por assento'],
        },
      ],
      options: [
        {
          id: 'fixo',
          label: 'Um preço fixo por clínica, R$ 199, de qualquer tamanho',
          consequence: '1.500 × R$ 199 = R$ 298.500, mais R$ 42.000 da rede: R$ 340.500. A clínica de 1 profissional paga o mesmo que a de 12, e as grandes saem a ≈R$ 17 por profissional.',
          hud: { receita: 340500, 'lugares-plano-no-codigo': 0 },
        },
        {
          id: 'consulta',
          label: 'R$ 0,30 por consulta marcada no mês',
          consequence: '6.000 × 12 × 22 = 1.584.000 consultas × R$ 0,30 = R$ 475.200, mais a rede: R$ 517.200. E a fatura muda todo mês com a agenda, difícil de prever.',
          hud: { receita: 517200, 'lugares-plano-no-codigo': 0 },
        },
        {
          id: 'especialidade',
          label: 'Um plano por especialidade, cada um com preço por profissional',
          consequence: 'A receita fecha, mas o código passa a perguntar "é odontologia?", "é psicologia?" em ≈40 lugares, e a clínica com dentista e psicóloga não cabe em plano nenhum.',
          hud: { receita: 672000, 'lugares-plano-no-codigo': 40 },
        },
        {
          id: 'assento',
          label: 'Por profissional ativo, em dois planos que listam o que dão',
          consequence: 'Consultório a R$ 89 (3.600 = R$ 320.400) e Clínica a R$ 129 (2.400 = R$ 309.600), mais a rede: R$ 672.000. O código pergunta "tem odontograma?" e "cabe mais um profissional?".',
          hud: { receita: 672000, 'lugares-plano-no-codigo': 0 },
        },
      ],
      recommended: 'assento',
      explanation: [
        '**Preço por assento**: cada profissional ativo é um assento, e a fatura cresce com a clínica. Desativar a dentista que saiu tira o assento da próxima cobrança, sem apagar a agenda nem os prontuários dela.',
        'Com as mesmas clínicas, a receita empata com a do plano por especialidade; decide a fatura previsível que cresce com a clínica. Os planos são listas de direitos de uso, e o código pergunta pelo direito: "tem odontograma?" (só no Clínica) e "quantos profissionais cabem?". Mudar o que um plano libera não muda código.',
      ],
      diff: [
        { op: '+', text: 'Consultório R$ 89 e Clínica R$ 129 por profissional' },
        { op: '~', text: 'O código pergunta pelo direito' },
      ],
      hud: { receita: 672000, 'lugares-plano-no-codigo': 0 },
      scene: {
        add: [
          { id: 'cobranca', kind: 'servico', label: 'Cobrança', col: 3, row: 0, meta: 'por profissional' },
          { id: 'provedor', kind: 'externo', label: 'Provedor de pagamento', col: 4, row: 0 },
        ],
        update: [{ id: 'clinicas', meta: 'R$ 89 ou R$ 129 por profissional' }],
        addLinks: [
          { id: 'app-cobranca', from: 'app', to: 'cobranca' },
          { id: 'cobranca-provedor', from: 'cobranca', to: 'provedor' },
        ],
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'abrir odontograma' },
          { link: 'app-cobranca', kind: 'req', note: 'tem odontograma?' },
          { link: 'app-cobranca', kind: 'res', reverse: true, note: 'sim (Clínica)' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/19-catalogo-precos-e-entitlements'],
      objetivo: 0,
    },
    {
      id: 'dentista',
      kind: 'solucao',
      short: 'Dia 15',
      title: 'A dentista que entra no dia 15',
      body: [
        'A Clínica Sorriso, no plano Clínica com 4 profissionais, paga todo dia 10. Em **15/04** entra uma dentista nova: um assento a mais, cobrado pelos dias até a âncora de cobrança, 12.900 × 25 ÷ 30 = **R$ 107,50**, exato. Em 10/05, a cobrança vem com 5 assentos: R$ 645.',
        'Toda clínica nova começa com o período de teste de 14 dias. Com ele, os cadastros dobraram em relação ao módulo 20: ≈120 por mês, e ≈35% assinam, 42. No 15º dia sem plano, a agenda fica em só leitura: as consultas marcadas seguem visíveis, e nada é apagado.',
      ],
      diff: [
        { op: '+', text: 'Assento novo: dias até a âncora' },
        { op: '~', text: 'Teste de 14 dias; depois, só leitura' },
      ],
      hud: {},
      scene: {
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'Sorriso: +1 dentista' },
          { link: 'app-cobranca', kind: 'req', note: '25 de 30 dias' },
          { link: 'cobranca-provedor', kind: 'req', note: 'R$ 107,50' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/20-ciclo-de-vida-de-assinaturas'],
      objetivo: 0,
    },
    {
      id: 'rede',
      kind: 'solucao',
      short: 'Contrato',
      title: 'A rede não paga com cartão',
      body: [
        'A rede assinou contrato anual em 1º de fevereiro e paga por **cobrança por contrato**: uma fatura emitida no dia 1º de cada mês, com o número do pedido de compra dela, prazo de 30 dias e pagamento por transferência. A âncora é o dia 1º, a data do contrato.',
        'Sem cartão, não há recusa: há fatura vencida. A régua de cobrança troca as tentativas por avisos ao financeiro da rede, e a conciliação confere cada transferência com a fatura pelo número. A fatura deixa de ser feita à mão.',
      ],
      conceitos: [
        {
          id: 'cobranca-por-contrato',
          termo: 'Cobrança por contrato, com fatura e prazo',
          texto: 'Cliente grande não paga com cartão: recebe uma fatura emitida com o número do pedido de compra dele, prazo de pagamento (aqui, 30 dias) e âncora na data do contrato.',
          formas: ['cobrança por contrato', 'cobranças por contrato'],
        },
      ],
      diff: [{ op: '+', text: 'Rede: fatura no dia 1, pedido de compra, 30 dias' }],
      hud: {},
      scene: {
        add: [{ id: 'fatura', kind: 'arquivo', label: 'Fatura da rede', col: 1, row: 2, meta: 'dia 1, prazo 30 dias' }],
        addLinks: [{ id: 'rede-fatura', from: 'rede', to: 'fatura', dashed: true }],
        update: [{ id: 'rede', meta: 'contrato: R$ 42.000/mês' }],
        trace: [
          { link: 'app-cobranca', kind: 'req', note: 'dia 1: fatura da rede' },
          { link: 'rede-app', kind: 'res', reverse: true, note: 'pedido de compra 7731' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/21-faturamento-e-documentos-de-cobranca'],
      objetivo: 0,
    },
    {
      id: 'lembretes',
      kind: 'decisao',
      short: 'Lembretes',
      title: 'Os lembretes além da franquia',
      prompt: 'Como contar os lembretes que cada clínica paga?',
      body: [
        'Cada profissional tem 200 lembretes por mês incluídos, e cada um além custa R$ 0,05. A clínica típica manda 1.056 e paga 256 além dos 800: R$ 12,80. As 1.500 mandam 1.584.000 por mês. A psicóloga de Recife atende uma paciente em Lisboa. O painel mostra quanto é cobrado errado por mês.',
      ],
      options: [
        {
          id: 'contador',
          label: 'Somar 1 num contador da clínica a cada envio',
          consequence: 'A fila entrega pelo menos uma vez: ≈2% passam duas vezes, 31.680 × R$ 0,05 = R$ 1.584 por mês a mais, sem saber de quem.',
          hud: { 'erro-cobranca-mes': 1584 },
        },
        {
          id: 'provedor',
          label: 'Dividir a fatura do provedor de mensagens entre todos os profissionais ativos',
          consequence: 'A fatura do provedor não diz de que clínica era cada lembrete: ≈10% vão para a clínica errada, 158.400 × R$ 0,05 = R$ 7.920 por mês cobrados de quem não mandou.',
          hud: { 'erro-cobranca-mes': 7920 },
        },
        {
          id: 'log',
          label: 'Contar no fim do mês as linhas do log da aplicação',
          consequence: 'O log é amostrado no pico e apagado em 14 dias: ≈3% a menos, 47.520 × R$ 0,05 = R$ 2.376 por mês sem cobrar, e nada para mostrar a quem contesta.',
          hud: { 'erro-cobranca-mes': 2376 },
        },
        {
          id: 'evento',
          label: 'Um registro por lembrete aceito, com id fixo, no mês do fuso da clínica',
          consequence: 'O envio dá a cada lembrete um id (clínica, consulta, paciente, tipo), e o medidor descarta o repetido. O lembrete das 22h de 31/03 em Recife conta em março, mesmo sendo 1º de abril na Lisboa da paciente. Erro: R$ 0.',
          hud: { 'erro-cobranca-mes': 0 },
        },
      ],
      recommended: 'evento',
      explanation: [
        'Evento de uso com id do uso dado na origem: a segunda entrega da fila tem o mesmo id e é descartada. A hora do consumo é a do envio, no fuso da clínica que contratou, e o fechamento do período de uso espera 3 dias pelo que chega tarde.',
        'A medida cobrável é "lembrete aceito pelo provedor", a mesma na fatura e na tela da clínica.',
      ],
      diff: [
        { op: '+', text: 'Medidor: um evento por id de lembrete' },
        { op: '~', text: 'Mês pelo fuso da clínica' },
      ],
      hud: { 'erro-cobranca-mes': 0 },
      scene: {
        add: [{ id: 'medidor', kind: 'banco', label: 'Medidor de lembretes', col: 2, row: 2, meta: 'um por id' }],
        addLinks: [{ id: 'app-medidor', from: 'app', to: 'medidor' }],
        trace: [
          { link: 'app-medidor', kind: 'req', note: 'Recife 31/03 22h' },
          { link: 'app-medidor', kind: 'res', reverse: true, note: 'conta em março' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/23-cobranca-por-uso-e-medicao'],
      objetivo: 1,
    },
    {
      id: 'previa',
      kind: 'solucao',
      short: 'Prévia',
      title: 'Quanto vai dar a próxima fatura',
      body: [
        'No dia 25, a dona da Clínica Sorriso quer saber quanto vai pagar no dia 10. A tela mostra a **prévia da próxima fatura**: 5 assentos × R$ 129 = R$ 645, mais os lembretes até agora (1.020, com 1.000 incluídos: 20 × R$ 0,05 = R$ 1,00), e o aviso de que o mês ainda não fechou.',
        'A prévia sai da mesma regra que vai emitir a fatura, não de uma conta à parte na tela. Com duas regras, a prévia erraria justo no mês em que alguém confere.',
      ],
      conceitos: [
        {
          id: 'previa-da-proxima-fatura',
          termo: 'Prévia da próxima fatura',
          texto: 'O valor que a próxima fatura terá se nada mudar, com os assentos e o uso até agora, calculado pela mesma regra que vai emiti-la.',
          formas: ['prévias da próxima fatura'],
        },
      ],
      diff: [{ op: '+', text: 'Prévia: assentos + uso até agora, mesma regra' }],
      hud: {},
      scene: {
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'quanto vou pagar?' },
          { link: 'app-cobranca', kind: 'req', note: 'mesma regra' },
          { link: 'clinicas-app', kind: 'res', reverse: true, note: 'R$ 646, até agora' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/21-faturamento-e-documentos-de-cobranca'],
      objetivo: 1,
    },
    {
      id: 'direitos',
      kind: 'decisao',
      short: 'Queda',
      title: 'A cobrança caiu às 9h de segunda',
      prompt: 'O sistema de cobrança ficou fora 40 min às 9h de uma segunda. Como a agenda deve saber o que cada clínica pode usar?',
      body: [
        'Cada consulta marcada confere os direitos da clínica: "cabe mais um profissional?", "tem odontograma?". São ≈10 escritas por segundo no pico. O painel mostra os minutos sem marcar consulta quando a cobrança cai.',
      ],
      conceitos: [
        {
          id: 'copia-local-dos-direitos',
          termo: 'Cópia local dos direitos',
          texto: 'A agenda guarda os direitos de cada clínica perto dela (a cópia local de dado alheio, do módulo 10), trocada a cada mudança de assinatura, com versão por clínica e uma conferência completa toda noite. Se a cobrança cair, segue com a última cópia: falhar aberto no acesso, porque o dinheiro se acerta depois.',
          formas: ['cópias locais dos direitos'],
        },
      ],
      options: [
        {
          id: 'perguntar',
          label: 'Perguntar ao sistema de cobrança a cada consulta marcada',
          consequence: 'A agenda depende de a cobrança estar no ar: 40 min sem marcar consulta às 9h de segunda, o pior horário.',
          hud: { 'agenda-parada': 40 },
          scene: { update: [{ id: 'app', state: 'falha', meta: 'esperando a cobrança' }] },
        },
        {
          id: 'tabelas',
          label: 'Ler direto as tabelas do banco da cobrança',
          consequence: 'O banco da cobrança é o que caiu: os mesmos 40 min parados. E cada coluna que a cobrança renomear quebra a agenda.',
          hud: { 'agenda-parada': 40 },
        },
        {
          id: 'cinco',
          label: 'Guardar cada resposta por 5 min e, sem resposta nova, recusar',
          consequence: 'Os primeiros 5 min passam; depois, as respostas vencem e a agenda recusa: 35 min sem marcar consulta.',
          hud: { 'agenda-parada': 35 },
        },
        {
          id: 'copia',
          label: 'Uma cópia dos direitos de cada clínica, trocada a cada aviso',
          consequence: 'A cobrança avisa cada mudança de plano ou de assento, com versão, e a agenda troca a cópia daquela clínica; toda noite, uma conferência completa acerta o aviso perdido. Na queda, a agenda segue com a última: 0 min parados.',
          hud: { 'agenda-parada': 0 },
        },
      ],
      recommended: 'copia',
      explanation: [
        'A **cópia local dos direitos** fica na agenda, atualizada pelo aviso da cobrança. Na queda, a agenda falha aberto: quem estava em dia segue marcando, e a cobrança acerta o dinheiro quando voltar.',
        'O custo é um atraso: segundos num dia normal; se avisos ficaram retidos na queda, até eles chegarem ou a conferência da noite. Nesse intervalo, a clínica que desceu de plano ainda abre o odontograma. Para dinheiro, quem decide é a cobrança; para marcar consulta, a cópia basta.',
      ],
      diff: [
        { op: '+', text: 'Direitos de cada clínica guardados na agenda' },
        { op: '~', text: 'Cobrança fora: agenda segue com a última cópia' },
      ],
      hud: { 'agenda-parada': 0 },
      scene: {
        update: [
          { id: 'app', meta: 'direitos: cópia local' },
          { id: 'cobranca', state: 'falha', meta: 'fora 40 min' },
        ],
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'marcar 9h10' },
          { link: 'app-cobranca', kind: 'falha', note: 'fora do ar' },
          { link: 'clinicas-app', kind: 'res', reverse: true, note: 'marcada (cópia)' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/19-catalogo-precos-e-entitlements'],
      objetivo: 1,
    },
    {
      id: 'recusas',
      kind: 'decisao',
      short: 'Recusas',
      title: '75 cartões recusados',
      prompt: 'Dia 10: 75 dos 1.500 cartões voltam recusados. Se não pagarem, o que fica bloqueado para essas clínicas?',
      body: [
        'A régua de cobrança já tenta de novo 3, 5 e 7 dias depois da recusa. Uma clínica tem ≈48 consultas por dia (4 profissionais × 12), com pacientes que já marcaram. A fatura média é R$ 420 + R$ 12,80 = R$ 432,80.',
      ],
      options: [
        {
          id: 'suspender',
          label: 'Suspender a agenda inteira já na primeira recusa',
          consequence: '75 × 48 = 3.600 consultas bloqueadas no dia seguinte, com pacientes na porta. ≈60 pagam rápido; 15 × R$ 432,80 = R$ 6.492 em aberto.',
          hud: { 'consultas-bloqueadas': 3600, divida: 6492, cancelamentos: 12 },
          scene: { update: [{ id: 'clinicas', state: 'falha', meta: '75 sem agenda' }] },
        },
        {
          id: 'depois',
          label: 'Depois de 14 dias, bloquear a agenda inteira até a clínica pagar',
          consequence: '≈58 pagam; as outras 17 têm 17 × 48 = 816 consultas por dia bloqueadas, e quem tinha consulta marcada não é atendido. Em aberto: 17 × R$ 432,80 ≈ R$ 7.358.',
          hud: { 'consultas-bloqueadas': 816, divida: 7358, cancelamentos: 8 },
        },
        {
          id: 'nada',
          label: 'Não bloquear nada e só mandar avisos por e-mail',
          consequence: 'Sem nada mudar, ≈25 pagam: 50 × R$ 432,80 = R$ 21.640 por mês em aberto, e o número cresce a cada dia 10.',
          hud: { 'consultas-bloqueadas': 0, divida: 21640, cancelamentos: 2 },
        },
        {
          id: 'cadastro',
          label: 'Depois de 14 dias, travar só profissionais novos e relatórios',
          consequence: 'As consultas marcadas seguem; a clínica não cadastra profissional nem tira relatório até pagar. ≈56 pagam; 19 × R$ 432,80 ≈ R$ 8.223 em aberto, e 0 consultas bloqueadas.',
          hud: { 'consultas-bloqueadas': 0, divida: 8223, cancelamentos: 4 },
        },
      ],
      recommended: 'cadastro',
      explanation: [
        'Régua e carência, com regra de acesso própria: o paciente não tem culpa, e as consultas marcadas não param. Custa ≈R$ 865 por mês a mais em aberto que bloquear tudo no dia 14 (8.223 − 7.358), contra 816 consultas por dia sem atendimento. Suspender na hora deixa menos em aberto, mas ≈12 clínicas cancelam: 12 × R$ 432,80 ≈ R$ 5.194 por mês que não voltam.',
        'Meses depois, uma clínica contesta no banco março a maio, dizendo que cancelou. A prova: a trilha sem pedido de cancelamento, o uso e as faturas.',
      ],
      diff: [
        { op: '~', text: 'Dia 14: trava cadastro e relatórios' },
        { op: '+', text: 'Consultas marcadas nunca entram na régua' },
      ],
      hud: { 'consultas-bloqueadas': 0, divida: 8223, cancelamentos: 4 },
      scene: {
        update: [
          { id: 'cobranca', state: 'ok', meta: 'régua: 3, 5, 7, 14' },
          { id: 'clinicas', meta: '75 recusas: só cadastro travado' },
        ],
        trace: [
          { link: 'cobranca-provedor', kind: 'req', note: 'dia 3: tenta de novo' },
          { link: 'cobranca-provedor', kind: 'res', reverse: true, note: 'aprovado' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/22-coleta-de-pagamentos-e-inadimplencia'],
      objetivo: 2,
    },
    {
      id: 'suporte',
      kind: 'decisao',
      short: 'Suporte',
      title: 'Ferramentas para 4 pessoas',
      prompt: 'Que ferramenta dar às 4 pessoas do suporte?',
      body: [
        'São 300 chamados por semana: estender o teste, mudar o número de profissionais, trocar a dona da conta. Hoje o suporte entra no banco com um usuário só, e o banco tem prontuários. O painel mostra se a mudança tem autor e regra, e se o prontuário fica à vista do suporte.',
      ],
      options: [
        {
          id: 'copia',
          label: 'Uma cópia do banco para consultar, e mudanças pela engenharia',
          consequence: 'A cópia leva os prontuários junto, abertos a quem atende, e quem muda, no fim, ainda mexe no banco.',
          hud: { 'autor-e-regra': 1, 'prontuario-a-vista': 2 },
        },
        {
          id: 'mascarado',
          label: 'Ações com as regras do produto e o prontuário mascarado, revelado com motivo',
          consequence: 'Cada mudança tem autor e regra, mas o prontuário continua a um clique: anotação de psicoterapia não é algo que o suporte precise ler.',
          hud: { 'autor-e-regra': 0, 'prontuario-a-vista': 1 },
        },
        {
          id: 'admin',
          label: 'Um usuário administrador na agenda, com a senha do time',
          consequence: 'O registro diz "admin" para as 4 pessoas, e o administrador abre qualquer prontuário de qualquer clínica.',
          hud: { 'autor-e-regra': 2, 'prontuario-a-vista': 2 },
          scene: { update: [{ id: 'suporte', state: 'falha', meta: 'usuário admin, senha do time' }] },
        },
        {
          id: 'acoes',
          label: 'Ações com as regras do produto, e o prontuário fora delas',
          consequence: 'O painel do suporte tem ações com chamado e autor; CPF e telefone aparecem mascarados, e o prontuário não aparece em ação nenhuma, nem com acesso extra.',
          hud: { 'autor-e-regra': 0, 'prontuario-a-vista': 0 },
        },
      ],
      recommended: 'acoes',
      explanation: [
        'Painel interno do suporte com ações nomeadas, motivo ligado a um chamado, mascarar por padrão, privilégio com prazo e aprovação por outra pessoa. A ficha da academia podia ser revelada com motivo, caso a caso; o prontuário não: tem sigilo profissional, só o profissional e o paciente leem, e quem opera o sistema não tem motivo para ler nenhum. Fica fora de todas as ações, e nenhum privilégio o abre.',
        'Se a lei pedir um prontuário, quem o entrega é a clínica, dona dele, pela própria conta.',
      ],
      diff: [
        { op: '+', text: 'Painel do suporte: ações com chamado e autor' },
        { op: '-', text: 'Usuário único no banco; prontuário fora do painel' },
      ],
      hud: { 'autor-e-regra': 0, 'prontuario-a-vista': 0 },
      scene: {
        add: [{ id: 'painel', kind: 'servico', label: 'Painel do suporte', col: 3, row: 2, meta: 'sem prontuário' }],
        removeLinks: ['suporte-banco'],
        addLinks: [
          { id: 'suporte-painel', from: 'suporte', to: 'painel' },
          { id: 'painel-app', from: 'painel', to: 'app' },
        ],
        trace: [
          { link: 'suporte-painel', kind: 'req', note: 'chamado 902: +1 assento' },
          { link: 'painel-app', kind: 'req', note: 'regras do produto' },
          { link: 'app-banco', kind: 'req', note: 'grava, com autor' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/25-arquitetura-de-backoffice'],
      objetivo: 3,
    },
    {
      id: 'recepcionista',
      kind: 'decisao',
      short: 'Ver como',
      title: '"A agenda some para a recepcionista"',
      prompt: 'Na Clínica Sorriso, a agenda aparece vazia só para a recepcionista. Como o suporte vê o que ela vê?',
      body: ['A recepcionista não vê prontuários; a dona, dentista, vê. O painel mostra se a mudança tem autor e regra, e se o prontuário fica à vista do suporte.'],
      options: [
        {
          id: 'senha',
          label: 'Pedir a senha da recepcionista e entrar como ela',
          consequence: 'A senha passa pelo telefone, e o que o suporte fizer sai em nome dela.',
          hud: { 'autor-e-regra': 2 },
        },
        {
          id: 'soma',
          label: 'Uma sessão como ela, com o poder do suporte somado ao dela',
          consequence: 'A sessão pode mais que os dois: muda assentos e agenda sem passo explícito, e a mudança fica sem regra.',
          hud: { 'autor-e-regra': 1 },
        },
        {
          id: 'cookie',
          label: 'Pedir que ela mande o cookie da sessão dela',
          consequence: 'O cookie é uma credencial como a senha: vale como ela por horas, e o que o suporte mudar sai em nome dela.',
          hud: { 'autor-e-regra': 2 },
        },
        {
          id: 'sessao',
          label: 'Uma sessão do suporte vendo como ela, só para olhar',
          consequence: 'A sessão é do suporte, com ator e sujeito, por 30 min. Ela não vê prontuário, e o suporte também não. A causa: o filtro salvo dela mostrava só a Dra. Lia, desativada no mês passado para pagar um assento a menos.',
          hud: { 'autor-e-regra': 0, 'prontuario-a-vista': 0 },
        },
      ],
      recommended: 'sessao',
      explanation: [
        'Entrar como o cliente, com somente leitura por padrão, sessão de suporte curta e o menor dos dois poderes: o que a recepcionista não vê, o suporte vendo como ela também não vê.',
        'Tirar o filtro é um passo explícito, com motivo e chamado. E o achado vira produto: desativar um profissional avisa quem tem filtro salvo nele.',
      ],
      diff: [
        { op: '+', text: 'Sessão do suporte como a recepcionista, só ver' },
        { op: '~', text: 'Desativar profissional avisa os filtros salvos' },
      ],
      hud: {},
      scene: {
        add: [{ id: 'recep', kind: 'ator', label: 'Recepcionista', col: 1, row: 0, meta: 'agenda vazia' }],
        addLinks: [{ id: 'recep-app', from: 'recep', to: 'app' }],
        trace: [
          { link: 'painel-app', kind: 'req', note: 'como a recepcionista' },
          { link: 'app-banco', kind: 'req', note: 'filtro: Dra. Lia' },
          { link: 'painel-app', kind: 'res', reverse: true, note: 'vazia: Lia desativada' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/26-impersonacao-auditada'],
      objetivo: 3,
    },
    {
      id: 'reajuste',
      kind: 'decisao',
      short: 'Reajuste',
      title: 'O reajuste que rodou duas vezes',
      prompt: 'O reajuste rodou duas vezes em 210 clínicas, e 80 delas já pagaram. Como corrigir?',
      body: [
        '**Um ano depois**, o reajuste anual de 5%, previsto no contrato e avisado com 30 dias, cria um preço novo com vigência por clínica. A tarefa caiu no meio e, repetida, aplicou de novo nas primeiras **210**, todas no Consultório: 8.900 → 9.345 → 9.812 centavos (9.812,25 arredondado). 80 já pagaram; as outras 130 ainda não tinham fatura emitida. R$ 4,67 a mais por profissional: 210 × 4 × R$ 4,67 = R$ 3.922,80 por mês.',
      ],
      options: [
        {
          id: 'dividir',
          label: 'Dividir por 1,05 o preço de toda clínica reajustada este ano',
          consequence: 'O filtro casa com as 1.500, não com as 210: as outras 1.290 perdem o reajuste certo. 690 × 4 × R$ 4,45 + 600 × 4 × R$ 6,45 = R$ 27.762 por mês a menos.',
          hud: { 'erro-cobranca-mes': 27762 },
        },
        {
          id: 'editar',
          label: 'Corrigir o preço e editar as 80 faturas que já foram emitidas',
          consequence: 'As faturas editadas dizem R$ 93,45, mas o provedor cobrou R$ 98,12, e ninguém devolve a diferença: 80 × 4 × R$ 4,67 = R$ 1.494,40 pagos a mais neste mês, e a conciliação não bate.',
          hud: { 'erro-cobranca-mes': 1494 },
        },
        {
          id: 'script',
          label: 'Um script que conta antes, com teto, e crédito a quem pagou',
          consequence: 'Sem gravar, o script conta 210 preços repetidos; o teto é 220. Ele encerra o preço repetido, e as 80 faturas pagas ganham nota de crédito de 4 × R$ 4,67 = R$ 18,68 cada. Erro: R$ 0.',
          hud: { 'erro-cobranca-mes': 0 },
        },
      ],
      recommended: 'script',
      explanation: [
        'A escada chega ao script: simulação e teto de alcance (210 esperados, teto de 220), script revisado e versionado, poucos registros primeiro. O que já foi cobrado vira nota de crédito ligada a cada fatura emitida.',
        'E a causa vai embora: o reajuste ganha chave única clínica mais ano, e uma segunda rodada não cria preço novo.',
      ],
      diff: [
        { op: '+', text: 'Script: 210 esperados, teto 220' },
        { op: '+', text: '80 notas de crédito de R$ 18,68' },
        { op: '~', text: 'Reajuste com chave clínica + ano' },
      ],
      hud: { 'erro-cobranca-mes': 0 },
      scene: {
        remove: ['recep'],
        add: [{ id: 'script', kind: 'servico', label: 'Script de correção', col: 2, row: 0, meta: 'teto 220' }],
        addLinks: [{ id: 'script-cobranca', from: 'script', to: 'cobranca', label: 'preços' }],
        trace: [
          { link: 'script-cobranca', kind: 'req', note: 'sem gravar: quantos?' },
          { link: 'script-cobranca', kind: 'res', reverse: true, note: '210' },
          { link: 'cobranca-provedor', kind: 'req', note: '80 notas de crédito' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/27-correcao-manual-de-dados'],
      objetivo: 3,
    },
    {
      id: 'saida',
      kind: 'decisao',
      short: 'Saída',
      title: '30 clínicas saem por mês',
      prompt: '30 clínicas saem por mês. O que acontece com os prontuários delas?',
      body: [
        'A clínica é a controladora dos dados dos pacientes. Uma clínica tem ≈800 pacientes. O painel mostra os prontuários que as clínicas perdem e as encerradas com dados guardados sem motivo.',
      ],
      options: [
        {
          id: 'apagar',
          label: 'Apagar tudo da clínica no dia do cancelamento',
          consequence: '30 × 800 = 24.000 prontuários por mês perdidos para as clínicas, que são obrigadas a guardá-los por um prazo mínimo.',
          hud: { 'prontuarios-perdidos': 24000, 'dados-sem-motivo': 0 },
        },
        {
          id: 'guardar',
          label: 'Guardar os prontuários por 20 anos, caso a clínica peça',
          consequence: 'A agenda vira arquivo de 30 × 12 = 360 clínicas por ano que já não são clientes, com dado sensível de pacientes e sem contrato de quem manda neles.',
          hud: { 'prontuarios-perdidos': 0, 'dados-sem-motivo': 360 },
        },
        {
          id: 'pdf',
          label: 'Mandar um PDF por paciente e apagar a clínica em seguida',
          consequence: 'O PDF não leva o raio-x anexado nem os campos da anamnese: ≈20% dos prontuários, 4.800 por mês, chegam incompletos, e a clínica não tem como conferir.',
          hud: { 'prontuarios-perdidos': 4800, 'dados-sem-motivo': 0 },
        },
        {
          id: 'entregar',
          label: 'Entregar tudo com lista, e eliminar 30 dias depois',
          consequence: 'A clínica recebe tudo, com a lista de arquivos e contagens para conferir; fica 30 dias em só leitura; depois, a eliminação passa por cada lugar onde ela está. Ficam as faturas da agenda, por pelo menos 5 anos, contados do ano seguinte.',
          hud: { 'prontuarios-perdidos': 0, 'dados-sem-motivo': 0 },
        },
      ],
      recommended: 'entregar',
      explanation: [
        'Controlador e operador: o prontuário é da clínica, e guardá-lo é obrigação dela, não da agenda. A lei e as normas de cada profissão mandam guardar o prontuário por um prazo mínimo (20 anos para médicos, contado do último registro; varia por profissão). A agenda entrega a exportação completa, com manifesto (arquivos, contagens e um resumo de cada um), por link assinado; depois, o encerramento em etapas.',
        'A eliminação segue o inventário de onde o dado está, retém só o que a lei exige e entra na lista de eliminações. Os prazos vêm da lei e das normas, não do sistema.',
      ],
      diff: [
        { op: '+', text: 'Exportação com manifesto; 30 dias só leitura' },
        { op: '+', text: 'Eliminação pelo inventário, lista reaplicada' },
      ],
      hud: { 'prontuarios-perdidos': 0, 'dados-sem-motivo': 0 },
      scene: {
        remove: ['medidor'],
        add: [{ id: 'exportacao', kind: 'arquivo', label: 'Exportação', col: 2, row: 2, meta: 'manifesto, link de 7 dias' }],
        addLinks: [{ id: 'app-exportacao', from: 'app', to: 'exportacao' }],
        trace: [
          { link: 'clinicas-app', kind: 'req', note: 'cancelar' },
          { link: 'app-exportacao', kind: 'req', note: '800 prontuários + lista' },
          { link: 'app-banco', kind: 'req', note: 'eliminar em 30 dias' },
        ],
      },
      aprofundar: ['ciclo-de-vida-dos-dados/16-encerramento-de-conta-e-devolucao-de-dados'],
      objetivo: 3,
    },
    {
      id: 'estacionamento',
      kind: 'tradeoff',
      short: 'Depois',
      title: 'O que ganhamos e o que ficou para depois',
      body: [
        'Ganhamos: cobrança por profissional e por contrato, o código perguntando pelo direito, lembretes contados ao centavo, a prévia da fatura, a agenda de pé quando a cobrança cai, recusas que não param consultas, um suporte sem prontuário, correções com teto e clínicas que saem com o que é delas.',
        'No estacionamento, cada um com gatilho: **nota fiscal de serviço emitida pelo sistema**, quando o volume justificar; **preço em euros**, quando a primeira clínica de Portugal assinar.',
      ],
      callout: { tone: 'cuidado', text: 'Nota fiscal e moeda estrangeira trazem impostos e regras de cada lugar. Sem o gatilho, é custo sem cliente.' },
      diff: [{ op: '+', text: 'Estacionamento: nota fiscal, preço em euros' }],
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
            parts: ['nota fiscal pelo sistema', 'preço em euros'],
          },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha'],
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, o mesmo raciocínio',
      prompt: 'Um sistema para escolas de música cobra por aluno ativo e pelas mensagens enviadas aos pais. Um aluno entra no dia 20, e a escola quer saber quanto vai pagar no mês. O que o sistema faz?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'cheio',
          label: 'Cobra o mês inteiro do aluno novo e conta as mensagens pelo log do app',
          consequence: 'Cobra dias que o aluno não teve, e o log amostrado erra a conta das mensagens.',
          hud: {},
        },
        {
          id: 'certo',
          label: 'Dias do aluno até a âncora, mensagem por id, e a prévia na tela',
          consequence: 'Isso: preço por assento com cálculo proporcional, evento de uso com id na origem e prévia da próxima fatura pela mesma regra.',
          hud: {},
        },
        {
          id: 'fim',
          label: 'Espera o fim do mês para calcular tudo de uma vez',
          consequence: 'A escola fica sem saber quanto vai pagar até a fatura chegar, e a primeira conta vem como susto.',
          hud: {},
        },
      ],
      recommended: 'certo',
      explanation: ['Preço por assento proporcional até a âncora, evento de uso com id dado na origem e prévia da próxima fatura calculada pela regra que vai emitir.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Uma agenda que se vende',
      body: [
        'O caminho: **preço por assento** com o código perguntando pelo direito, a dentista do dia 15 cobrada até a âncora, a **cobrança por contrato** da rede, o medidor com id e fuso, a **prévia da próxima fatura**, a **cópia local dos direitos**, a régua que não para consultas, o painel sem prontuário, a sessão de quem vê como a recepcionista, o script com teto e a saída com exportação.',
        'Foram 8 decisões, cada uma ligada a um número do painel, e duas ideias ficaram no estacionamento com o gatilho que as traz de volta.',
      ],
      callout: { tone: 'ideia', text: 'Vendendo como serviço, a pergunta de cada passo é a mesma: e se este cliente pagar, atrasar, mudar ou sair hoje?' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
