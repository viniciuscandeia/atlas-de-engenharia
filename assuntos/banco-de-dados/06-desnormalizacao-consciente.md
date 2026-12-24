---
assunto: banco-de-dados
topico: desnormalizacao-consciente
resumo: Quando e como quebrar a normalização de propósito (colunas redundantes, contadores, tabelas de resumo, visões materializadas, snapshots históricos) e como manter e auditar a redundância.
quando_ler: ao propor coluna redundante, contador, tabela de resumo ou visão materializada, ao decidir copiar um valor para o registro de uma transação, ou ao investigar divergência entre dado original e dado derivado
relacionados: [banco-de-dados/03-modelagem-logica-e-normalizacao, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/09-indices, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/14-logica-no-banco, banco-de-dados/21-oltp-olap-e-armazenamento-colunar, banco-de-dados/22-modelagem-dimensional, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Desnormalização consciente e dados derivados

## Conceitos

**Normalização** garante que cada fato seja armazenado uma única vez, eliminando anomalias de atualização (ver [03-modelagem-logica-e-normalizacao](./03-modelagem-logica-e-normalizacao.md)). **Desnormalização** é a decisão deliberada de armazenar o mesmo fato, ou um valor calculado a partir dele, em mais de um lugar, para trocar custo de escrita e risco de inconsistência por custo de leitura. Só existe desnormalização "consciente" quando há um modelo normalizado de referência: o esquema normalizado é o ponto de partida, a redundância é um desvio documentado.

Três categorias distintas, com regras diferentes:

1. **Dado derivado (redundância por desempenho).** O valor pode ser recalculado a qualquer momento a partir de outros dados do banco: contador de itens, soma de pedidos, nome do cliente copiado para a tabela de pedidos para evitar junção, linha de tabela de resumo. A **fonte da verdade** continua sendo o dado original; a cópia é descartável e reconstruível. Se a cópia divergir, a cópia está errada.
2. **Snapshot histórico (cópia legítima de um fato).** O valor é o que era verdade num instante e **não pode ser recalculado** a partir do estado atual: preço unitário no momento da venda, alíquota aplicada, endereço de entrega do pedido, nome do produto como foi vendido. Aqui a cópia **é** a fonte da verdade do fato histórico; o valor atual do cadastro é outro fato. Não é redundância a ser sincronizada: sincronizar seria o bug.
3. **Estrutura derivada mantida pelo banco** (índice, visão materializada). O banco constrói e mantém (ou oferece comando de atualização); a defasagem é uma propriedade declarada da estrutura.

Modelo mental: todo dado derivado é uma **função aplicada ao dado original**, com uma **política de atualização** (quando a função é reavaliada) e uma **defasagem tolerada** (quanto tempo a cópia pode estar errada). Se qualquer um dos três elementos (função, política, defasagem) não estiver escrito, a redundância é um bug esperando para aparecer.

### Formas comuns de dado derivado

| Forma | O que guarda | Atualização típica |
|---|---|---|
| Coluna redundante | Cópia de coluna de outra tabela (evita junção) | Trigger, mesma transação ou reprocessamento |
| Coluna calculada armazenada | Resultado de expressão sobre a própria linha | Calculada pelo banco na escrita ou pela aplicação |
| Contador / agregado na linha pai | Contagem ou soma dos filhos | Incremento na mesma transação, ou lote periódico |
| Tabela de resumo | Agregado por dimensão (dia, cliente, categoria) | Incremental por evento ou recarga periódica |
| Visão materializada | Resultado armazenado de uma consulta | Recarga completa, incremental ou concorrente |
| Snapshot histórico | Valor congelado no momento do fato | Nunca atualizado (imutável) |

### Políticas de atualização (taxonomia clássica de manutenção de visões)

- **Imediata:** a cópia é atualizada na mesma transação que altera o dado original. Consistência forte; custo de escrita e contenção no ponto de agregação.
- **Adiada:** a cópia é atualizada depois do commit (periodicamente, sob demanda, ao ser lida). Escrita barata; leitura defasada.
- **Recomputação completa:** reexecuta a consulta inteira. Simples e sempre correta; custo proporcional ao tamanho total.
- **Incremental:** calcula só o efeito das mudanças (delta) e o aplica à cópia. Custo proporcional ao volume de mudanças; exige lógica por tipo de agregado. Soma e contagem são incrementais por natureza; mínimo e máximo exigem recálculo ao remover o valor extremo; agregações que misturam várias tabelas exigem delta de cada tabela.
- **Contagem de derivações:** quando a cópia pode ter linhas duplicadas ou DISTINCT, guarda-se um contador de quantas linhas de origem sustentam cada linha derivada; remover decrementa e a linha só some quando o contador chega a zero.

### Alternativas a esgotar antes de desnormalizar

Desnormalizar é último recurso depois de: (a) índice adequado (ver [09-indices](./09-indices.md)); (b) reescrita da consulta e revisão do plano (ver [10-otimizacao-de-consultas](./10-otimizacao-de-consultas.md)); (c) índice de cobertura ou parcial; (d) visão comum; (e) cache de aplicação (fora do escopo: ver `../escalabilidade-e-performance/`); (f) réplica de leitura (ver [17-replicacao-e-replicas-de-leitura](./17-replicacao-e-replicas-de-leitura.md)). O cenário em que a desnormalização costuma ser inevitável é escala massiva com leitura muito dominante sobre escrita, junções caras entre tabelas grandes e agregados consultados com frequência.

### Caso especial: dado imutável

A normalização existe para evitar anomalias de **atualização**. Dado append-only (eventos, lançamentos contábeis, linhas de pedido fechado) não sofre atualização; copiar valores nele quase não gera risco de divergência, e o custo de junção some. É por isso que snapshots históricos são seguros e que tabelas de fatos imutáveis toleram redundância.

## Regras

1. **DEVE** partir do esquema normalizado e só desnormalizar com **evidência medida**: consulta identificada, plano de execução, tempo e frequência, meta de latência não atingida após as alternativas esgotadas. Porque: desnormalização sem medição troca um custo hipotético por um risco certo.
2. **DEVE** classificar cada coluna redundante como **dado derivado** ou **snapshot histórico** antes de criá-la. Porque: as duas categorias têm regras opostas (derivado deve ser sincronizado; snapshot nunca deve ser).
3. **DEVE** declarar, para cada dado derivado: fonte da verdade, função de derivação, política de atualização, defasagem tolerada e mecanismo de reconciliação. Porque: sem isso ninguém sabe qual lado está certo quando divergirem.
4. **DEVE** manter a fonte da verdade escrita em um único ponto e todas as cópias derivadas atualizadas por um único caminho de código (ou por mecanismo do banco), nunca por cada chamador. Porque: múltiplos caminhos de escrita garantem que algum esqueça de atualizar a cópia.
5. **DEVE** atualizar dado derivado de atualização imediata **na mesma transação** da mudança original. Porque: atualizar em transação separada abre janela de divergência permanente se a segunda falhar.
6. **DEVE** tornar a atualização do derivado **idempotente ou recalculável** quando for em lote ou assíncrona (recomputar a partir da fonte em vez de somar deltas cegamente). Porque: reexecução após falha não pode duplicar o efeito.
7. **DEVE** prover um **processo de reconciliação**: consulta que recalcula o derivado a partir da fonte e compara com o armazenado, executada periodicamente, com alerta de divergência e rotina de correção. Porque: toda redundância eventualmente diverge; o que importa é detectar cedo.
8. **DEVE** copiar como snapshot, no registro da transação, todo valor que **pode mudar no cadastro** e cujo valor no instante do fato importa para auditoria, cobrança ou contrato (preço, desconto, alíquota, moeda, câmbio, nome legal, endereço de entrega, versão de regra). Porque: referenciar o cadastro atual reescreve a história a cada edição.
9. **DEVE** tratar snapshot histórico como **imutável**: sem trigger, job ou correção em massa que o sincronize com o cadastro. Porque: sincronizar destrói o fato histórico que a cópia existe para preservar.
10. **DEVE** guardar, junto ao snapshot, a referência ao cadastro de origem (chave estrangeira) e, quando o valor tiver vigência, preferir também registrar a versão ou o identificador da regra aplicada. Porque: permite rastrear a origem sem depender do valor atual.
11. **DEVE** registrar a decisão de desnormalizar em local versionado junto ao esquema (comentário no objeto do banco e registro de decisão): o que é, por quê, evidência, dono, como reconciliar, como desfazer. Porque: sem registro a redundância vira bug silencioso quando a equipe muda.
12. **DEVE** impor com constraint, tipo ou trigger de proteção o que for possível: coluna derivada não gravável pela aplicação (somente pelo mecanismo de atualização), valores não negativos em contadores, não nulo em snapshot. Porque: constraint é a única defesa que não depende de disciplina humana.
13. **DEVERIA** preferir o mecanismo que o banco mantém (índice, coluna gerada, visão materializada com atualização nativa) a lógica manual na aplicação. Porque: o banco aplica a atualização de forma atômica e testada.
14. **DEVERIA** escolher recomputação completa quando o volume for pequeno ou a consulta for complexa, e incremental só quando a recarga completa deixar de caber na janela de defasagem. Porque: incremental é mais código, mais casos de borda e mais risco de erro silencioso.
15. **DEVERIA** usar **tabela de contadores separada e estreita** (identificador e valor) em vez de contador dentro de linha larga e muito lida. Porque: a tabela pequena cabe em memória e isola a contenção de escrita da entidade principal.
16. **DEVERIA** acumular incrementos de contadores de alta frequência em log de eventos e agregá-los em lote periódico, quando a exatidão em tempo real não for requisito. Porque: um objeto muito acessado vira uma única atualização por lote em vez de uma por evento, e a linha quente deixa de serializar transações.
17. **DEVERIA** definir para cada visão materializada a defasagem máxima aceita pelo negócio e agendar a atualização para caber nela com folga; monitorar a idade do último refresh. Porque: a defasagem é a propriedade central da estrutura e precisa ser observável.
18. **DEVERIA** excluir da agregação o período ainda incompleto (por exemplo, o dia corrente) quando o consumidor espera séries históricas estáveis. Porque: evita valores que mudam depois de publicados.
19. **DEVERIA** versionar a definição de derivados como migração de esquema (ver [15-migrations-de-schema](./15-migrations-de-schema.md)), com procedimento de recarga a partir da fonte. Porque: derivado reconstruível a qualquer momento é a rede de segurança contra bugs de atualização.
20. **EVITAR** desnormalizar "por precaução" ou por analogia com outro sistema. Porque: o custo de manutenção é permanente e o ganho não foi demonstrado.
21. **EVITAR** triggers em cascata e lógica de sincronização espalhada em vários lugares. Porque: efeitos ocultos dificultam diagnóstico e amplificam escrita (ver [14-logica-no-banco](./14-logica-no-banco.md)).
22. **EVITAR** ler o derivado e a fonte na mesma decisão crítica (autorização, cobrança, estoque) sem saber qual manda. Porque: decisões de dinheiro e integridade devem usar a fonte da verdade; derivado serve a telas, relatórios e triagem.
23. **EVITAR** corrigir divergência recalculando o derivado sem investigar a causa. Porque: a divergência indica um caminho de escrita que não atualiza a cópia, e voltará.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Consulta lenta e ainda não tentou índice, reescrita, cobertura | Tente isso primeiro e meça | Passe à próxima linha |
| Leitura muito mais frequente que escrita, junção ou agregação cara persistente, meta não atingida | Desnormalize o mínimo necessário, com registro da decisão | Mantenha normalizado |
| Valor precisa refletir o estado **no momento do fato** (preço, alíquota, endereço da entrega) | Snapshot imutável no registro do fato, com chave para a origem | Referencie o cadastro atual |
| Valor deve sempre refletir o cadastro atual (nome exibido de cliente em tela) | Junção ou dado derivado sincronizado, com defasagem declarada | Se a defasagem for inaceitável, junção em tempo de leitura |
| Derivado exige consistência forte e escrita moderada | Atualização imediata na mesma transação | Atualização adiada com reconciliação |
| Escrita muito frequente no mesmo ponto (contador de uma entidade popular) | Tabela de contadores separada, depois log de eventos com agregação em lote | Incremento direto na mesma transação |
| Agregado consultado em painel, defasagem de minutos ou horas aceitável | Tabela de resumo ou visão materializada com atualização agendada | Atualização incremental por evento |
| Visão materializada deve continuar legível durante a atualização | Atualização concorrente (exige índice único que cubra todas as linhas) | Atualização completa em janela de baixo uso |
| Poucas linhas mudam por ciclo e a recarga completa é cara | Atualização incremental por delta | Recarga completa |
| Agregado inclui mínimo ou máximo e há remoções | Recalcule o grupo afetado a partir da fonte | Delta simples (suficiente para soma e contagem) |
| Dado é imutável e append-only | Redundância é de baixo risco; copie o que evitar junção | Trate como dado mutável (regras de sincronização) |
| Derivado diverge repetidamente | Pare, ache o caminho de escrita que não atualiza e corrija; considere remover o derivado | Reconciliação periódica basta |
| Consumo é analítico e volumoso | Modelagem dimensional ou armazenamento colunar (ver [22-modelagem-dimensional](./22-modelagem-dimensional.md), [21-oltp-olap-e-armazenamento-colunar](./21-oltp-olap-e-armazenamento-colunar.md)) | Tabela de resumo no banco transacional |
| Derivado precisa chegar a outro serviço | Propagação por eventos (fora do escopo: ver `../mensageria-e-processamento-assincrono/`) | Mantenha no mesmo banco |

### Mecanismos para manter a redundância correta

| Mecanismo | Consistência | Custo | Use quando |
|---|---|---|---|
| Coluna gerada pelo banco a partir da própria linha | Forte, automática | Baixo | O derivado depende só da linha |
| Trigger no banco | Forte, na mesma transação | Escrita mais lenta; lógica oculta | Há várias origens de escrita e o derivado precisa ser imediato |
| Atualização pela aplicação na mesma transação | Forte, se todo caminho passar pelo mesmo ponto | Código a manter; risco de caminho esquecido | Uma única camada de acesso a dados controla toda escrita |
| Visão materializada com atualização agendada | Eventual, defasagem = intervalo | Recarga periódica | Relatório com defasagem tolerada |
| Visão materializada incremental (imediata) | Forte | Escrita mais cara; suporte limitado a consultas complexas | Agregados simples (soma, contagem) com leitura quente |
| Job de reprocessamento (recalcula a partir da fonte) | Eventual | Janela de lote | Derivado de baixa criticidade ou rede de segurança |
| Reconciliação por comparação | Detecção, não prevenção | Consulta periódica | Sempre, em complemento aos demais |

### Atualização de visões materializadas

| Modo | Efeito sobre leitores | Requisito | Quando |
|---|---|---|---|
| Completa com bloqueio | Leituras esperam durante a recarga | Nenhum | Janela noturna; recarga rápida |
| Completa concorrente | Leituras continuam sobre a versão anterior; custo maior | Índice único cobrindo todas as linhas, estrutura já populada; uma atualização por vez | Leitura contínua e recarga demorada |
| Incremental | Leituras continuam | Lógica de delta por tipo de consulta | Poucas mudanças por ciclo, recarga completa cara |
| Criar sem dados e popular depois | Estrutura ilegível até a primeira carga | Carga inicial planejada | Implantação em etapas |

A atualização concorrente pode ser mais rápida quando poucas linhas mudam; a completa tende a ser mais rápida e barata quando muitas mudam.

> Nota (posição minoritária): parte dos profissionais defende normalizar pouco ou nada em dados imutáveis e tratar objetos de negócio completos como visões desnormalizadas naturais, e há quem proponha manter todos os derivados como visões reconstruíveis a partir de um log imutável de eventos (arquitetura em que as leituras vêm de visões derivadas do log). A posição dominante e adotada aqui é: esquema transacional normalizado, desvios pontuais, medidos e documentados. O estilo baseado em log pertence a outro assunto (ver `../arquitetura-e-estilos/`).

> Nota (divergência sobre snapshot): alguns autores preferem tabela de preços com vigência (histórico temporal) em vez de copiar o preço para a linha do pedido. As duas abordagens são válidas; copiar é mais simples e robusto contra edições do histórico de preços, a tabela temporal permite análise de preços ao longo do tempo. A regra 8 vale em ambas: o pedido precisa do valor do instante.

## Checklist

**Ao planejar**

- [ ] Existe medição (consulta, plano, frequência, meta) que justifica desnormalizar?
- [ ] Índice, reescrita, cobertura e visão comum foram tentados e descartados com evidência?
- [ ] Cada coluna redundante está classificada: derivado ou snapshot histórico?
- [ ] Para derivados: fonte da verdade, função, política de atualização e defasagem tolerada estão definidos?
- [ ] Todo caminho de escrita da fonte passa pelo mecanismo que atualiza o derivado?
- [ ] A atualização imediata ocorre na mesma transação da mudança original?
- [ ] A contenção no ponto de agregação (linha quente) foi avaliada?
- [ ] Há consulta de reconciliação, frequência, alerta e procedimento de correção?
- [ ] O derivado pode ser reconstruído do zero a partir da fonte, e esse procedimento foi testado?
- [ ] A decisão está registrada (o que, por quê, evidência, dono, como desfazer)?
- [ ] Para snapshots: quais campos do cadastro precisam ser congelados no fato? Há chave para a origem?
- [ ] Para visões materializadas: defasagem máxima, agenda de atualização, índice único (se concorrente), período incompleto excluído?

**Ao revisar**

- [ ] A redundância tem constraint que impede gravação direta ou valores impossíveis?
- [ ] Nenhum código atualiza o snapshot histórico a partir do cadastro?
- [ ] Nenhuma decisão crítica (dinheiro, autorização, estoque) lê o derivado em vez da fonte?
- [ ] O custo de escrita adicional foi medido (latência, bloqueios, amplificação)?
- [ ] A idade do último refresh das visões materializadas é monitorada?
- [ ] A última reconciliação rodou e o resultado foi zero divergências (ou divergências explicadas)?
- [ ] Testes cobrem: inserção, atualização, remoção, falha no meio da transação e reexecução do lote?
- [ ] A migração que criou o derivado inclui a carga inicial e a verificação?
- [ ] A redundância ainda se justifica? (consulta mudou, índice novo resolve, volume caiu)

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna redundante criada sem medição ("para ficar mais rápido") | Reverter para o normalizado; medir; reaplicar só se necessário |
| Contador na linha pai atualizado em lugares diferentes do código | Centralizar em um ponto (trigger ou função única) e reconciliar |
| Contador atualizado fora da transação do evento | Mover para a mesma transação; ou recalcular em lote |
| Contador que diverge e é "consertado" por script manual repetido | Achar o caminho de escrita sem atualização; adicionar reconciliação automática |
| Linha quente: milhares de transações atualizando o mesmo contador | Tabela de contadores separada; depois log e agregação em lote |
| Linha de pedido referencia o preço do cadastro | Copiar preço, desconto e alíquota no registro da venda |
| Snapshot sincronizado por job ou trigger com o cadastro | Remover a sincronização; tornar o campo imutável |
| Preço copiado sem chave para o produto de origem | Guardar a referência junto ao valor |
| Derivado sem fonte da verdade declarada; ninguém sabe qual lado está certo | Declarar e documentar; lado derivado é sempre o descartável |
| Visão materializada nunca atualizada ou sem monitoramento de idade | Agendar atualização; alerta de defasagem |
| Atualização concorrente falha por falta de índice único | Criar índice único cobrindo todas as linhas, sem filtro nem expressão |
| Relatório mostra dia corrente parcial que muda depois | Limitar o agregado a períodos fechados |
| Tabela de resumo recarregada inteira a cada hora com custo crescente | Passar a incremental ou particionar por período fechado |
| Trigger que dispara outro trigger que atualiza terceira tabela | Consolidar a lógica num ponto; reduzir cascata |
| Dado derivado gravável diretamente pela aplicação | Revogar permissão de escrita; só o mecanismo de atualização grava |
| Desnormalização aplicada a dado muito atualizado | Reavaliar: o custo de sincronização pode superar o de junção |
| Reconciliação inexistente: "nunca divergiu" | Implementar a consulta de comparação; divergência silenciosa não é ausência de divergência |
| Decisão de desnormalizar só na memória de quem fez | Registrar no esquema e em decisão versionada |
| Contagem exata em tempo real exigida onde estimativa serviria | Negociar defasagem ou aproximação com o negócio |
| Agregado com mínimo/máximo atualizado só por delta ao remover | Recalcular o grupo a partir da fonte nas remoções |

## Exemplo agnóstico

Esquema neutro: pedidos de venda com valores históricos congelados, contador de itens e tabela de resumo diária.

```sql
-- Fonte da verdade (normalizado)
CREATE TABLE produto (
  produto_id   BIGINT PRIMARY KEY,
  nome         TEXT           NOT NULL,
  preco_atual  NUMERIC(12,2)  NOT NULL CHECK (preco_atual >= 0)
);

CREATE TABLE pedido (
  pedido_id    BIGINT PRIMARY KEY,
  cliente_id   BIGINT        NOT NULL REFERENCES cliente (cliente_id),
  criado_em    TIMESTAMP     NOT NULL,
  -- DERIVADO (função: contagem de itens). Fonte: item_pedido.
  -- Atualização imediata, mesma transação. Reconciliar diariamente.
  qtd_itens    INTEGER       NOT NULL DEFAULT 0 CHECK (qtd_itens >= 0)
);

-- SNAPSHOT HISTÓRICO: imutável, nunca sincronizado com produto.
CREATE TABLE item_pedido (
  pedido_id         BIGINT        NOT NULL REFERENCES pedido (pedido_id),
  linha             INTEGER       NOT NULL,
  produto_id        BIGINT        NOT NULL REFERENCES produto (produto_id), -- origem
  nome_vendido      TEXT          NOT NULL,                 -- como foi vendido
  preco_unit_vendido NUMERIC(12,2) NOT NULL CHECK (preco_unit_vendido >= 0),
  quantidade        INTEGER       NOT NULL CHECK (quantidade > 0),
  PRIMARY KEY (pedido_id, linha)
);

-- Tabela de resumo (derivado, recarregável). Só períodos fechados.
CREATE TABLE resumo_vendas_dia (
  dia          DATE          PRIMARY KEY,
  total_vendido NUMERIC(14,2) NOT NULL,
  qtd_pedidos  INTEGER       NOT NULL
);
```

Gravação do item na mesma transação (atualização imediata do derivado e snapshot):

```
INICIAR TRANSAÇÃO
  p = SELECT nome, preco_atual FROM produto WHERE produto_id = :prod
  INSERT item_pedido(pedido_id, linha, produto_id,
                     nome_vendido, preco_unit_vendido, quantidade)
       VALUES (:ped, :linha, :prod, p.nome, p.preco_atual, :qtd)
  UPDATE pedido SET qtd_itens = qtd_itens + 1 WHERE pedido_id = :ped
CONFIRMAR
```

Recarga idempotente do resumo (recalcula a partir da fonte, não soma deltas):

```
PARA dia EM períodos_fechados_desde(ultimo_dia_carregado - 1):
  DELETE FROM resumo_vendas_dia WHERE dia = :dia
  INSERT INTO resumo_vendas_dia
    SELECT CAST(p.criado_em AS DATE), SUM(i.preco_unit_vendido * i.quantidade),
           COUNT(DISTINCT p.pedido_id)
    FROM pedido p JOIN item_pedido i USING (pedido_id)
    WHERE CAST(p.criado_em AS DATE) = :dia
    GROUP BY 1
  (tudo numa transação por dia; reexecutar é seguro)
```

Reconciliação (deve retornar zero linhas; qualquer linha gera alerta):

```sql
SELECT p.pedido_id, p.qtd_itens AS armazenado, COUNT(i.linha) AS real
FROM pedido p LEFT JOIN item_pedido i USING (pedido_id)
GROUP BY p.pedido_id, p.qtd_itens
HAVING p.qtd_itens <> COUNT(i.linha);
```

Contador de alta frequência (linha quente) com acúmulo em lote:

```
-- escrita barata, sem contenção
INSERT INTO log_visualizacao(objeto_id, em) VALUES (:id, agora)

-- lote periódico, um executor por vez
-- 1. congelar o conjunto a somar; pular se log_antigo tem linhas (lote anterior caiu antes de agregar)
SE log_antigo está vazio:
  trocar os nomes log_visualizacao <-> log_antigo   -- atômico; espera as inserções em aberto

-- 2. agregar e esvaziar na mesma transação: ou soma e apaga, ou nada; reexecutar não soma duas vezes
INICIAR TRANSAÇÃO
  INSERT INTO contador_visualizacao (objeto_id, valor)
    SELECT objeto_id, COUNT(*) FROM log_antigo GROUP BY objeto_id
    EM CONFLITO (objeto_id) ATUALIZAR valor = contador_visualizacao.valor + novo.valor
  DELETE FROM log_antigo     -- na mesma transação da soma
CONFIRMAR
```

Visão materializada (genérica): definir a consulta agregada; criar índice único sobre a chave de agrupamento (requisito para atualização concorrente); agendar atualização concorrente com intervalo menor que a defasagem aceita; monitorar `agora - ultima_atualizacao`.

Registro da decisão (comentário junto ao objeto e no registro de decisões):

```
pedido.qtd_itens
  tipo: derivado | fonte: item_pedido | função: COUNT(linhas)
  atualização: imediata, mesma transação | defasagem: 0
  evidência: listagem de pedidos (p95 = 900 ms, meta 200 ms) após índice
  reconciliação: diária, consulta acima | dono: time de pedidos
  desfazer: remover coluna; listagem usa COUNT sobre item_pedido
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulos sobre modelos de dados e dados derivados — https://dataintensive.net/ — embasa: tratamento de índices, caches e visões como dados derivados da fonte da verdade (a página oficial não traz o sumário; o conteúdo dos capítulos não foi lido, só a descrição e o ensaio do mesmo autor abaixo).
- Bill Karwin, *SQL Antipatterns, Volume 1* (Pragmatic Bookshelf) — https://pragprog.com/titles/bksap1/sql-antipatterns-volume-1/ — embasa: catálogo de antipatrões de modelagem (atributos multicoluna, ausência de constraints) que a regra "impor com constraint" e a lista de antipadrões pressupõem. A página não trata de dados derivados explicitamente.

**Artigos/papers**

- Ashish Gupta e Inderpal Singh Mumick, *Maintenance of Materialized Views: Problems, Techniques, and Applications*, IEEE Data Engineering Bulletin 18(2), 1995 — https://vldb.org/dblp/db/journals/debu/GuptaM95.html — embasa: taxonomia de manutenção de visões (classe de visões, recursos, tipos de modificação). Apenas o registro bibliográfico e o resumo foram abertos; o texto completo não foi acessível.

**Blogs**

- Martin Kleppmann, *Turning the database inside out* — https://martin.kleppmann.com/2015/03/04/turning-the-database-inside-out.html — embasa: índices, caches e visões como dados derivados; riscos de defasagem e divergência; posição minoritária de derivar tudo de um log.
- InfoQ, cobertura do ensaio *Normalization is for Sissies* (Pat Helland) — https://www.infoq.com/news/2007/08/denormalization — embasa: normalização para evitar anomalias de atualização, dado imutável dispensa normalização, desnormalização como último recurso em escala e custo de consistência na lógica da aplicação. O ensaio original de Helland não foi aberto; é fonte secundária.
- Percona, *Implementing efficient counters with MySQL* — https://www.percona.com/blog/implementing-efficient-counters-with-mysql/ — embasa: tabela de contadores separada e estreita, acúmulo em log e agregação em lote, trade-off de durabilidade.
- Percona, *Why SELECT COUNT(*) from table is sometimes very slow* — https://www.percona.com/blog/why-select-count-from-table-is-sometimes-very-slow-in-mysql-or-mariadb/ — embasa: custo de contagem completa sob controle de concorrência multiversão (motivo para contador pré-calculado). Não trata de tabelas de resumo.

**Sites/guias de referência**

- PostgreSQL, *Materialized Views* — https://www.postgresql.org/docs/current/rules-materializedviews.html — embasa: visão materializada armazena resultado, defasagem até a atualização, indexável, não gravável diretamente, exclusão do período incompleto.
- PostgreSQL, *REFRESH MATERIALIZED VIEW* — https://www.postgresql.org/docs/current/sql-refreshmaterializedview.html — embasa: atualização completa versus concorrente, requisito de índice único, uma atualização por vez, estado sem dados.
- PostgreSQL, *CREATE MATERIALIZED VIEW* — https://www.postgresql.org/docs/current/sql-creatematerializedview.html — embasa: criação com ou sem dados, consulta armazenada, restrições.
- PostgreSQL Wiki, *Incremental View Maintenance* — https://wiki.postgresql.org/wiki/Incremental_View_Maintenance — embasa: manutenção incremental por delta, modos imediato e adiado, contagem de derivações, limitações (mínimo e máximo exigem recálculo).
- Agile Data (Scott Ambler), *Database Refactoring Catalog* — http://www.agiledata.org/essays/databaseRefactoringCatalog.html — embasa: catálogo de refatorações de coluna calculada e trigger de sincronização (apenas nomes; descrições não lidas). Referência do livro *Refactoring Databases* (Ambler e Sadalage), cujo conteúdo não foi aberto.
- Microsoft Learn (arquivo), *LineItems Table* (Commerce Server) — https://learn.microsoft.com/en-us/previous-versions/commerce-server/dd451254(v=cs.90) — embasa: exemplo de snapshot histórico (preço unitário no momento em que o item entrou no pedido, separado do preço de lista).
