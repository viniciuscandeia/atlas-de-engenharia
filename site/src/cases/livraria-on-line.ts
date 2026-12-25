import type { Case, MetricDef } from './types';
import { metricasBuscar } from './licoes-buscar';

// Caso que fecha o módulo 14. Roteiro em docs/planejamento/modulos/14-buscar-e-ranquear.md.
// A Ponto Final, livraria on-line: 1,5 milhão de títulos de 300 editoras e lojas parceiras (1 KB de texto cada: 1,5 GB).
// Buscas: 900 mil por dia ÷ 86.400 ≈ 10 por segundo; 20% entre 20h e 22h: 180.000 ÷ 7.200 = 25 por segundo; Black Friday,
//   10 vezes: 250 por segundo. Sugestões com espera entre teclas: 4 × 250 = 1.000 pedidos por segundo.
// Parceiros: 300 mil mudanças de preço e estoque por dia, em lotes de até 50 mil em 5 min: 50.000 ÷ 300 ≈ 170 por segundo.
// Vendas: 15 mil livros por dia, 150 mil na Black Friday. Mais vendidos: 40 categorias × 20 livros = 800.
// Lançamento do ano: 4 milhões de visualizações na primeira hora ÷ 3.600 ≈ 1.100 por segundo.
// Latências, custos, horas, notas e cancelamentos são estimativas para comparar opções.

const B = metricasBuscar;

const M = {
  p99BF: { id: 'p99-busca-bf', curto: 'Busca BF', label: 'Latência p99 da busca na Black Friday', unit: 'ms', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'cronometro' },
  cancelados: { id: 'cancelados-dia', curto: 'Cancelados', label: 'Pedidos cancelados por falta de estoque, por dia', unit: '', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'bandeira' },
  foraCatalogo: { id: 'fora-catalogo', curto: 'Catálogo', label: 'Sugere livro fora de catálogo?', unit: '', origem: 'ilustrativo', better: 'down', format: 'estado', icon: 'livro' },
  falhas: { id: 'compras-falham', curto: 'Compras', label: 'Compras que falham por espera, à 0h da Black Friday', unit: '%', origem: 'ilustrativo', better: 'down', format: 'int', icon: 'escudo' },
} satisfies Record<string, MetricDef>;

export const livrariaOnLine = {
  id: 'busca-e-mais-vendidos-da-livraria-on-line',
  locale: 'pt-br',
  title: 'Busca e mais vendidos da livraria on-line',
  summary: 'Achar o livro pelo título e mostrar o que mais sai.',
  minutes: 35,
  formato: 'caso',
  modulo: '14-buscar-e-ranquear',
  objetivos: [
    'Achar o livro pelo título e pelo autor, mesmo com uma letra errada',
    'Pôr o livro procurado entre os primeiros',
    'Mostrar preço e estoque certos',
    'Buscar em menos de 200 ms e sugerir em menos de 100 ms na Black Friday',
    'Mostrar os mais vendidos da semana sem travar a compra',
  ],
  premises: [
    { id: 'P1', text: 'A Ponto Final é uma livraria on-line: vende 1,5 milhão de títulos novos de 300 editoras e lojas parceiras. Não é o Sebo Folha Seca do módulo 3, que vende livros usados.' },
    { id: 'P2', text: 'São 300 mil visitas e 900 mil buscas por dia, 20% delas entre 20h e 22h. Na Black Friday, o movimento é 10 vezes maior. A equipe de tecnologia tem 4 pessoas.' },
    { id: 'P3', text: 'Os parceiros mandam 300 mil mudanças de preço e estoque por dia, em lotes de até 50 mil, que um importador grava no banco. Hoje, a busca pede ao banco os livros cujo texto contém o que se digitou.' },
  ],
  metrics: [M.p99BF, B.vazias, B.nota, M.cancelados, B.p99Sugestao, M.foraCatalogo, M.falhas, B.p99Inicial, B.custo, B.horas],
  steps: [
    {
      id: 'pedido',
      kind: 'problema',
      short: 'Pedido',
      title: '"dom casmuro" não acha nada',
      body: [
        'A Ponto Final pede: "O leitor digita \'dom casmuro\' e não acha nada; digita \'machado\' e vê livros de jardinagem antes dos romances. Queremos também os mais vendidos da semana na página inicial, por categoria. E a Black Friday não pode derrubar a busca nem a compra."',
        'As contas: 900 mil buscas por dia ÷ 86.400 s ≈ 10 por segundo; das 20h às 22h, 180.000 ÷ 7.200 s = **25 por segundo**; na Black Friday, **250 por segundo**. O texto dos livros soma 1,5 milhão × 1 KB = 1,5 GB.',
        'A busca por "contém" leva **2.400 ms** no p99 num dia comum. Na Black Friday passada, passou de 9 s e levou o banco junto, e 12% das buscas voltam vazias.',
      ],
      diff: [
        { op: '+', text: '250 buscas por segundo na Black Friday' },
        { op: '+', text: 'Busca por "contém": 2,4 s num dia comum' },
      ],
      hud: { 'p99-busca-bf': 9000, 'buscas-vazias': 12, 'nota-teste': null, 'cancelados-dia': null, 'p99-sugestao': null, 'fora-catalogo': 0, 'compras-falham': null, 'p99-inicial': null, 'custo-a-mais': 0, 'horas-manutencao': 0 },
      hudTargets: { 'p99-busca-bf': 200, 'p99-sugestao': 100 },
      scene: {
        add: [
          { id: 'leitores', kind: 'pessoas', label: 'Leitores', col: 0, row: 1, meta: '25 buscas/s' },
          { id: 'app', kind: 'servico', label: 'App', col: 1, row: 1 },
          { id: 'banco', kind: 'banco', label: 'Banco', col: 3, row: 1, state: 'sobrecarga', meta: 'contém: 2,4 s' },
          { id: 'importador', kind: 'servico', label: 'Importador', col: 3, row: 0, meta: '300 parceiros' },
        ],
        addLinks: [
          { id: 'leitores-app', from: 'leitores', to: 'app' },
          { id: 'app-banco', from: 'app', to: 'banco' },
          { id: 'importador-banco', from: 'importador', to: 'banco' },
        ],
        trace: [
          { link: 'leitores-app', kind: 'req', note: 'dom casmuro' },
          { link: 'app-banco', kind: 'req', note: 'contém' },
          { link: 'app-banco', kind: 'res', reverse: true, note: '0 livros' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/06-fundamentos-de-busca-textual'],
      objetivo: 0,
    },
    {
      id: 'revisao',
      kind: 'decisao',
      exercicio: 'revisao',
      short: 'Revisão',
      title: 'Lembra da lição Teste de carga?',
      prompt: 'Antes da Black Friday, a equipe quer saber se a busca nova aguenta 250 buscas por segundo. Como testar?',
      body: ['Uma pergunta de um módulo anterior, antes de seguir. Responda de cabeça.'],
      options: [
        {
          id: 'mesma',
          label: 'A busca "dom casmurro", repetida 250 vezes por segundo',
          consequence: 'A mesma busca cai sempre nas mesmas listas, já na memória: o teste mede um caso que não existe.',
          hud: {},
        },
        {
          id: 'reais',
          label: 'Buscas reais do ano passado, a 250 por segundo',
          consequence: 'Isso: a mistura real de buscas comuns e raras, no ritmo do pico, com os filtros que as pessoas usam.',
          hud: {},
        },
        {
          id: 'esperar',
          label: 'Esperar o dia e olhar o painel',
          consequence: 'Descobre-se o limite com os leitores na porta, como no ano passado.',
          hud: {},
        },
      ],
      recommended: 'reais',
      explanation: ['Um teste de carga só vale com pedidos parecidos com os reais. É ele que vai dizer, antes do dia, se cada escolha deste caso aguenta 250 buscas por segundo.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'busca',
      kind: 'decisao',
      short: 'Busca',
      title: 'Onde buscar?',
      prompt: 'A busca por "contém" leva 2.400 ms num dia comum e passou de 9 s na Black Friday. Os leitores também pedem filtros que mostram quantos livros há em cada categoria, preço e formato, e que "dom casmuro" ache "Dom Casmurro". O que fazer?',
      body: ['O painel mostra a latência p99 da busca na Black Friday, as buscas que voltam vazias, o custo a mais por mês e as horas de manutenção por semana.'],
      conceitos: [
        {
          id: 'faceta',
          termo: 'Faceta',
          texto: 'Um filtro que mostra, ao lado de cada valor, quantos resultados ele tem ("Romance (1.240)", "Até R$ 30 (380)"). As contagens mudam a cada busca e são calculadas junto com ela.',
          formas: ['facetas'],
        },
      ],
      options: [
        {
          id: 'banco',
          label: 'Índice de texto do próprio banco',
          consequence: 'A busca simples fica rápida, mas cada busca ainda conta os livros de cada filtro no banco: na Black Friday, p99 de ≈1.800 ms. E o banco não aceita "casmuro" por "casmurro": "dom casmuro" segue vazio.',
          hud: { 'p99-busca-bf': 1800, 'buscas-vazias': 9 },
          scene: { update: [{ id: 'banco', meta: 'conta os filtros' }] },
        },
        {
          id: 'gerenciado',
          label: 'Mecanismo de busca gerenciado, ao lado do banco',
          consequence: 'A busca vai para um serviço de busca operado por uma empresa, com preparo em português: p99 de ≈80 ms na Black Friday, filtros com contagem e "dom casmuro" achando "Dom Casmurro". ≈R$ 2.500 por mês e ≈2 h por semana. O banco continua mandando, e o importador passa a gravar o lote no banco e na busca.',
          hud: { 'p99-busca-bf': 80, 'buscas-vazias': 4, 'custo-a-mais': 2500, 'horas-manutencao': 2 },
        },
        {
          id: 'proprio',
          label: 'Mecanismo de busca próprio, em máquinas da equipe',
          consequence: 'Mesma busca, ≈R$ 1.200 por mês em máquinas, mas alguém da equipe de 4 cuida de atualizar, dividir e recuperar o conjunto de máquinas: ≈15 h por semana, e mais na Black Friday.',
          hud: { 'p99-busca-bf': 80, 'buscas-vazias': 4, 'custo-a-mais': 1200, 'horas-manutencao': 15 },
          scene: {
            update: [{ id: 'banco', state: 'ok', meta: 'manda' }],
            add: [{ id: 'busca', kind: 'servico', label: 'Busca própria', col: 1, row: 0, state: 'sobrecarga', meta: '15 h/semana' }],
            addLinks: [{ id: 'app-busca', from: 'app', to: 'busca' }],
          },
        },
      ],
      recommended: 'gerenciado',
      explanation: [
        'Na lição Busca por palavra, o índice do banco bastava: 200 mil receitas, um idioma, sem filtros. Aqui, três requisitos mudam a resposta: **facetas**, que contam resultados a cada busca; tolerância a erro de digitação, para "casmuro"; e 250 buscas por segundo sobre 1,5 milhão de títulos. É o que pede um mecanismo de busca.',
        'Gerenciado, porque uma equipe de 4 não deve operar um conjunto de máquinas de busca. Título e autor ficam sem tirar palavras vazias ("O Ateneu", "A Moreninha"), e o resto do texto passa pelo preparo em português.',
      ],
      diff: [
        { op: '+', text: 'Mecanismo de busca gerenciado, com facetas' },
        { op: '+', text: 'Importador grava no banco e na busca' },
      ],
      hud: { 'p99-busca-bf': 80, 'buscas-vazias': 4, 'custo-a-mais': 2500, 'horas-manutencao': 2, 'nota-teste': 0.48 },
      scene: {
        update: [{ id: 'banco', state: 'ok', meta: 'manda' }],
        add: [{ id: 'busca', kind: 'servico', label: 'Busca gerenciada', col: 1, row: 0, meta: '1,5 GB' }],
        addLinks: [
          { id: 'app-busca', from: 'app', to: 'busca' },
          { id: 'importador-busca', from: 'importador', to: 'busca', label: 'grava' },
        ],
        trace: [
          { link: 'leitores-app', kind: 'req', note: 'dom casmuro' },
          { link: 'app-busca', kind: 'req' },
          { link: 'app-busca', kind: 'res', reverse: true, note: 'Dom Casmurro' },
        ],
      },
      pratica: { text: 'Mecanismos de busca gerenciados:', techs: ['Amazon OpenSearch Service', 'Elastic Cloud', 'Algolia'] },
      aprofundar: ['componentes-comuns-de-produto/06-fundamentos-de-busca-textual', 'componentes-comuns-de-produto/09-recursos-de-experiencia-de-busca'],
      objetivo: 0,
    },
    {
      id: 'machado',
      kind: 'decisao',
      short: 'Machado',
      title: '"machado" traz jardinagem',
      prompt: '"machado" traz primeiro dois livros de jardinagem que citam o machado 30 vezes na descrição; "Dom Casmurro" aparece em 7º. A equipe julgou 100 buscas, das mais feitas e das raras, e a nota é 0,48. Como ordenar?',
      body: ['O painel mostra a nota das buscas de teste e as horas de manutenção por semana.'],
      options: [
        {
          id: 'vendidos',
          label: 'Ordenar pelos mais vendidos',
          consequence: 'Quem busca "machado" recebe o livro de colorir mais vendido da semana, que cita um lenhador. Nota ≈0,45.',
          hud: { 'nota-teste': 0.45 },
        },
        {
          id: 'somar',
          label: 'Somar as vendas à nota do texto',
          consequence: 'Um campeão de vendas passa à frente de qualquer texto. Nota ≈0,40.',
          hud: { 'nota-teste': 0.4 },
        },
        {
          id: 'campos',
          label: 'Autor e título pesam mais; vendas desempatam',
          consequence: '"machado" no campo autor vale bem mais que na descrição, e as vendas entram com teto. Os romances de Machado de Assis sobem ao topo, e a nota vai a ≈0,79.',
          hud: { 'nota-teste': 0.79, 'horas-manutencao': 2 },
        },
        {
          id: 'fixar',
          label: 'Fixar à mão o topo das 200 buscas mais comuns',
          consequence: 'Funciona nas 200, e só nelas: a nota vai a ≈0,62. E alguém gasta ≈8 h por semana mantendo a lista, a cada lançamento.',
          hud: { 'nota-teste': 0.62, 'horas-manutencao': 10 },
        },
      ],
      recommended: 'campos',
      explanation: ['Peso por campo (autor e título acima da descrição) e vendas como sinal de negócio, com teto. As 100 buscas julgadas, das mais feitas e das raras, dizem se a mudança melhorou antes de ir ao ar.'],
      diff: [
        { op: '+', text: 'Autor e título acima da descrição' },
        { op: '+', text: 'Vendas com teto, para desempatar' },
      ],
      hud: { 'nota-teste': 0.79, 'horas-manutencao': 2, 'cancelados-dia': 120 },
      scene: {
        trace: [
          { link: 'leitores-app', kind: 'req', note: 'machado' },
          { link: 'app-busca', kind: 'req' },
          { link: 'app-busca', kind: 'res', reverse: true, note: '1º: Dom Casmurro' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/07-relevancia-e-avaliacao-de-busca'],
      objetivo: 1,
    },
    {
      id: 'estoque',
      kind: 'decisao',
      short: 'Estoque',
      title: 'Esgotado, mas em estoque na busca',
      prompt: 'O importador grava cada lote no banco e depois na busca. Quando a segunda gravação falha ou atrasa, a busca mostra "em estoque" um livro que acabou, e a página do livro, que lê da busca, também: ≈120 pedidos cancelados por dia. O que fazer?',
      body: ['O painel mostra os pedidos cancelados por falta de estoque, por dia, e as horas de manutenção por semana.'],
      options: [
        {
          id: 'repetir',
          label: 'O importador repete a gravação até dar certo',
          consequence: 'Os lotes de 50 mil passam a levar 25 min em vez de 5, e um lote que falha no meio ainda chega fora de ordem: ≈50 cancelados por dia.',
          hud: { 'cancelados-dia': 50 },
          scene: { update: [{ id: 'importador', state: 'sobrecarga', meta: 'lote em 25 min' }] },
        },
        {
          id: 'captura',
          label: 'Captura de mudanças do banco para a busca',
          consequence: 'O importador grava só no banco. Um leitor segue o diário do banco e leva cada mudança à busca, que só aplica a versão mais nova de cada livro. Atraso de ≈2 s, ≈1 min no meio de um lote grande: ≈20 cancelados por dia.',
          hud: { 'cancelados-dia': 20 },
        },
        {
          id: 'recopiar',
          label: 'Recopiar o catálogo na busca a cada hora',
          consequence: 'Ler 1,5 milhão de livros por hora pesa no banco, e uma mudança de estoque leva até 1 hora para aparecer: ≈400 cancelados por dia.',
          hud: { 'cancelados-dia': 400 },
        },
      ],
      recommended: 'captura',
      explanation: [
        'É a escrita dupla da lição Índice em dia, agora com lotes. A captura de mudanças lê o que o banco confirmou, em ordem, e a versão de cada livro torna repetição e atraso inofensivos. Os lotes de 50 mil em 5 min, ≈170 mudanças por segundo, entram no mesmo caminho.',
        'Sobram ≈20 cancelados por dia: o livro que acabou há 2 s ainda aparece em estoque, e alguém compra nesse intervalo.',
      ],
      diff: [
        { op: '-', text: 'Importador grava na busca' },
        { op: '+', text: 'Leitor de mudanças: banco → busca, com versão' },
      ],
      hud: { 'cancelados-dia': 20 },
      scene: {
        removeLinks: ['importador-busca'],
        add: [{ id: 'leitor', kind: 'servico', label: 'Leitor de mudanças', col: 2, row: 0, meta: '≈2 s' }],
        addLinks: [
          { id: 'banco-leitor', from: 'banco', to: 'leitor' },
          { id: 'leitor-busca', from: 'leitor', to: 'busca', label: 'versão' },
        ],
        trace: [
          { link: 'importador-banco', kind: 'req', note: 'lote de 50 mil' },
          { link: 'banco-leitor', kind: 'fila' },
          { link: 'leitor-busca', kind: 'fila', note: 'esgotado' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice', 'banco-de-dados/23-cdc-captura-de-mudancas'],
      objetivo: 2,
    },
    {
      id: 'conferir',
      kind: 'solucao',
      short: 'Conferir',
      title: 'A busca escolhe; o primário confirma',
      body: [
        'A busca serve para achar e ordenar os livros. A página do livro mostra preço e estoque de uma cópia de poucos segundos; o carrinho e a compra leem do primário (módulo 12). É a leitura que decide uma escrita, e o preço cobrado sai do primário e é mostrado antes de confirmar.',
        'O livro que acabou há 2 s ainda pode aparecer "em estoque" na página, mas o carrinho já diz "esgotado", e ninguém paga por ele. Sobram ≈3 cancelados por dia: o parceiro que vende o último exemplar na própria loja e só avisa no lote seguinte.',
      ],
      diff: [{ op: '+', text: 'Carrinho e compra: preço e estoque do primário' }],
      hud: { 'cancelados-dia': 3 },
      scene: {
        trace: [
          { link: 'leitores-app', kind: 'req', note: 'carrinho' },
          { link: 'app-banco', kind: 'req', note: 'preço e estoque' },
          { link: 'app-banco', kind: 'res', reverse: true, note: 'esgotado' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/06-fundamentos-de-busca-textual', 'componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice'],
      objetivo: 2,
    },
    {
      id: 'sugerir',
      kind: 'decisao',
      short: 'Sugerir',
      title: 'Sugestões entre 1,7 milhão de nomes',
      prompt: 'A caixa de busca vai sugerir títulos e autores: 1,7 milhão de nomes, sem sugerir livro que a editora retirou da venda, o que muda a qualquer hora. Com espera entre teclas, são 4 × 250 = 1.000 pedidos por segundo na Black Friday. De onde vêm as sugestões?',
      body: ['O painel mostra a latência p99 da sugestão e se ela sugere livro fora de catálogo.'],
      conceitos: [
        {
          id: 'prefixos-no-indice',
          termo: 'Prefixos guardados no índice',
          texto: 'O próprio índice da busca guarda os começos de cada título e autor ("dom", "dom c", "dom ca"). A sugestão é uma consulta curta a ele, que já respeita os filtros da busca.',
          formas: ['prefixos no índice'],
        },
      ],
      options: [
        {
          id: 'arvore',
          label: 'Árvore de prefixos na memória de cada instância',
          consequence: 'Rápida (≈15 ms), mas refeita de hora em hora: o livro que a editora retirou da venda segue sugerido até a próxima. E 1,7 milhão de nomes com as melhores de cada começo passam de 400 MB por instância.',
          hud: { 'p99-sugestao': 15, 'fora-catalogo': 2 },
          scene: { update: [{ id: 'app', state: 'sobrecarga', meta: 'árvore 400 MB' }] },
        },
        {
          id: 'indice',
          label: 'Sugestões pelos prefixos, no índice da busca',
          consequence: 'O índice guarda os começos de cada título e autor, e a sugestão é uma consulta curta que já tira o que está fora de catálogo: p99 de ≈40 ms a 1.000 pedidos por segundo.',
          hud: { 'p99-sugestao': 40, 'fora-catalogo': 0 },
        },
        {
          id: 'completa',
          label: 'Uma busca completa em cada pausa da digitação',
          consequence: 'Cada pausa vira uma busca com facetas: a 1.000 por segundo, o p99 da sugestão vai a ≈250 ms, e a lista treme.',
          hud: { 'p99-sugestao': 250, 'fora-catalogo': 0 },
          scene: { update: [{ id: 'busca', state: 'sobrecarga', meta: '1.250 pedidos/s' }] },
        },
      ],
      recommended: 'indice',
      explanation: [
        'Na lição Autocompletar, a lista era de buscas populares, cabia em 16 MB e não tinha filtro: memória. Aqui é grande e precisa de filtro, a outra linha: **prefixos guardados no índice**, que já sabe o que está fora de catálogo.',
        'A tolerância a erro de digitação vale também aqui: "dom cass" sugere "Dom Casmurro".',
      ],
      diff: [{ op: '+', text: 'Prefixos de título e autor no índice da busca' }],
      hud: { 'p99-sugestao': 40, 'fora-catalogo': 0, 'compras-falham': 8 },
      scene: {
        update: [{ id: 'busca', meta: '+ prefixos' }],
        trace: [
          { link: 'leitores-app', kind: 'req', note: 'dom ca' },
          { link: 'app-busca', kind: 'req', note: 'prefixo' },
          { link: 'app-busca', kind: 'res', reverse: true, note: 'Dom Casmurro' },
        ],
      },
      aprofundar: ['componentes-comuns-de-produto/09-recursos-de-experiencia-de-busca'],
      objetivo: 3,
    },
    {
      id: 'zero',
      kind: 'decisao',
      short: '0h',
      title: 'Black Friday, 0h',
      prompt: 'À 0h, o lançamento do ano recebe ≈1.100 visualizações por segundo, e cada uma soma 1 na linha do livro, a mesma que a compra bloqueia para baixar o estoque. ≈8% das compras falham por espera. O que fazer?',
      body: ['O lançamento recebe 4 milhões de visualizações na primeira hora: 4.000.000 ÷ 3.600 s ≈ 1.100 por segundo. Cada visualização segura a linha ≈0,8 ms, e a linha aguenta ≈1.250 por segundo: com 1.100, quase não sobra vez para as compras, que seguram a linha por mais tempo, e ≈8% delas passam do limite de espera.', 'O painel mostra as compras que falham por espera e o custo a mais por mês.'],
      options: [
        {
          id: 'dezesseis',
          label: 'Dividir a contagem do livro em 16 linhas à parte',
          consequence: 'A compra deixa de disputar com as visualizações. Mas o banco precisa crescer para 1.100 escritas por segundo: ≈R$ 600 a mais por mês, para um número que ninguém confere visualização por visualização.',
          hud: { 'compras-falham': 0, 'custo-a-mais': 3100 },
          scene: { update: [{ id: 'banco', state: 'sobrecarga', meta: '+1.100 escritas/s' }] },
        },
        {
          id: 'minuto',
          label: 'Somar por minuto, fora da linha do livro',
          consequence: 'O App manda cada visualização a uma fila; um trabalhador soma por minuto e grava o total de cada livro à parte, no cache. A linha do livro fica só para a compra: 0% de falhas por espera.',
          hud: { 'compras-falham': 0 },
        },
        {
          id: 'maior',
          label: 'Um banco maior, sem mudar o código',
          consequence: 'Cada soma fica um pouco mais curta, mas a espera é na linha, não na máquina: ≈6% das compras ainda falham, por ≈R$ 3.000 a mais por mês.',
          hud: { 'compras-falham': 6, 'custo-a-mais': 5500 },
        },
      ],
      recommended: 'minuto',
      explanation: [
        'Visualização é estatística sem dono, como os cliques do encurtador: um minuto de atraso e uma perda pequena num deploy não mudam nada. Somar em lote tira a disputa da linha que a compra precisa.',
        '"Vendidos", ao contrário, é contador derivado dos pedidos pagos: sai deles, e não de um número somado à parte.',
      ],
      diff: [
        { op: '+', text: 'App → fila de visualizações → trabalhador' },
        { op: '-', text: 'Visualização na linha do livro' },
      ],
      hud: { 'compras-falham': 0 },
      scene: {
        add: [
          { id: 'fila', kind: 'fila', label: 'Visualizações', col: 1, row: 2 },
          { id: 'trabalhador', kind: 'servico', label: 'Trabalhador', col: 2, row: 2, meta: 'por minuto' },
          { id: 'cache', kind: 'cache', label: 'Cache', col: 3, row: 2, meta: 'visualizações' },
        ],
        addLinks: [
          { id: 'app-fila', from: 'app', to: 'fila' },
          { id: 'fila-trabalhador', from: 'fila', to: 'trabalhador' },
          { id: 'trabalhador-cache', from: 'trabalhador', to: 'cache' },
          { id: 'app-cache', from: 'app', to: 'cache' },
        ],
        trace: [
          { link: 'app-fila', kind: 'fila', note: 'visualização' },
          { link: 'fila-trabalhador', kind: 'fila' },
          { link: 'trabalhador-cache', kind: 'req', note: '+66 mil' },
        ],
      },
      aprofundar: ['banco-de-dados/13-locks-e-contencao-no-banco', 'escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao'],
      objetivo: 4,
    },
    {
      id: 'vendidos',
      kind: 'decisao',
      short: 'Vendidos',
      title: 'Mais vendidos da semana, por categoria',
      prompt: 'A página inicial vai mostrar os 20 mais vendidos da semana em cada uma das 40 categorias, contando só pedidos pagos. São 15 mil livros vendidos por dia, 150 mil na Black Friday. Como montar as listas?',
      body: ['O painel mostra a latência p99 da página inicial.'],
      options: [
        {
          id: 'somar',
          label: 'Somar os pedidos pagos da semana a cada visita',
          consequence: 'Cada visita soma uma semana de vendas para 40 categorias: p99 da página inicial ≈400 ms num dia comum; na Black Friday, 10 vezes mais visitas somando 10 vezes mais vendas, e o banco não aguenta.',
          hud: { 'p99-inicial': 400 },
          scene: { update: [{ id: 'banco', state: 'sobrecarga', meta: 'soma a semana' }] },
        },
        {
          id: 'baldes',
          label: 'Vendas pagas por hora, lista a cada 10 min',
          consequence: 'Uma tarefa soma, a cada 10 min, os itens pagos por livro e por hora (o cancelado sai), junta as últimas 168 horas e grava as 40 listas no cache. A página só lê: ≈30 ms.',
          hud: { 'p99-inicial': 30 },
        },
        {
          id: 'vistas',
          label: 'Ordenar pelas visualizações da última semana',
          consequence: 'Rápido (≈30 ms), mas a lista mede curiosidade e robôs, não vendas: o livro mais visto da semana vendeu 40 cópias.',
          hud: { 'p99-inicial': 30 },
          scene: { update: [{ id: 'cache', state: 'falha', meta: 'robôs no topo' }] },
        },
      ],
      recommended: 'baldes',
      explanation: [
        'Baldes de contagem por hora, só de itens pagos, e um ranking pré-calculado a cada 10 min: 40 categorias × 20 = 800 livros lidos prontos. Exato, porque o que se soma são vendas, e o catálogo cabe.',
        'Na Black Friday, a lista fica até 10 min atrasada. Ninguém compra um livro porque ele subiu do 4º para o 3º lugar nesses minutos.',
      ],
      diff: [
        { op: '+', text: 'Baldes por hora de itens pagos' },
        { op: '+', text: 'Tarefa grava as 40 listas a cada 10 min' },
      ],
      hud: { 'p99-inicial': 30 },
      scene: {
        update: [{ id: 'cache', meta: 'listas prontas' }],
        add: [{ id: 'tarefa', kind: 'servico', label: 'Tarefa', col: 4, row: 2, meta: '10 min' }],
        addLinks: [
          { id: 'tarefa-banco', from: 'tarefa', to: 'banco', label: 'pagos' },
          { id: 'tarefa-cache', from: 'tarefa', to: 'cache' },
        ],
        trace: [
          { link: 'tarefa-banco', kind: 'req', note: 'itens pagos' },
          { link: 'tarefa-cache', kind: 'req', note: '40 listas' },
          { link: 'app-cache', kind: 'hit', note: 'Romance' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao', 'escalabilidade-e-performance/27-estruturas-de-dados-probabilisticas'],
      objetivo: 4,
    },
    {
      id: 'posicao',
      kind: 'solucao',
      short: 'Posição',
      title: '"nº 3 em Romance"',
      body: [
        'A página de cada livro quer mostrar a sua posição na categoria: "nº 3 em Romance". Contar no banco quantos venderam mais, a cada página aberta, seria a varredura da página inicial de novo.',
        'A tarefa de 10 min também grava um conjunto ordenado por categoria no cache, com as vendas da semana de cada livro. A página pede a posição em ≈1 ms. Vendas iguais ficam na ordem da última venda, a mais antiga à frente.',
      ],
      diff: [{ op: '+', text: 'Conjunto ordenado por categoria, no cache' }],
      hud: {},
      scene: {
        update: [{ id: 'cache', meta: 'listas e posições' }],
        trace: [
          { link: 'leitores-app', kind: 'req', note: 'página do livro' },
          { link: 'app-cache', kind: 'hit', note: 'nº 3 em Romance' },
        ],
      },
      aprofundar: ['escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao', 'escalabilidade-e-performance/27-estruturas-de-dados-probabilisticas'],
      objetivo: 4,
    },
    {
      id: 'fora',
      kind: 'tradeoff',
      short: 'Fora',
      title: 'O que ficou para depois',
      body: [
        'Uma editora poderia comprar 50 cópias do próprio livro para subir na lista. A defesa é contar compradores distintos, e não cópias; o pedido não fala nisso, e ainda não há sinal de abuso.',
        'Fica no estacionamento, com gatilho: a primeira reclamação de outra editora sobre a lista. Também ficam fora a busca pelo sentido (módulo 23) e as sugestões por pessoa.',
      ],
      callout: { tone: 'ideia', text: 'Estacionar com gatilho não é esquecer: é dizer, por escrito, o que faz o assunto voltar.' },
      diff: [{ op: '+', text: 'Estacionamento: compradores distintos na lista' }],
      hud: {},
      scene: {},
      aprofundar: ['componentes-comuns-de-produto/07-relevancia-e-avaliacao-de-busca'],
      objetivo: 4,
    },
    {
      id: 'transferencia',
      kind: 'decisao',
      exercicio: 'transferencia',
      short: 'Pratique',
      title: 'Outro sistema, a mesma pergunta',
      prompt: 'Uma escola on-line tem 5 mil cursos, em português, e uma busca por título sem filtros. A equipe quer um mecanismo de busca gerenciado, "como o da livraria". O que você diz?',
      body: ['Outro sistema, o mesmo raciocínio. Nada de conceito novo: só o que você já viu.'],
      options: [
        {
          id: 'banco',
          label: 'O índice de texto do banco basta',
          consequence: 'Isso: 5 mil cursos, um idioma, sem facetas nem pico de Black Friday. Nenhum dos requisitos que mudaram a resposta da livraria está aqui.',
          hud: {},
        },
        {
          id: 'gerenciado',
          label: 'Mecanismo gerenciado, igual ao da livraria',
          consequence: 'Custo por mês, uma cópia a manter em dia e um atraso a medir, para 5 mil cursos que o banco atende.',
          hud: {},
        },
        {
          id: 'proprio',
          label: 'Mecanismo próprio, para não pagar o serviço',
          consequence: 'Horas por semana operando máquinas de busca para um volume que cabe num índice do banco.',
          hud: {},
        },
      ],
      recommended: 'banco',
      explanation: ['O mecanismo de busca entra por requisito, não por moda: facetas, erro de digitação, vários idiomas, volume. Sem eles, o índice do banco basta, e a busca vê cada mudança na hora.'],
      diff: [],
      hud: {},
      scene: {},
    },
    {
      id: 'resumo',
      kind: 'resumo',
      short: 'Resumo',
      title: 'Achar, ordenar, contar e listar',
      body: [
        'A busca foi para um mecanismo gerenciado, por três requisitos: **facetas**, erro de digitação e 250 buscas por segundo. Autor e título pesam mais, e as vendas só desempatam (nota 0,48 → 0,79). A captura de mudanças mantém a busca em dia, e o carrinho e a compra leem preço e estoque do primário: de ≈120 para ≈3 cancelados por dia.',
        'As sugestões vêm dos **prefixos guardados no índice**, que já tiram o que está fora de catálogo. À 0h, as visualizações saíram da linha do livro, e os mais vendidos saem prontos a cada 10 min, com a posição de cada livro num conjunto ordenado.',
      ],
      callout: { tone: 'ideia', text: 'A busca é uma cópia que acha; o banco é quem decide. Tudo o que se soma ou se ordena muito pode ficar pronto antes de alguém pedir.' },
      diff: [],
      hud: {},
      scene: {},
    },
  ],
} satisfies Case;
