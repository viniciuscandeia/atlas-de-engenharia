---
assunto: banco-de-dados
topico: logica-no-banco
resumo: Critérios para decidir o que vive dentro do banco (views, funções, procedures, triggers, colunas geradas) e como versionar, testar e operar esse código.
quando_ler: ao decidir onde implementar uma regra, ao expor dados por views, ao criar ou revisar triggers e procedures, ou ao desenhar o pipeline de implantação de código de banco
relacionados: [banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/10-otimizacao-de-consultas, banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/15-migrations-de-schema, banco-de-dados/23-cdc-captura-de-mudancas]
---
# Lógica no banco: views, triggers, procedures e funções

## Conceitos

**Lógica no banco** é todo código que executa dentro do processo do banco e é armazenado no catálogo dele: views, funções, procedures, triggers e colunas calculadas. Constraints declarativas são outro assunto ([04](./04-chaves-e-integridade-referencial.md)) e são sempre preferíveis a código procedural equivalente.

Peças e o que cada uma é:

- **View**: consulta nomeada, sem armazenamento próprio. O otimizador a expande (reescreve) dentro da consulta que a usa, então o plano final é o mesmo de um join escrito à mão. Serve como **contrato de leitura**: o consumidor depende do nome e das colunas da view, não das tabelas físicas. Visões materializadas (armazenam resultado) são tema de [06](./06-desnormalizacao-consciente.md).
- **Função**: código chamado dentro de uma expressão SQL (filtro, projeção, índice sobre expressão, valor padrão). Retorna valor ou conjunto de linhas. Declara uma **volatilidade** (promessa ao otimizador): *imutável* (mesma entrada, mesma saída, sempre), *estável* (mesma saída dentro de um comando, sem escrita) ou *volátil* (qualquer coisa).
- **Procedure armazenada**: unidade invocada explicitamente (`CALL`), pode executar vários comandos, escrever dados e, conforme o motor, controlar transação. É o modo de empacotar uma operação de negócio como uma única ida ao banco.
- **Trigger**: função disparada pelo motor em eventos de escrita (insert, update, delete, truncate) ou DDL. Variantes: *antes* da linha (pode alterar ou vetar a linha), *depois* da linha (efeito colateral; retorno ignorado), *por comando* (uma vez por comando, com acesso ao conjunto de linhas afetadas via tabelas de transição), *no lugar de* (substitui a escrita em view). Roda na mesma transação do comando: falhou, tudo é desfeito.
- **Coluna gerada**: valor derivado de outras colunas da mesma linha, declarado na tabela. *Armazenada* (calculada na escrita, ocupa espaço) ou *virtual* (calculada na leitura). Não aceita escrita direta, só admite expressões determinísticas sem subconsulta.

**Por que existe.** O banco é o único ponto que todo escritor atravessa. Regras que precisam valer para qualquer cliente (várias aplicações, scripts, correções manuais) só são garantidas ali. Além disso, executar lógica junto aos dados evita transportar linhas pela rede: filtros, agregações e operações em lote ficam muito mais baratos quando o resultado que atravessa a rede é pequeno.

**Custo de existir.** O código de banco é código de produção com linguagem própria, ferramental de teste mais fraco, depuração difícil, escala vertical (consome CPU do recurso mais caro e mais difícil de escalar) e acoplamento ao fornecedor. A decisão é sempre um trade-off entre garantia/desempenho de dados e modificabilidade/testabilidade.

**Modelo mental de decisão.** Pergunte, nesta ordem: (1) uma constraint declarativa resolve? (2) a regra é uma invariante dos dados que *todo* escritor deve respeitar? (3) a operação é dominada por volume de dados (agregar, filtrar, mover em lote)? Se sim a (2) ou (3), o banco é candidato. Caso contrário, a regra é de domínio e pertence à aplicação (ver [design de código](../design-de-codigo/)).

## Regras

1. **DEVE** preferir, nesta ordem: constraint declarativa, coluna gerada, view, função, procedure, trigger. Porque: quanto mais declarativo o mecanismo, menos comportamento oculto e mais o otimizador e o planejador de manutenção entendem a intenção.
2. **DEVE** colocar no banco as invariantes que valem para qualquer escritor (integridade entre linhas, trilha de auditoria obrigatória, carimbo de atualização). Porque: com mais de um cliente, replicar a regra na aplicação produz divergência garantida, ainda mais com linguagens diferentes.
3. **DEVE** manter no código da aplicação as regras de domínio que mudam com frequência, dependem de serviços externos ou precisam validar dados ainda não gravados. Porque: modificabilidade, testabilidade e velocidade de entrega superam o ganho marginal de rodar no banco.
4. **DEVE** tratar código de banco como código-fonte: versionado em repositório, revisado, testado e implantado por pipeline. Porque: objetos criados à mão em produção não são reproduzíveis e viram dívida invisível.
5. **DEVE** expor dados a consumidores por views (ou funções de conjunto) quando o esquema físico precisa evoluir sem quebrar clientes. Porque: a view é a fronteira estável; a tabela fica livre para ser renomeada, dividida ou desnormalizada.
6. **DEVE** declarar explicitamente a volatilidade de toda função e escolher a mais restritiva que seja verdadeira. Porque: o padrão é o mais permissivo (volátil), o que desliga otimizações e impede uso em índices; declarar mais forte do que a verdade gera resultados obsoletos silenciosos.
7. **DEVE** fazer triggers de efeito colateral serem determinísticos, idempotentes quando possível, rápidos e sem chamadas externas (rede, arquivos, filas). Porque: rodam dentro da transação do comando, seguram locks e se repetem em reexecuções e conflitos de upsert.
8. **DEVE** usar condição de disparo (cláusula de filtro do trigger) e comparar `OLD` com `NEW` para só disparar quando a coluna relevante mudou. Porque: elimina chamadas inúteis e, em triggers pós-linha, evita enfileirar o evento.
9. **DEVE** preferir trigger por comando com tabelas de transição a trigger por linha quando a tarefa é agregada (auditar lote, recalcular totais). Porque: uma execução por comando em vez de N execuções por N linhas em cargas em massa.
10. **DEVE** limitar cada trigger a uma responsabilidade e nomear de modo que a ordem alfabética (ordem de disparo entre triggers do mesmo evento) seja intencional e documentada. Porque: a ordem não vem de declaração explícita de prioridade; depender dela sem registro quebra em renomeações.
11. **DEVE** versionar o contrato de views e funções públicas: adicionar colunas no fim, nunca remover nem renomear sem período de transição com ambas as formas. Porque: consumidores desconhecidos dependem do contrato.
12. **DEVE** definir segurança de execução de views e funções de forma explícita: com os privilégios de quem consulta ou de quem criou, e barreira de segurança quando a view filtra linhas por usuário. Porque: o padrão pode expor linhas ou ampliar privilégios sem aviso, e filtros do chamador podem ser empurrados para dentro da view e vazar dados por funções com efeito colateral.
13. **DEVERIA** usar `WITH CHECK OPTION` (ou equivalente) em views atualizáveis que filtram linhas. Porque: impede escrever uma linha que a própria view não enxergaria depois.
14. **DEVERIA** empacotar em procedure as operações que, feitas pela aplicação, exigiriam muitas idas e voltas sequenciais dependentes entre si (ler, decidir, escrever, repetir). Porque: latência de rede domina; a procedure reduz a N idas para 1 e encurta o tempo em que locks ficam segurados ([13](./13-locks-e-contencao-no-banco.md)).
15. **DEVERIA** manter procedures finas: orquestram SQL de conjunto; não implementam máquinas de estado, laços linha a linha ou regras de negócio extensas. Porque: processamento linha a linha em linguagem procedural perde a vantagem de conjunto e a lógica extensa fica sem ferramental de teste.
16. **DEVERIA** usar colunas geradas em vez de triggers para valores derivados da própria linha. Porque: declarativo, não pode ser sobrescrito e não precisa de teste de ordem entre triggers.
17. **DEVERIA** preferir procedures/funções com parâmetros tipados e retorno explícito a SQL dinâmico montado por concatenação. Porque: evita injeção e permite ao motor reaproveitar planos.
18. **EVITAR** funções escalares de usuário em predicados, junções, colunas calculadas, constraints de verificação e views muito consumidas, em motores que as executam linha a linha. Porque: podem impedir paralelismo, esconder o custo do plano e degradar estimativas ([10](./10-otimizacao-de-consultas.md)).
19. **EVITAR** triggers que escrevem em outras tabelas com triggers próprios (cascata) e qualquer recursão. Porque: o efeito de uma escrita deixa de ser previsível, ficam laços e ciclos, e o custo cresce de forma não linear.
20. **EVITAR** regra de negócio em trigger. Porque: o efeito é oculto para quem lê a aplicação, aparece em qualquer escrita (inclusive correção manual e carga) e é difícil de desligar com segurança.
21. **EVITAR** views empilhadas em muitos níveis e views de "tudo para todos". Porque: a expansão recursiva produz planos enormes, esconde joins redundantes e acopla consumidores a colunas que não usam.
22. **EVITAR** capturar mudanças com trigger quando existe mecanismo de captura baseado no log ([23](./23-cdc-captura-de-mudancas.md)). Porque: o trigger soma custo síncrono à transação de negócio.
23. **EVITAR** que a trigger/procedure dependa de configuração de sessão (fuso, caminho de busca de objetos, localidade). Porque: o mesmo código dá resultados diferentes conforme o chamador; fixar esses parâmetros no corpo da função ou no esquema.
24. **EVITAR** lógica no banco quando o produto precisa rodar em mais de um tipo de banco. Porque: as linguagens procedurais e extensões não são portáveis; o custo de manter N versões supera o ganho.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Regra é "valor obrigatório / único / intervalo / referência" | Constraint declarativa ([04](./04-chaves-e-integridade-referencial.md)) | Siga abaixo |
| Valor deriva só de outras colunas da mesma linha | Coluna gerada (armazenada se for indexada ou lida muito; virtual se leitura é rara e barata) | Função em view ou na aplicação |
| Consumidores precisam de leitura estável enquanto o esquema muda | View como contrato, mantida por período de transição | Acesso direto à tabela, com consumidor único e controlado |
| Regra de leitura complexa repetida em várias consultas | View que concentre a regra (uma fonte da verdade) | Consulta na camada de acesso da aplicação |
| Escrita precisa passar por regras e a aplicação só deve ter permissão por interface controlada | Procedures como única porta de escrita, sem permissão direta nas tabelas | Escrita pela aplicação via acesso a dados ([11](./11-acesso-a-dados-pela-aplicacao.md)) |
| Operação lê muito, decide e escreve em lote (volume alto) | Procedure/comando de conjunto no banco | Aplicação, com lote e paginação |
| Operação tem poucos passos, muita regra de domínio, chamadas externas | Aplicação | Procedure só se a latência for medida como problema |
| Invariante deve valer para todo escritor e não cabe em constraint | Trigger pequeno, por comando se possível, com testes | Verificação na aplicação mais rotina de auditoria periódica |
| Auditoria obrigatória de alterações | Trigger pós-escrita, mínimo e filtrado por coluna alterada | Captura baseada no log ([23](./23-cdc-captura-de-mudancas.md)) se a auditoria puder ser assíncrona |
| Carimbo de atualização (`atualizado_em`) | Trigger antes da linha, simples | Aplicação preenche, se há um único escritor |
| Regra cruza linhas e precisa valer só no fim da transação | Trigger de restrição adiável (verificação no commit) | Checagem na aplicação com bloqueio explícito ([12](./12-transacoes-e-niveis-de-isolamento.md)) |
| Equipe não domina a linguagem procedural do banco | Mantenha mínimo; só constraints e views simples | Capacite antes de adotar procedures |
| Dados vêm de várias fontes, não só deste banco | Lógica na aplicação | Lógica no banco |
| Há plano de trocar de fornecedor | Lógica na aplicação | Pode usar recursos específicos sem receio |
| Há gargalo medido por idas e voltas | Procedure/comando de conjunto | Não mova lógica por suposição |

> Nota (posição minoritária): uma linha de arquitetura defende "banco como API": toda escrita e leitura passa por procedures/funções, a aplicação é cliente fino e o banco concentra as regras. Funciona quando um único time domina banco e negócio e há muitos clientes; custo é ferramental, testes e escala. A posição dominante (aplicada aqui) é lógica de domínio na aplicação, integridade e operações de volume no banco.

> Nota (posição minoritária): a linha oposta recomenda zero procedures e triggers, usando o banco só como armazenamento. A fonte dominante consultada trata isso como extremo; o meio-termo (constraints, views, poucas funções/procedures bem testadas) é o ponto defensável para a maioria.

## Checklist

**Ao planejar**

- [ ] A regra é invariante de dados, regra de domínio ou otimização de volume? Foi classificada antes de escolher onde ela vive?
- [ ] Constraint declarativa ou coluna gerada resolvem? Só depois considerar view, função, procedure ou trigger.
- [ ] Quantos clientes escrevem no banco hoje e quantos poderão escrever? Se um só, a aplicação pode ser dona da regra.
- [ ] Há requisito de portabilidade entre bancos? Se sim, descartar lógica proprietária.
- [ ] A equipe sabe escrever, testar e depurar a linguagem procedural escolhida?
- [ ] O custo está medido (round trips, volume transferido) ou só suposto?
- [ ] Onde o código de banco será versionado, e como será testado e implantado?
- [ ] Quais views são contrato público? Quem as consome? Qual o período de depreciação?
- [ ] Há política de privilégios: quem escreve direto nas tabelas e quem só chama procedures?

**Ao revisar**

- [ ] Toda função declara volatilidade correta; nenhuma "imutável" lê tabela ou depende de configuração de sessão.
- [ ] Nenhuma função escalar aparece em predicado, coluna calculada, constraint de verificação ou view muito consumida sem medição.
- [ ] Triggers: tem cláusula de disparo, usa `OLD`/`NEW` para filtrar, não faz chamada externa, não escreve em tabela com trigger que a reescreva (sem ciclos).
- [ ] Trigger por linha em tabela que recebe carga em lote foi avaliado contra versão por comando.
- [ ] Ordem entre triggers do mesmo evento é intencional e documentada.
- [ ] Procedures: parâmetros tipados, sem SQL dinâmico concatenado, sem laço linha a linha evitável, transações com escopo claro.
- [ ] Views: colunas explícitas (sem `SELECT *`), sem empilhamento profundo, segurança de execução definida.
- [ ] Há testes de banco (unitários e de contrato) rodando em transação com reversão, no pipeline.
- [ ] Migração é repetível em ambiente limpo e idempotente para objetos recriáveis.
- [ ] Mudança de assinatura/coluna de objeto público tem período de transição.
- [ ] Mensagens de erro lançadas pelo código do banco carregam código estável e contexto, sem vazar dados sensíveis.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Efeito colateral "misterioso": linha muda ou aparece em outra tabela sem aparecer no código da aplicação | Tornar explícito na aplicação ou em procedure nomeada; manter só trigger de auditoria/carimbo, documentado |
| Escritas em massa lentas, tempo cresce linear com linhas, perfil mostra função de trigger | Trigger por comando com tabelas de transição, cláusula de disparo, ou desabilitar controladamente na carga |
| Trigger dispara trigger dispara trigger; erro de profundidade de pilha ou bloqueios inesperados | Remover cascata; consolidar a lógica em um ponto; proibir recursão |
| Consulta com função escalar fica serial e lenta; plano não mostra a razão | Expandir a expressão na consulta, usar função de conjunto, ou mover para coluna gerada armazenada |
| Função declarada imutável que lê tabela ou fuso; índice sobre ela devolve resultado errado após mudança | Corrigir volatilidade para estável/volátil; recriar o índice |
| Função com volatilidade padrão usada em filtros; sem uso de índice | Declarar a volatilidade correta |
| Views de views de views; plano com dezenas de joins repetidos | Achatar; criar view base por conceito e views de aplicação sobre ela, no máximo 2 níveis |
| `SELECT *` na definição de view: coluna nova na tabela muda o contrato | Listar colunas explicitamente |
| Regra de desconto/preço duplicada em várias consultas SQL | Concentrar em uma view (fonte única) ou na camada de domínio |
| Procedure de 2.000 linhas com laços, condicionais e estado | Quebrar em procedimentos de conjunto; mover o fluxo para a aplicação |
| Objetos de banco sem arquivo no repositório; "alterado direto em produção" | Fonte da verdade no repositório; pipeline cria os objetos; revogar permissão de DDL manual |
| Ninguém sabe qual trigger roda em qual tabela | Catálogo/lista gerada a partir do dicionário do banco, incluída na documentação; teste que enumera triggers esperados |
| Teste de aplicação cobre regra que mora no banco apenas com banco simulado | Testes de banco reais (ver exemplo), ou mover a regra |
| Tabelas com escrita permitida a todos e procedures "opcionais" | Revogar escrita direta; só procedure pública escreve |
| Triggers usados como fila ou integração (chamada HTTP, mensagem) | Captura baseada em log ou tabela de saída (outbox) lida por processo externo |

## Exemplo agnóstico

Cenário: tabela `pedido` evolui. Consumidores leem pela view `v_pedido`. Regra de desconto fica em uma view. Auditoria por trigger mínimo. Testes em transação.

```
-- 1. Coluna derivada da própria linha: coluna gerada, não trigger
tabela item_pedido(
  pedido_id, produto_id, quantidade, preco_unit,
  total GERADA SEMPRE COMO (quantidade * preco_unit) ARMAZENADA
)

-- 2. View como contrato: colunas explícitas, nomes estáveis
visão v_pedido AS
  SELECT p.id            AS pedido_id,
         p.cliente_id    AS cliente_id,       -- tabela física pode renomear
         p.status_codigo AS status,
         SUM(i.total)    AS valor_bruto
  FROM pedido p JOIN item_pedido i ON i.pedido_id = p.id
  GROUP BY p.id, p.cliente_id, p.status_codigo

-- 3. Regra de leitura concentrada: uma fonte da verdade
visão v_pedido_com_desconto AS
  SELECT v.pedido_id, v.cliente_id, v.status, v.valor_bruto,
         CASE WHEN c.pedidos_ultimos_12m >= 10 THEN v.valor_bruto * 0.95
              ELSE v.valor_bruto END AS valor_final
  FROM v_pedido v JOIN v_cliente_resumo c ON c.cliente_id = v.cliente_id

-- 4. Função pura declarada com volatilidade correta
função arredonda_centavos(x decimal) RETORNA decimal IMUTÁVEL AS ROUND(x, 2)

-- 5. Trigger mínimo: dispara só se status mudou, registra e nada mais
gatilho trg_pedido_status
  DEPOIS DE UPDATE EM pedido POR LINHA
  QUANDO (OLD.status_codigo É DISTINTO DE NEW.status_codigo)
  EXECUTA:
    INSERT INTO pedido_status_historico(pedido_id, de, para, em, quem)
    VALUES (NEW.id, OLD.status_codigo, NEW.status_codigo, agora(), usuario_atual())

-- 6. Procedure de conjunto: uma ida ao banco para uma operação de volume
procedimento fecha_pedidos_vencidos(limite_data date)
  UPDATE pedido SET status_codigo = 'EXPIRADO'
  WHERE status_codigo = 'ABERTO' AND criado_em < limite_data   -- conjunto, sem laço
  -- o trigger (5) registra cada transição

-- 7. Teste de banco, dentro de transação revertida
teste "desconto de 5% para cliente fiel":
  INICIAR TRANSAÇÃO
  inserir cliente com 10 pedidos nos últimos 12 meses; inserir pedido de valor 100
  afirmar: (SELECT valor_final FROM v_pedido_com_desconto WHERE pedido_id = X) = 95
  REVERTER

teste "histórico registra só mudança de status":
  INICIAR TRANSAÇÃO
  UPDATE pedido SET observacao = 'x' WHERE id = X
  afirmar: contagem em pedido_status_historico = 0
  UPDATE pedido SET status_codigo = 'PAGO' WHERE id = X
  afirmar: contagem em pedido_status_historico = 1
  REVERTER

-- 8. Evolução sem quebrar: renomear coluna física
-- passo a: adicionar a nova coluna; manter v_pedido expondo o nome antigo e o novo
-- passo b: migrar consumidores para o novo nome da view
-- passo c: remover o nome antigo da view só após prazo de depreciação (ver migrations)
```

Implantação (ver [15](./15-migrations-de-schema.md)): objetos com estado (tabelas, colunas) entram por migrações versionadas em ordem; objetos recriáveis sem estado (views, funções, procedures, triggers) ficam em arquivos "repetíveis" reaplicados quando o conteúdo muda, depois das versionadas. Cada migração roda no pipeline em banco limpo, seguida da suíte de testes de banco. Em ambientes com dados, validar também com cópia mascarada de produção para medir tempo de trigger em cargas reais.

## Referências

**Livros**

- Bill Karwin, *SQL Antipatterns, Volume 1*, sumário (antipadrões Spaghetti Query, Standard Operating Procedures/stored procedures, Diplomatic Immunity) — https://pragprog.com/titles/bksap1/sql-antipatterns-volume-1/ — embasa: a lógica de banco como parte do código com qualidade própria (versionar, testar, revisar) e o cuidado com procedures e consultas monolíticas. A página não detalha triggers e views, portanto essas regras vêm das outras fontes.
- Scott Ambler e Pramod Sadalage, *Refactoring Databases*, página oficial do livro — https://databaserefactoring.com/ — embasa: refatoração de esquema com views como camada de encapsulamento (encapsular tabela com view), triggers como mecanismo de transição e catálogo de refatorações evolutivas; base da regra de período de transição.

**Artigos/papers**

- Martin Fowler, *Domain Logic and SQL* — https://martinfowler.com/articles/dblogic.html — embasa: comparação transaction script, domain model e SQL complexo; ganho de desempenho de consulta de conjunto, risco de duplicação resolvido por view, testabilidade, portabilidade e critérios de decisão.

**Blogs**

- Bruce Momjian, *When to Use Server-Side Logic* (EDB) — https://www.enterprisedb.com/blog/when-use-server-side-logic — embasa: idas e voltas de rede, consistência com múltiplos clientes, custo de constraints e posição de meio-termo.
- Brent Ozar, *How Scalar User-Defined Functions Slow Down Queries* — https://www.brentozar.com/?p=338254 — embasa: função escalar de usuário impede paralelismo, esconde o motivo no plano e é remediada por expansão manual, expansão automática parcial ou uso reduzido.

**Sites/guias de referência**

- Documentação do PostgreSQL, *Triggers (visibilidade de mudanças de dados)* — https://www.postgresql.org/docs/current/trigger-datachanges.html — embasa: o que cada tipo de trigger enxerga e a sensibilidade à volatilidade da função.
- Documentação do PostgreSQL, *Overview of Trigger Behavior / Trigger Definition* — https://www.postgresql.org/docs/current/trigger-definition.html — embasa: ordem de disparo, retorno nulo, ordem alfabética entre triggers, cláusula de filtro, tabelas de transição, triggers de restrição adiáveis e cuidados com cascata, upsert, partições e colunas geradas.
- Documentação do PostgreSQL, *Views and the Rule System* — https://www.postgresql.org/docs/current/rules-views.html — embasa: expansão de views pelo reescritor, views atualizáveis (regras, trigger no lugar de, atualização automática), views como abstração.
- Documentação do PostgreSQL, *Generated Columns* — https://www.postgresql.org/docs/current/ddl-generated-columns.html — embasa: colunas geradas armazenadas e virtuais, restrições e ordem em relação a triggers.
- Documentação do PostgreSQL, *Function Volatility Categories* — https://www.postgresql.org/docs/current/xfunc-volatility.html — embasa: imutável/estável/volátil, impacto em otimização e índices, erros comuns de classificação.
- pgTAP — https://pgtap.org/ — embasa: testes unitários de funções, views, triggers e esquema em SQL, execução em transação revertida, saída TAP para pipeline.
- Documentação do Flyway, *Migrations* — https://documentation.red-gate.com/fd/migrations-271585107.html — embasa: migrações versionadas aplicadas em ordem e migrações repetíveis aplicadas quando alteradas, depois das versionadas (a recomendação de usar repetíveis para views e procedures é inferência, não texto da página).
